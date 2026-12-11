/**
 * ============================================================================
 *  DOGS.JS — Autonomous Roaming Pixel Dogs (Chope & Panda)
 * ============================================================================
 *  Independent roaming dogs (do NOT follow Sean or Iza) with full natural
 *  dog behaviors: roaming walk, sitting with tail wiggle & randomized eye
 *  blinking, sticking tongue out, paw licking, body scratching, playful
 *  barking, curled-up sleeping, and pettable click/tap reactions!
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  const DOG_STATES = Object.freeze({
    SIT: "SIT",
    TONGUE: "TONGUE",
    WALK: "WALK",
    LICK: "LICK",
    SCRATCH: "SCRATCH",
    BARK: "BARK",
    NAP: "NAP",
  });

  const BARK_BUBBLES = ["Woof! 🐾", "Arf! ♥", "Bork! 🐾", "Woof woof! ♥"];
  const PET_BUBBLES = ["Woof!! ♥", "Arf arf!! ♥", "*happy tail wag* ♥", "Bork!! 🐾♥"];

  class RoamingDog {
    constructor({
      id,
      name,
      prefix,
      startX,
      minX,
      maxX,
      groundY,
      audio,
      particles,
      barkPitch = 1.0,
      walkSpeed = 114,
      startFacing = 1,
    }) {
      this.id = id;
      this.name = name;
      this.prefix = prefix;
      this.audio = audio;
      this.particles = particles;
      this.barkPitch = barkPitch;

      this.x = startX;
      this.minX = minX;
      this.maxX = maxX;
      this.groundY = groundY;
      this.y = groundY;
      this.vy = 0;
      this.facing = startFacing; // 1 = right (matches sprites), -1 = left

      // Right proportion next to Cloud (76x68) and Sean/Iza (158px / 144px)
      this.drawW = 86;
      this.drawH = 77;
      this.walkSpeed = walkSpeed;

      this.state = DOG_STATES.SIT;
      this.stateTimer = 2.0 + Math.random() * 2.0;
      this.animTime = Math.random() * 2;
      this.targetX = startX;
      this.zzzTimer = 0;
      this.barkSoundTimer = 0;
      this.dustTimer = 0;
      this.petCooldown = 0;
      this.fetchBall = null;
      this.fetchThrower = null;
      this.fetchPhase = null; // "chase" | "return" | null
      this.treatTarget = null;

      // Independent natural randomized eye blinking while sitting
      this.blinkTimer = 1.6 + Math.random() * 2.4;
      this.blinkDuration = 0;
      this.pendingDoubleBlink = false;

      // Preload all 6 animation strips (112x100 HD frames)
      const manifest = {
        sit: { src: `assets/sprites/${prefix}_sit.png?v=1`, fw: 112, fh: 100, frames: 4, fps: 2.6 },
        walk: { src: `assets/sprites/${prefix}_walk.png?v=1`, fw: 112, fh: 100, frames: 4, fps: 8.2 },
        lick: { src: `assets/sprites/${prefix}_lick.png?v=1`, fw: 112, fh: 100, frames: 2, fps: 3.2 },
        scratch: { src: `assets/sprites/${prefix}_scratch.png?v=1`, fw: 112, fh: 100, frames: 2, fps: 6.4 },
        bark: { src: `assets/sprites/${prefix}_bark.png?v=1`, fw: 112, fh: 100, frames: 2, fps: 5.0 },
        nap: { src: `assets/sprites/${prefix}_nap.png?v=1`, fw: 112, fh: 100, frames: 2, fps: 1.3 },
        carryBall: { src: `assets/sprites/${prefix}_carry_ball.png?v=1`, fw: 112, fh: 100, frames: 4, fps: 8.6 },
      };

      this.strips = {};
      for (const [key, spec] of Object.entries(manifest)) {
        const img = new Image();
        img.decoding = "async";
        img.src = spec.src;
        if (typeof img.decode === "function") img.decode().catch(() => {});
        this.strips[key] = { ...spec, img };
      }
    }

    setGroundY(newGroundY) {
      const lift = this.groundY - this.y;
      this.groundY = newGroundY;
      this.y = newGroundY - Math.max(0, lift);
    }

    hitTest(screenX, screenY, cameraX) {
      const cx = this.x - cameraX;
      const top = this.y - this.drawH;
      return (
        screenX >= cx - this.drawW * 0.48 &&
        screenX <= cx + this.drawW * 0.48 &&
        screenY >= top - 8 &&
        screenY <= this.y + 8
      );
    }

    pet() {
      if (this.petCooldown > 0) return false;
      this.petCooldown = 0.7;
      this.finishFetch();
      this.state = DOG_STATES.BARK;
      this.stateTimer = 1.9;
      this.animTime = 0;
      this.barkSoundTimer = 1.2;
      if (this.y >= this.groundY) {
        this.vy = -215; // Happy puppy hop
      }
      this.audio?.playBark?.(this.barkPitch);
      this.particles.spawnHearts(this.x, this.y - this.drawH - 2, 6, false);
      const msg = PET_BUBBLES[Math.floor(Math.random() * PET_BUBBLES.length)];
      this.particles.spawnFloatingText(this.x, this.y - this.drawH - 18, msg, "#fff5f8");
      return true;
    }

    /** Send this dog excitedly chasing a tossed tennis ball and bringing it back! */
    startFetch(ball, throwerChar, onFetchReturn = null) {
      if (!ball) return;
      this.fetchBall = ball;
      this.fetchThrower = throwerChar;
      this.onFetchReturn = onFetchReturn;
      this.fetchPhase = "chase";
      this.state = DOG_STATES.WALK;
      this.animTime = 0;
      this.audio?.playBark?.(this.barkPitch);
      this.particles.spawnFloatingText(this.x, this.y - this.drawH - 14, `${this.name}: Ball!! 🎾`, "#d9ff66");
    }

    hasCarryBallSprite() {
      const s = this.strips.carryBall;
      return Boolean(s && s.img && s.img.complete && s.img.naturalWidth > 0);
    }

    /** Send this dog excitedly trotting over to munch a tossed bone treat! */
    startTreatChase(treat) {
      if (!treat) return;
      this.finishFetch();
      this.treatTarget = treat;
      this.state = DOG_STATES.WALK;
      this.animTime = 0;
      this.audio?.playBark?.(this.barkPitch);
      this.particles.spawnFloatingText(this.x, this.y - this.drawH - 14, `${this.name}: Treat!! 🦴`, "#ffe3b3");
    }

    finishFetch() {
      if (this.fetchBall && this.fetchBall.carrierDog === this) {
        this.fetchBall.carrierDog = null;
      }
      this.fetchBall = null;
      this.fetchThrower = null;
      this.onFetchReturn = null;
      this.fetchPhase = null;
    }

    _pickNextBehavior(cameraX, viewW) {
      const roll = Math.random();
      if (roll < 0.34) {
        // Independent roam across their territory (never follows the player)
        let dir = Math.random() < 0.5 ? -1 : 1;
        if (this.x <= this.minX + 120) dir = 1;
        else if (this.x >= this.maxX - 120) dir = -1;
        const dist = 140 + Math.random() * 280;
        this.targetX = Math.max(this.minX, Math.min(this.maxX, this.x + dir * dist));
        this.state = DOG_STATES.WALK;
        this.stateTimer = 5.0;
      } else if (roll < 0.48) {
        this.state = DOG_STATES.TONGUE;
        this.stateTimer = 2.4 + Math.random() * 1.6;
      } else if (roll < 0.61) {
        this.state = DOG_STATES.SCRATCH;
        this.stateTimer = 2.2 + Math.random() * 1.2;
      } else if (roll < 0.73) {
        this.state = DOG_STATES.LICK;
        this.stateTimer = 2.5 + Math.random() * 1.4;
      } else if (roll < 0.83) {
        this.state = DOG_STATES.BARK;
        this.stateTimer = 1.5 + Math.random() * 0.7;
        this.barkSoundTimer = 0.08;
        // Only show bark bubble / play bark if dog is reasonably near the visible screen
        const sx = this.x - cameraX;
        if (sx >= -120 && sx <= viewW + 120) {
          const msg = BARK_BUBBLES[Math.floor(Math.random() * BARK_BUBBLES.length)];
          this.particles.spawnFloatingText(this.x, this.y - this.drawH - 14, msg, "#ffe8b6");
        }
      } else if (roll < 0.93) {
        this.state = DOG_STATES.NAP;
        this.stateTimer = 4.6 + Math.random() * 2.8;
        this.zzzTimer = 0.9;
      } else {
        this.state = DOG_STATES.SIT;
        this.stateTimer = 2.4 + Math.random() * 1.8;
      }
      this.animTime = 0;
    }

    update(dt, cameraX = 0, viewW = 1280) {
      this.animTime += dt;
      if (this.petCooldown > 0) this.petCooldown = Math.max(0, this.petCooldown - dt);

      // Gravity for playful pet/bark hops
      if (this.y < this.groundY || this.vy < 0) {
        this.vy += 1200 * dt;
        this.y += this.vy * dt;
        if (this.y >= this.groundY) {
          this.y = this.groundY;
          this.vy = 0;
        }
      }

      // Natural randomized eye blinking while sitting calmly
      if (this.state === DOG_STATES.SIT) {
        if (this.blinkDuration > 0) {
          this.blinkDuration = Math.max(0, this.blinkDuration - dt);
          if (this.blinkDuration === 0) {
            if (this.pendingDoubleBlink) {
              this.pendingDoubleBlink = false;
              this.blinkTimer = 0.16;
            } else {
              this.blinkTimer = 2.2 + Math.random() * 2.8;
            }
          }
        } else {
          this.blinkTimer -= dt;
          if (this.blinkTimer <= 0) {
            this.blinkDuration = 0.14 + Math.random() * 0.05;
            this.pendingDoubleBlink = Math.random() < 0.2;
          }
        }
      } else {
        this.blinkDuration = 0;
        this.pendingDoubleBlink = false;
      }

      // Excited bone-treat chase override!
      if (this.treatTarget) {
        if (this.treatTarget.eaten || this.treatTarget.life <= 0) {
          this.treatTarget = null;
        } else {
          const dx = this.treatTarget.x - this.x;
          if (Math.abs(dx) <= 26 && this.treatTarget.y >= this.groundY - 40) {
            this.treatTarget.eaten = true;
            this.treatTarget = null;
            this.state = DOG_STATES.LICK;
            this.stateTimer = 2.6;
            this.animTime = 0;
            this.vy = -210;
            this.audio?.playBark?.(this.barkPitch);
            this.audio?.playNom?.();
            this.particles.spawnHearts(this.x, this.y - this.drawH, 7, false);
            this.particles.spawnSparkles(this.x, this.y - this.drawH + 6, 8, "#ffd166");
            this.particles.spawnFloatingText(
              this.x,
              this.y - this.drawH - 18,
              `Cronch!! Good girl, ${this.name}!! 🦴♥`,
              "#fff3b0"
            );
          } else {
            const dir = Math.sign(dx) || 1;
            this.facing = dir;
            this.state = DOG_STATES.WALK;
            this.x += dir * (this.walkSpeed * 1.75) * dt;
            this.x = Math.max(
              CONFIG.WORLD_PADDING_LEFT + 16,
              Math.min(CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT - 16, this.x)
            );
          }
          return;
        }
      }

      // Excited ball fetch override (chase ball -> catch -> bring back -> happy bark!)
      if (this.fetchBall && this.fetchPhase) {
        if (this.fetchBall.life <= 0 || this.fetchBall.state === "returned") {
          this.finishFetch();
        } else if (this.fetchPhase === "chase") {
          const dx = this.fetchBall.x - this.x;
          if (Math.abs(dx) <= 26 && this.fetchBall.y >= this.groundY - 56) {
            this.fetchBall.state = "carried";
            this.fetchBall.carrierDog = this;
            this.fetchPhase = "return";
            this.vy = -170;
            this.audio?.playBark?.(this.barkPitch);
            this.particles.spawnHearts(this.x, this.y - this.drawH, 4, false);
            this.particles.spawnFloatingText(this.x, this.y - this.drawH - 16, "Caught it!! 🎾🐾", "#fff3b0");
          } else {
            const dir = Math.sign(dx) || 1;
            this.facing = dir;
            this.state = DOG_STATES.WALK;
            this.x += dir * (this.walkSpeed * 1.95) * dt;
            this.x = Math.max(CONFIG.WORLD_PADDING_LEFT + 16, Math.min(CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT - 16, this.x));
            this.dustTimer -= dt;
            if (this.dustTimer <= 0) {
              this.dustTimer = 0.2;
              this.particles.spawnDust(this.x - dir * 10, this.groundY, 1);
            }
          }
          return;
        } else if (this.fetchPhase === "return" && this.fetchThrower) {
          const targetX = this.fetchThrower.x + (this.x < this.fetchThrower.x ? -52 : 52);
          const dx = targetX - this.x;
          if (Math.abs(dx) <= 22) {
            const thrower = this.fetchThrower;
            const throwerX = thrower.x;
            const onReturn = this.onFetchReturn;
            this.fetchBall.state = "returned";
            this.finishFetch();
            this.facing = throwerX >= this.x ? 1 : -1;
            this.state = DOG_STATES.BARK;
            this.stateTimer = 1.9;
            this.animTime = 0;
            this.barkSoundTimer = 0.8;
            this.vy = -180;
            this.audio?.playBark?.(this.barkPitch);
            this.particles.spawnHearts(this.x, this.y - this.drawH, 6, false);
            this.particles.spawnFloatingText(this.x, this.y - this.drawH - 18, "Arf!! ♥🎾", "#ffe3ec");
            if (onReturn) {
              onReturn(thrower, this);
            }
          } else {
            const dir = Math.sign(dx) || 1;
            this.facing = dir;
            this.state = DOG_STATES.WALK;
            this.x += dir * (this.walkSpeed * 1.55) * dt;
            this.x = Math.max(CONFIG.WORLD_PADDING_LEFT + 16, Math.min(CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT - 16, this.x));
          }
          return;
        }
      }

      // Autonomous walking toward chosen independent roam point
      if (this.state === DOG_STATES.WALK) {
        const dx = this.targetX - this.x;
        if (Math.abs(dx) <= 8) {
          this.x = this.targetX;
          this._pickNextBehavior(cameraX, viewW);
          if (this.state === DOG_STATES.WALK) {
            this.state = Math.random() < 0.5 ? DOG_STATES.TONGUE : DOG_STATES.SIT;
            this.stateTimer = 2.2 + Math.random() * 1.6;
            this.animTime = 0;
          }
        } else {
          const dir = Math.sign(dx);
          this.facing = dir;
          this.x += dir * this.walkSpeed * dt;
          this.x = Math.max(this.minX, Math.min(this.maxX, this.x));
          this.dustTimer -= dt;
          if (this.dustTimer <= 0) {
            this.dustTimer = 0.34;
            this.particles.spawnDust(this.x - dir * 10, this.groundY, 1);
          }
        }
        return;
      }

      // Bark SFX (only when on/near screen so distant dogs stay peaceful)
      if (this.state === DOG_STATES.BARK) {
        this.barkSoundTimer -= dt;
        if (this.barkSoundTimer <= 0) {
          this.barkSoundTimer = 0.85;
          const sx = this.x - cameraX;
          if (sx >= -120 && sx <= viewW + 120) {
            this.audio?.playBark?.(this.barkPitch);
          }
        }
      }

      // Soft cozy sleep sparkles while napping
      if (this.state === DOG_STATES.NAP) {
        this.zzzTimer -= dt;
        if (this.zzzTimer <= 0) {
          this.zzzTimer = 1.9;
          this.particles.spawnSparkles(this.x + this.facing * 12, this.y - 36, 2, "#ffd166");
        }
      }

      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this._pickNextBehavior(cameraX, viewW);
      }
    }

    draw(ctx, sprites, cameraX) {
      let stripKey = "sit";
      let frameIdx = 0;
      let offsetY = 0;
      let scaleX = 1;
      let scaleY = 1;

      switch (this.state) {
        case DOG_STATES.WALK:
          if (this.fetchPhase === "return" && this.hasCarryBallSprite()) {
            stripKey = "carryBall";
            frameIdx = Math.floor(this.animTime * this.strips.carryBall.fps) % this.strips.carryBall.frames;
            offsetY = -Math.abs(Math.sin(this.animTime * 11.5)) * 2.4;
          } else {
            stripKey = "walk";
            frameIdx = Math.floor(this.animTime * this.strips.walk.fps) % this.strips.walk.frames;
            offsetY = -Math.abs(Math.sin(this.animTime * 11)) * 2.2;
          }
          break;
        case DOG_STATES.LICK:
          stripKey = "lick";
          frameIdx = Math.floor(this.animTime * this.strips.lick.fps) % this.strips.lick.frames;
          break;
        case DOG_STATES.SCRATCH:
          stripKey = "scratch";
          frameIdx = Math.floor(this.animTime * this.strips.scratch.fps) % this.strips.scratch.frames;
          // Lively tiny wiggle while scratching ear/body
          scaleX = 1 + Math.sin(this.animTime * 22) * 0.018;
          scaleY = 1 - Math.sin(this.animTime * 22) * 0.014;
          break;
        case DOG_STATES.BARK:
          stripKey = "bark";
          frameIdx = Math.floor(this.animTime * this.strips.bark.fps) % this.strips.bark.frames;
          offsetY = -Math.abs(Math.sin(this.animTime * 9.5)) * 3.0;
          break;
        case DOG_STATES.NAP: {
          stripKey = "nap";
          frameIdx = Math.floor(this.animTime * this.strips.nap.fps) % this.strips.nap.frames;
          const napBreath = Math.sin(this.animTime * 2.2);
          scaleY = 1 + napBreath * 0.018;
          scaleX = 1 - napBreath * 0.01;
          break;
        }
        case DOG_STATES.TONGUE: {
          stripKey = "sit";
          // Alternate sticking tongue out (frame 3) with wagging tail (frame 1) + subtle panting bounce
          frameIdx = Math.floor(this.animTime * 3.4) % 4 === 0 ? 1 : 3;
          const pant = Math.sin(this.animTime * 9.0);
          scaleY = 1 + pant * 0.016;
          scaleX = 1 - pant * 0.012;
          break;
        }
        default: {
          // SIT: gentle tail wiggling + fur breathing + natural randomized eye blinking!
          stripKey = "sit";
          if (this.blinkDuration > 0) {
            frameIdx = 2; // Peaceful closed-eye blink
          } else {
            frameIdx = Math.floor(this.animTime * 3.2) % 2; // 0 <-> 1 tail wiggle & fur shift
          }
          const breath = Math.sin(this.animTime * 2.8);
          scaleY = 1 + breath * 0.014;
          scaleX = 1 - breath * 0.008;
          break;
        }
      }

      const strip = this.strips[stripKey];
      if (!strip || !strip.img.complete || strip.img.naturalWidth === 0) return;

      const screenX = Math.round(this.x - cameraX);
      if (screenX < -120 || screenX > ctx.canvas.width + 120) return;

      // Soft ground shadow
      ctx.save();
      ctx.fillStyle = "rgba(18, 10, 32, 0.30)";
      ctx.beginPath();
      ctx.ellipse(screenX, Math.round(this.groundY + 2), 24, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(screenX, Math.round(this.y + offsetY));
      ctx.scale((this.facing === -1 ? -1 : 1) * scaleX, scaleY);
      ctx.drawImage(
        strip.img,
        frameIdx * strip.fw,
        0,
        strip.fw,
        strip.fh,
        -this.drawW / 2,
        -this.drawH,
        this.drawW,
        this.drawH
      );
      ctx.restore();

      // Crisp white pixel name tag underneath, matching Cloud's exact format
      if (this.name && sprites && sprites.drawNameTag) {
        sprites.drawNameTag(ctx, this.name, screenX, this.groundY + 7, {
          fontSize: 10,
          baseline: "top",
        });
      }
    }
  }

  PW.RoamingDog = RoamingDog;
  PW.DOG_STATES = DOG_STATES;
})(window.PixelWorld);
