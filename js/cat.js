/**
 * ============================================================================
 *  CAT.JS — Autonomous Companion Pixel Cat (Sit, Walk, Lick Paw, Stretch, Nap)
 * ============================================================================
 *  Follows Sean & Iza playfully along the trail, sits, grooms/licks its paw,
 *  stretches, loafs, curls up to nap, and purrs with hearts when clicked/tapped!
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  const CAT_STATES = Object.freeze({
    SIT: "SIT",
    WALK: "WALK",
    LICK: "LICK",
    STRETCH: "STRETCH",
    LOAF: "LOAF",
    NAP: "NAP",
  });

  const CAT_STRIPS = {
    sit: { src: "assets/sprites/cat_sit.png?v=6", fw: 80, fh: 72, frames: 4, fps: 3.2 },
    walk: { src: "assets/sprites/cat_walk.png?v=6", fw: 80, fh: 72, frames: 4, fps: 8.5 },
    lick: { src: "assets/sprites/cat_lick.png?v=6", fw: 80, fh: 72, frames: 4, fps: 3.4 },
    stretch: { src: "assets/sprites/cat_stretch.png?v=6", fw: 80, fh: 72, frames: 2, fps: 1 },
    nap: { src: "assets/sprites/cat_nap.png?v=6", fw: 80, fh: 72, frames: 2, fps: 1.4 },
  };

  const PET_MESSAGES = [
    "Meow! ♥",
    "Purrrrr~ ♥",
    "Mrrp! ♥",
    "*happy kitty* ♥",
  ];

  class CompanionCat {
    constructor(groundY, audio, particles, content) {
      this.audio = audio;
      this.particles = particles;
      this.name = (content && content.catName) || "";

      this.x = 262;
      this.groundY = groundY;
      this.y = groundY;
      this.vy = 0;
      this.facing = 1; // 1 = right (matches sprites), -1 = left

      this.drawW = 76;
      this.drawH = 68;
      this.walkSpeed = 138;

      this.state = CAT_STATES.SIT;
      this.stateTimer = 2.6;
      this.animTime = 0;
      this.targetX = this.x;
      this.zzzTimer = 0;
      this.petCooldown = 0;
      this.treatTarget = null;

      // Preload & pre-decode all 5 cat animation strips silently during intro
      this.strips = {};
      for (const [key, spec] of Object.entries(CAT_STRIPS)) {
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

    /** Check if a canvas click/tap coordinate hits the cat for petting */
    hitTest(screenX, screenY, cameraX) {
      const cx = this.x - cameraX;
      const top = this.y - this.drawH;
      return (
        screenX >= cx - this.drawW * 0.5 &&
        screenX <= cx + this.drawW * 0.5 &&
        screenY >= top - 8 &&
        screenY <= this.y + 8
      );
    }

    /** Trigger adorable pet reaction: happy hop, stretch, meow chime, hearts */
    pet() {
      if (this.petCooldown > 0) return false;
      this.petCooldown = 0.7;
      this.state = CAT_STATES.STRETCH;
      this.stateTimer = 2.0;
      this.animTime = 0;
      if (this.y >= this.groundY) {
        this.vy = -210; // Tiny happy kitty hop
      }
      if (this.audio && this.audio.playMeow) {
        this.audio.playMeow();
      }
      this.particles.spawnHearts(this.x, this.y - this.drawH - 4, 6, false);
      const msg = PET_MESSAGES[Math.floor(Math.random() * PET_MESSAGES.length)];
      this.particles.spawnFloatingText(this.x, this.y - this.drawH - 18, msg, "#fff5f8");
      return true;
    }

    /** Send Cloud happily running over to munch a tossed fish treat! */
    startTreatChase(treat) {
      if (!treat) return;
      this.treatTarget = treat;
      this.state = CAT_STATES.WALK;
      this.animTime = 0;
      this.audio?.playMeow?.();
      this.particles.spawnFloatingText(this.x, this.y - this.drawH - 12, `${this.name}: Fishy!! 🐟`, "#a0e7e5");
    }

    _pickNextIdleState(anchorX) {
      const roll = Math.random();
      if (roll < 0.28) {
        this.state = CAT_STATES.LICK;
        this.stateTimer = 2.6 + Math.random() * 1.4;
      } else if (roll < 0.50) {
        // Short playful stroll near the couple
        const offset = (Math.random() < 0.5 ? -1 : 1) * (55 + Math.random() * 65);
        this.targetX = Math.max(
          CONFIG.WORLD_PADDING_LEFT + 20,
          Math.min(CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT - 20, anchorX + offset)
        );
        this.state = CAT_STATES.WALK;
        this.stateTimer = 3.0;
      } else if (roll < 0.64) {
        this.state = CAT_STATES.STRETCH;
        this.stateTimer = 1.6;
      } else if (roll < 0.78) {
        this.state = CAT_STATES.LOAF;
        this.stateTimer = 3.2 + Math.random() * 1.8;
      } else if (roll < 0.90) {
        this.state = CAT_STATES.NAP;
        this.stateTimer = 4.5 + Math.random() * 2.5;
      } else {
        this.state = CAT_STATES.SIT;
        this.stateTimer = 2.4 + Math.random() * 1.5;
      }
      this.animTime = 0;
    }

    update(dt, activeChar, bothSittingOnBench = false, benchX = CONFIG.BENCH_X) {
      this.animTime += dt;
      if (this.petCooldown > 0) this.petCooldown = Math.max(0, this.petCooldown - dt);

      // Gravity for happy pet hop
      if (this.y < this.groundY || this.vy < 0) {
        this.vy += 1200 * dt;
        this.y += this.vy * dt;
        if (this.y >= this.groundY) {
          this.y = this.groundY;
          this.vy = 0;
        }
      }

      // Excited fish-treat chase override!
      if (this.treatTarget) {
        if (this.treatTarget.eaten || this.treatTarget.life <= 0) {
          this.treatTarget = null;
        } else {
          const dx = this.treatTarget.x - this.x;
          if (Math.abs(dx) <= 24 && this.treatTarget.y >= this.groundY - 36) {
            this.treatTarget.eaten = true;
            this.treatTarget = null;
            this.state = CAT_STATES.LICK;
            this.stateTimer = 2.5;
            this.animTime = 0;
            this.vy = -215;
            this.audio?.playMeow?.();
            this.audio?.playNom?.();
            this.particles.spawnHearts(this.x, this.y - this.drawH, 7, false);
            this.particles.spawnSparkles(this.x, this.y - this.drawH + 6, 8, "#ffd166");
            this.particles.spawnFloatingText(this.x, this.y - this.drawH - 16, "Purr~ yummy fish!! 🐟♥", "#fff0f5");
          } else {
            const dir = Math.sign(dx) || 1;
            this.facing = dir;
            this.state = CAT_STATES.WALK;
            this.x += dir * (this.walkSpeed * 1.65) * dt;
            this.x = Math.max(
              CONFIG.WORLD_PADDING_LEFT + 10,
              Math.min(CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT - 10, this.x)
            );
          }
          return;
        }
      }

      // When Sean & Iza sit together on the bench, Cloud trots over to nap cozily beside them!
      if (bothSittingOnBench) {
        const cozySpotX = benchX + 88;
        const dx = cozySpotX - this.x;
        if (Math.abs(dx) > 12) {
          this.state = CAT_STATES.WALK;
          this.facing = Math.sign(dx);
          this.x += this.facing * this.walkSpeed * dt;
        } else if (this.state !== CAT_STATES.NAP && this.state !== CAT_STATES.STRETCH) {
          this.state = CAT_STATES.NAP;
          this.facing = -1;
          this.animTime = 0;
          this.stateTimer = 6.0;
        }
        return;
      }

      const distToPlayer = activeChar.x - this.x;
      const absDist = Math.abs(distToPlayer);

      // If active player walks far away, wake up and trot along after them!
      if (absDist > 165) {
        const followSide = distToPlayer > 0 ? -78 : 78;
        this.targetX = activeChar.x + followSide;
        if (this.state !== CAT_STATES.WALK) {
          this.state = CAT_STATES.WALK;
          this.animTime = 0;
        }
        this.stateTimer = 1.2;
      }

      if (this.state === CAT_STATES.WALK) {
        const dx = this.targetX - this.x;
        if (Math.abs(dx) <= 8) {
          this.x = this.targetX;
          // Face toward the active player once arrived
          if (Math.abs(activeChar.x - this.x) > 16) {
            this.facing = activeChar.x > this.x ? 1 : -1;
          }
          this.state = Math.random() < 0.45 ? CAT_STATES.LICK : CAT_STATES.SIT;
          this.stateTimer = 2.5 + Math.random() * 1.6;
          this.animTime = 0;
        } else {
          const dir = Math.sign(dx);
          this.facing = dir;
          const speedBoost = absDist > 300 ? 1.55 : 1.0;
          this.x += dir * this.walkSpeed * speedBoost * dt;
          this.x = Math.max(
            CONFIG.WORLD_PADDING_LEFT + 10,
            Math.min(CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT - 10, this.x)
          );
        }
        return;
      }

      // Cozy floating "zZz" while napping
      if (this.state === CAT_STATES.NAP) {
        this.zzzTimer -= dt;
        if (this.zzzTimer <= 0) {
          this.zzzTimer = 1.8;
          this.particles.spawnSparkles(this.x + this.facing * 12, this.y - 36, 2, "#d8b4fe");
        }
      }

      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this._pickNextIdleState(activeChar.x);
      }
    }

    draw(ctx, sprites, cameraX) {
      let stripKey = "sit";
      let forcedFrame = null;

      switch (this.state) {
        case CAT_STATES.WALK:
          stripKey = "walk";
          break;
        case CAT_STATES.LICK:
          stripKey = "lick";
          break;
        case CAT_STATES.STRETCH:
          stripKey = "stretch";
          forcedFrame = 0;
          break;
        case CAT_STATES.LOAF:
          stripKey = "stretch";
          forcedFrame = 1;
          break;
        case CAT_STATES.NAP:
          stripKey = "nap";
          break;
        default:
          stripKey = "sit";
      }

      const strip = this.strips[stripKey];
      if (!strip || !strip.img.complete || strip.img.naturalWidth === 0) return;

      const screenX = Math.round(this.x - cameraX);
      if (screenX < -100 || screenX > ctx.canvas.width + 100) return;

      // Soft ground shadow
      ctx.save();
      ctx.fillStyle = "rgba(18, 10, 32, 0.30)";
      ctx.beginPath();
      ctx.ellipse(screenX, Math.round(this.groundY + 2), 20, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const frameIdx =
        forcedFrame !== null
          ? forcedFrame
          : Math.floor(this.animTime * strip.fps) % strip.frames;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(screenX, Math.round(this.y));
      ctx.scale(this.facing === -1 ? -1 : 1, 1);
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

      // Smaller white name tag placed cleanly underneath the kitty
      if (this.name && sprites && sprites.drawNameTag) {
        sprites.drawNameTag(ctx, this.name, screenX, this.groundY + 7, {
          fontSize: 10,
          baseline: "top",
        });
      }
    }
  }

  PW.CompanionCat = CompanionCat;
  PW.CAT_STATES = CAT_STATES;
})(window.PixelWorld);
