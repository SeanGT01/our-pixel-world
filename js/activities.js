/**
 * ============================================================================
 *  ACTIVITIES.JS — Hidden Pixel Tulips, Dog Fetch Ball, Arcade Cabinet &
 *                  Live "Days Together" Milestone Signpost
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  // 8 Hidden Pixel Tulips scattered across the trail (ONLY visible & collectible by Iza!)
  const TULIP_SPOTS = [
    { x: 455, yOff: 22, color: "#ff7597", hi: "#ffd6e5" },
    { x: 1369, yOff: 132, color: "#c77dff", hi: "#f3d5ff" },
    { x: 1759, yOff: 22, color: "#ffd166", hi: "#fff8d6" },
    { x: 2209, yOff: 24, color: "#ff4d7d", hi: "#ffb3c6" },
    { x: 2569, yOff: 136, color: "#ffd166", hi: "#fff8d6" },
    { x: 3249, yOff: 22, color: "#ff8fab", hi: "#ffe5ec" },
    { x: 3744, yOff: 134, color: "#c77dff", hi: "#f3d5ff" },
    { x: 4439, yOff: 24, color: "#ff4d7d", hi: "#ffd6e5" },
  ];

  class WorldActivities {
    constructor(content, audio, particles) {
      this.content = content || {};
      this.audio = audio;
      this.particles = particles;

      this.arcadeX = CONFIG.ARCADE_X || 2000;
      this.memoryArcadeX = CONFIG.MEMORY_ARCADE_X || 2155;
      this.milestoneX = CONFIG.MILESTONE_X || 105;
      this.treatStandX = CONFIG.TREAT_STAND_X || 1810;

      // Collectible tulips
      this.tulips = TULIP_SPOTS.map((spot, idx) => ({
        id: idx,
        ...spot,
        collected: false,
        phase: idx * 0.9,
      }));
      this.allTulipsRewarded = false;

      // Active fetch tennis ball for Chope & Panda
      this.ball = null; // { x, y, vx, vy, state: "flying"|"carried", carrierDog, throwerChar, life }

      // Active tossed pet treats for Cloud (fish) & Chope/Panda (bones)
      this.treats = [];
      this._nextTreatPetIdx = 0;

      // HD Pet Treat Stall sprite sheet (4 x 256x256: Idle0, Idle1, Serve, Cheer) + 2-frame natural blink
      // Uniformly scaled 224x224 (zero stretching!) so roofline (217px) & awning (140px) match Takoyaki Stall (209px / 135px)!
      this.treatStallFrameW = 256;
      this.treatStallFrameH = 256;
      this.treatStallDrawW = 224;
      this.treatStallDrawH = 224;

      this.treatStallImg = new Image();
      this.treatStallImg.decoding = "async";
      this.treatStallImg.src = "assets/sprites/pet_treat_stall.png?v=7";
      if (typeof this.treatStallImg.decode === "function") this.treatStallImg.decode().catch(() => {});

      this.treatStallBlinkImg = new Image();
      this.treatStallBlinkImg.decoding = "async";
      this.treatStallBlinkImg.src = "assets/sprites/pet_treat_stall_blink.png?v=7";
      if (typeof this.treatStallBlinkImg.decode === "function") this.treatStallBlinkImg.decode().catch(() => {});

      // Exact horizontal 1:1 fish & bone sprites extracted from Sean & Iza's treat-throw hands!
      this.treatFishImg = new Image();
      this.treatFishImg.decoding = "async";
      this.treatFishImg.src = "assets/sprites/treat_fish.png?v=3";
      if (typeof this.treatFishImg.decode === "function") this.treatFishImg.decode().catch(() => {});

      this.treatBoneImg = new Image();
      this.treatBoneImg.decoding = "async";
      this.treatBoneImg.src = "assets/sprites/treat_bone.png?v=3";
      if (typeof this.treatBoneImg.decode === "function") this.treatBoneImg.decode().catch(() => {});

      // Natural organic idle movement, randomized eye blinking & feeding reaction state
      this.treatIdlePose = 0; // 0 = upright smile, 1 = cute tilted head + ponytail sway + lifted bone
      this.treatIdleTimer = 2.6 + Math.random() * 1.8;
      this.treatBlinkTimer = 2.0 + Math.random() * 2.5;
      this.treatBlinkDuration = 0;
      this.treatPendingDoubleBlink = false;
      this.treatReactTimer = 0;
      this.treatReactElapsed = 0;
    }

    getTulipProgress() {
      const found = this.tulips.filter((t) => t.collected).length;
      return { found, total: this.tulips.length };
    }

    isNearArcade(playerX) {
      return Math.abs(playerX - this.arcadeX) <= 74;
    }

    hitTestArcade(screenX, screenY, cameraX, groundY) {
      const sx = this.arcadeX - cameraX;
      return (
        screenX >= sx - 36 &&
        screenX <= sx + 36 &&
        screenY >= groundY - 122 &&
        screenY <= groundY + 4
      );
    }

    isNearMemoryArcade(playerX) {
      return Math.abs(playerX - this.memoryArcadeX) <= 74;
    }

    hitTestMemoryArcade(screenX, screenY, cameraX, groundY) {
      const sx = this.memoryArcadeX - cameraX;
      return (
        screenX >= sx - 38 &&
        screenX <= sx + 38 &&
        screenY >= groundY - 132 &&
        screenY <= groundY + 4
      );
    }

    isNearTreatStand(playerX) {
      return Math.abs(playerX - this.treatStandX) <= 104;
    }

    hitTestTreatStand(screenX, screenY, cameraX, groundY) {
      const sx = this.treatStandX - cameraX;
      return (
        screenX >= sx - 94 &&
        screenX <= sx + 94 &&
        screenY >= groundY - 218 &&
        screenY <= groundY + 4
      );
    }

    /** Trigger vendor girl's joyful serving + cheering reaction when a pet is fed! */
    _triggerVendorFeedReaction(petName, isFish, groundY) {
      this.treatReactTimer = 2.8;
      this.treatReactElapsed = 0;
      this.treatBlinkDuration = 0;

      const gy = groundY || 460;
      this.particles?.spawnHearts?.(this.treatStandX, gy - 148, 4, false);
      this.particles?.spawnSparkles?.(this.treatStandX, gy - 130, 7, "#ffd166");
    }

    /** Resolve which pet gets the next treat (consumes the auto rotation once). */
    resolveTreatTarget(targetId) {
      const order = ["cloud", "chope", "panda"];
      if (!targetId || targetId === "auto") {
        const chosen = order[this._nextTreatPetIdx % order.length];
        this._nextTreatPetIdx += 1;
        return chosen;
      }
      return targetId;
    }

    /** Toss a yummy pixel fish (Cloud) or bone treat (Chope / Panda)! */
    tossTreat(targetId, throwerChar, cat, dogs = []) {
      if (!throwerChar) return null;
      const chosen = this.resolveTreatTarget(targetId);

      const isFish = chosen === "cloud";
      const dir = throwerChar.facing || 1;
      const releaseY = throwerChar.id === "boy" ? throwerChar.y - 92 : throwerChar.y - 82;
      const treat = {
        kind: isFish ? "fish" : "bone",
        targetId: chosen,
        x: throwerChar.x + dir * 28,
        y: releaseY,
        vx: dir * (165 + Math.random() * 55),
        vy: -255,
        facing: dir,
        angle: -0.68 * dir,
        eaten: false,
        life: 12.0,
      };
      this.treats.push(treat);
      if (this.treats.length > 6) this.treats.shift();

      this.audio?.playJump?.();
      this.particles?.spawnSparkles?.(treat.x, treat.y, 5, isFish ? "#a0e7e5" : "#ffe3b3");

      if (isFish && cat) {
        if (Math.abs(cat.x - treat.x) > 760) {
          cat.x = Math.max(
            CONFIG.WORLD_PADDING_LEFT + 30,
            Math.min(CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT - 30, treat.x - dir * 320)
          );
        }
        cat.startTreatChase?.(treat);
        this._triggerVendorFeedReaction(cat.name || "Cloud", true, throwerChar.groundY);
        return "Cloud";
      }

      const targetDog = dogs.find((d) => d.id === chosen) || dogs[0];
      if (targetDog) {
        if (Math.abs(targetDog.x - treat.x) > 760) {
          targetDog.x = Math.max(
            CONFIG.WORLD_PADDING_LEFT + 40,
            Math.min(CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT - 40, treat.x + dir * 360)
          );
        }
        targetDog.startTreatChase?.(treat);
        this._triggerVendorFeedReaction(targetDog.name || "Chope", false, throwerChar.groundY);
        return targetDog.name;
      }
      return null;
    }

    /** Toss a bouncy pixel tennis ball for Chope or Panda to fetch! */
    tossBall(throwerChar, dogs, onDogReturn = null) {
      if (!throwerChar) return false;
      if (dogs && dogs.length) {
        for (let i = 0; i < dogs.length; i++) {
          dogs[i].finishFetch?.();
        }
      }
      const dir = throwerChar.facing || 1;
      const releaseY = throwerChar.id === "boy" ? throwerChar.y - 94 : throwerChar.y - 84;
      this.ball = {
        x: throwerChar.x + dir * 28,
        y: releaseY,
        vx: dir * 320,
        vy: -310,
        angle: 0,
        state: "flying",
        carrierDog: null,
        throwerChar,
        life: 14.0,
      };
      this.audio?.playJump?.();
      this.particles?.spawnSparkles?.(this.ball.x, this.ball.y, 5, "#d9ff66");

      // Pick the closest roaming dog (Chope or Panda) to excitedly chase the ball!
      if (dogs && dogs.length) {
        let bestDog = null;
        let bestDist = Infinity;
        for (let i = 0; i < dogs.length; i++) {
          const d = dogs[i];
          const dist = Math.abs(d.x - this.ball.x);
          if (dist < bestDist) {
            bestDist = dist;
            bestDog = d;
          }
        }
        if (bestDog) {
          // If the nearest dog is very far off-screen, bring her gently closer off-edge so fetch is fun anywhere!
          if (bestDist > 920) {
            bestDog.x = Math.max(
              CONFIG.WORLD_PADDING_LEFT + 40,
              Math.min(CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT - 40, throwerChar.x + dir * 460)
            );
          }
          bestDog.startFetch(this.ball, throwerChar, onDogReturn);
        }
      }
      return true;
    }

    update(dt, groundY, couple, dogs, callbacks = {}) {
      // 1. Check Hidden Pixel Tulip pickups — Iza can collect tulips when active OR riding piggyback!
      const active = couple.getActiveCharacter();
      const carrying = couple.isCarrying();
      if ((active && active.id === "girl") || carrying) {
        const ch = couple.girl;
        const boy = couple.boy;
        const charCx = ch.x;
        const charCy = ch.y - ch.hitboxH * 0.5;
        for (let i = 0; i < this.tulips.length; i++) {
          const t = this.tulips[i];
          if (t.collected) continue;
          const ty = groundY - t.yOff - 14;
          let hit = false;
          if (carrying) {
            const dx = Math.min(Math.abs(ch.x - t.x), Math.abs(boy.x - t.x));
            const topY = ch.y - ch.hitboxH - 22;
            const bottomY = boy.y + 14;
            hit = dx <= 44 && ty >= topY && ty <= bottomY;
          } else {
            const dx = Math.abs(charCx - t.x);
            const dy = Math.abs(charCy - ty);
            hit = dx <= 40 && dy <= ch.hitboxH * 0.55 + 22;
          }
          if (hit) {
            t.collected = true;
            const prog = this.getTulipProgress();
            this.audio?.playTulipCollect?.();
            this.particles?.spawnHearts?.(t.x, ty - 8, 7, false);
            this.particles?.spawnSparkles?.(t.x, ty, 10, "#ffd166");
            this.particles?.spawnFloatingText?.(
              t.x,
              ty - 24,
              `🌷 Tulip found! (${prog.found} / ${prog.total})`,
              "#ffd6e5"
            );
            callbacks.onTulipUpdate?.(prog);

            if (prog.found === prog.total && !this.allTulipsRewarded) {
              this.allTulipsRewarded = true;
              callbacks.onAllTulipsFound?.(carrying ? boy.x : ch.x, groundY);
            }
          }
        }
      }

      // 2. Update Bouncy Fetch Ball physics
      if (this.ball) {
        this.ball.life -= dt;
        if (this.ball.life <= 0) {
          if (this.ball.carrierDog) {
            this.ball.carrierDog.finishFetch();
          }
          this.ball = null;
        } else if (this.ball.state === "flying") {
          this.ball.vy += 980 * dt;
          this.ball.x += this.ball.vx * dt;
          this.ball.y += this.ball.vy * dt;
          this.ball.angle = (this.ball.angle || 0) + this.ball.vx * dt * 0.075;

          // Keep inside world edges
          const minX = CONFIG.WORLD_PADDING_LEFT + 16;
          const maxX = CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT - 16;
          if (this.ball.x < minX) {
            this.ball.x = minX;
            this.ball.vx = Math.abs(this.ball.vx) * 0.65;
          } else if (this.ball.x > maxX) {
            this.ball.x = maxX;
            this.ball.vx = -Math.abs(this.ball.vx) * 0.65;
          }

          // Ground bounce
          if (this.ball.y >= groundY - 6) {
            this.ball.y = groundY - 6;
            if (Math.abs(this.ball.vy) > 65) {
              this.ball.vy = -this.ball.vy * 0.56;
              this.ball.vx *= 0.84;
              this.particles?.spawnDust?.(this.ball.x, groundY, 2);
            } else {
              this.ball.vy = 0;
              this.ball.vx *= Math.pow(0.08, dt);
              if (Math.abs(this.ball.vx) < 4) this.ball.vx = 0;
            }
          }
        } else if (this.ball.state === "carried" && this.ball.carrierDog) {
          const dog = this.ball.carrierDog;
          this.ball.x = dog.x + dog.facing * 24;
          this.ball.y = dog.y - 34;
        } else if (this.ball.state === "returned") {
          this.ball = null;
        }
      }

      // 3. Update active tossed pet treats (fish for Cloud, bones for Chope & Panda)
      for (let i = this.treats.length - 1; i >= 0; i--) {
        const tr = this.treats[i];
        tr.life -= dt;
        if (tr.eaten || tr.life <= 0) {
          this.treats.splice(i, 1);
          continue;
        }
        tr.vy += 940 * dt;
        tr.x += tr.vx * dt;
        tr.y += tr.vy * dt;
        const airborne = tr.y < groundY - 7 || Math.abs(tr.vy) > 15;
        if (airborne) {
          tr.angle = (tr.angle || 0) + (tr.vx >= 0 ? 1 : -1) * dt * 8.5;
        } else {
          // Gently settle flat on the ground once landed
          tr.angle = (tr.angle || 0) * Math.pow(0.002, dt);
          if (Math.abs(tr.angle) < 0.03) tr.angle = 0;
        }
        const minX = CONFIG.WORLD_PADDING_LEFT + 18;
        const maxX = CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT - 18;
        if (tr.x < minX) {
          tr.x = minX;
          tr.vx = Math.abs(tr.vx) * 0.5;
        } else if (tr.x > maxX) {
          tr.x = maxX;
          tr.vx = -Math.abs(tr.vx) * 0.5;
        }
        if (tr.y >= groundY - 6) {
          tr.y = groundY - 6;
          if (Math.abs(tr.vy) > 55) {
            tr.vy = -tr.vy * 0.42;
            tr.vx *= 0.72;
          } else {
            tr.vy = 0;
            tr.vx *= Math.pow(0.05, dt);
            if (Math.abs(tr.vx) < 4) tr.vx = 0;
          }
        }
      }

      // 4. Update Pet Treat Vendor organic idle sway, natural blinking & feeding cheer reaction
      if (this.treatReactTimer > 0) {
        this.treatReactTimer = Math.max(0, this.treatReactTimer - dt);
        this.treatReactElapsed += dt;
      } else {
        // Gentle organic idle movement between upright smile (0) & cute tilted ponytail sway (1)
        this.treatIdleTimer -= dt;
        if (this.treatIdleTimer <= 0) {
          this.treatIdlePose = this.treatIdlePose === 0 ? 1 : 0;
          this.treatIdleTimer =
            this.treatIdlePose === 1
              ? 1.8 + Math.random() * 1.4
              : 2.6 + Math.random() * 2.2;
        }

        // Natural randomized eye blinking (with occasional cute double-blink!)
        if (this.treatBlinkDuration > 0) {
          this.treatBlinkDuration -= dt;
          if (this.treatBlinkDuration <= 0) {
            this.treatBlinkDuration = 0;
            if (this.treatPendingDoubleBlink) {
              this.treatPendingDoubleBlink = false;
              this.treatBlinkTimer = 0.14;
            } else {
              this.treatBlinkTimer = 2.2 + Math.random() * 3.0;
            }
          }
        } else {
          this.treatBlinkTimer -= dt;
          if (this.treatBlinkTimer <= 0) {
            this.treatBlinkDuration = 0.12 + Math.random() * 0.04;
            this.treatPendingDoubleBlink = Math.random() < 0.22;
          }
        }
      }
    }

    _getDaysTogetherText() {
      const raw = this.content.relationshipStartDate || "2026-06-12";
      const parsed = new Date(`${raw}T00:00:00`);
      if (Number.isNaN(parsed.getTime())) {
        return { days: 1 };
      }
      const diffMs = Math.max(0, Date.now() - parsed.getTime());
      const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      return { days };
    }

    /** Draw Live "Days Together" Milestone Signpost near the starting meadow */
    drawMilestoneSign(ctx, cameraX, viewW, groundY, time) {
      const sx = Math.round(this.milestoneX - cameraX);
      if (sx < -160 || sx > viewW + 160) return;

      const info = this._getDaysTogetherText();
      const her = this.content.herName || "Iza";
      const his = this.content.hisName || "Sean";
      const titleLine = `♥ ${his} & ${her} ♥`;
      const daysLine = `${info.days} Days Together`;

      // Wooden post
      ctx.fillStyle = "#59372a";
      ctx.fillRect(sx - 5, groundY - 82, 10, 82);
      ctx.fillStyle = "#7a4e3c";
      ctx.fillRect(sx - 2, groundY - 82, 4, 82);

      // Auto-sized cozy wooden plaque
      ctx.save();
      ctx.font = '700 11px "Pixelify Sans", sans-serif';
      const w1 = ctx.measureText(titleLine).width;
      ctx.font = '700 12px "Pixelify Sans", sans-serif';
      const w2 = ctx.measureText(daysLine).width;
      const bw = Math.max(124, Math.ceil(Math.max(w1, w2)) + 24);
      const bh = 42;
      const bx = Math.round(sx - bw / 2);
      const by = groundY - 120;

      ctx.fillStyle = "#2b1c36";
      ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
      ctx.fillStyle = "#3f2752";
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = "#ffb3c6";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw, bh);

      ctx.textAlign = "center";
      ctx.fillStyle = "#ffb3c6";
      ctx.font = '700 11px "Pixelify Sans", sans-serif';
      ctx.fillText(titleLine, sx, by + 16);

      ctx.fillStyle = "#ffd166";
      ctx.font = '700 12px "Pixelify Sans", sans-serif';
      ctx.fillText(daysLine, sx, by + 33);
      ctx.restore();

      // Tiny bobbing heart perched on top of the milestone sign
      if (PW.drawPixelHeart) {
        const bob = Math.sin(time * 3) * 2.5;
        PW.drawPixelHeart(ctx, sx, groundY - 132 + bob, 2, "#ff7597", 0.95);
      }
    }

    /** Draw HD Pixel-Art Pet Treats Stall with animated vendor, blinking & feeding cheers (x=1810) */
    drawTreatStand(ctx, cameraX, viewW, groundY, time, isHighlighted) {
      const sx = Math.round(this.treatStandX - cameraX);
      if (sx < -220 || sx > viewW + 220) return;

      const drawW = this.treatStallDrawW;
      const drawH = this.treatStallDrawH;

      ctx.save();

      // Soft warm ground shadow under the stall
      ctx.fillStyle = "rgba(16, 10, 28, 0.34)";
      ctx.fillRect(Math.round(sx - drawW * 0.39), groundY - 3, Math.round(drawW * 0.78), 7);

      // Determine active frame:
      // Feeding reaction: 0..0.75s = Frame 2 (Serving treat!), 0.75..2.8s = Frame 3 (Joyful ^ ^ cheer!)
      // Idle: alternates organically between Frame 0 & Frame 1, with natural blink frames!
      let useBlink = false;
      let frameIdx = this.treatIdlePose;
      if (this.treatReactTimer > 0) {
        const rt = this.treatReactElapsed;
        if (rt < 0.75) {
          frameIdx = 2;
        } else if (rt < 1.95) {
          frameIdx = 3;
        } else {
          frameIdx = Math.floor((rt - 1.95) * 3.5) % 2 === 0 ? 3 : 2;
        }
      } else if (
        this.treatBlinkDuration > 0 &&
        this.treatStallBlinkImg &&
        this.treatStallBlinkImg.complete &&
        this.treatStallBlinkImg.naturalWidth > 0
      ) {
        useBlink = true;
      }

      const activeImg = useBlink ? this.treatStallBlinkImg : this.treatStallImg;
      if (activeImg && activeImg.complete && activeImg.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          activeImg,
          frameIdx * this.treatStallFrameW,
          0,
          this.treatStallFrameW,
          this.treatStallFrameH,
          Math.round(sx - drawW / 2),
          Math.round(groundY - drawH + 2),
          drawW,
          drawH
        );
      }

      if (isHighlighted) {
        const bob = Math.sin(time * 4.5) * 3;
        const label = "🐟🦴 Pet Treats (E)";
        const fontSize = viewW < 480 ? 11 : 12;
        ctx.font = `700 ${fontSize}px "Pixelify Sans", sans-serif`;
        const tw = ctx.measureText(label).width;
        const bw = Math.max(132, Math.ceil(tw) + 22);
        const bh = 26;
        const clampedCx = Math.round(Math.max(bw / 2 + 8, Math.min(viewW - bw / 2 - 8, sx)));
        const bx = Math.round(clampedCx - bw / 2);
        const minBy = viewW < 560 ? 108 : 54;
        const by = Math.round(Math.max(minBy, groundY - drawH - 22 + bob));
        ctx.fillStyle = "rgba(31, 20, 44, 0.94)";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);
        ctx.fillStyle = "#fff5f8";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, clampedCx, by + bh / 2 + 1);
      }
      ctx.restore();
    }

    /** Draw Retro Pixel Arcade Cabinet along the trail (x=2000) */
    drawArcadeCabinet(ctx, cameraX, viewW, groundY, time, showPrompt) {
      const sx = Math.round(this.arcadeX - cameraX);
      if (sx < -140 || sx > viewW + 140) return;

      // Ground shadow
      ctx.save();
      ctx.fillStyle = "rgba(16, 10, 28, 0.34)";
      ctx.fillRect(sx - 30, groundY - 2, 60, 6);
      ctx.restore();

      // Soft neon screen glow
      const pulse = 0.22 + Math.sin(time * 4.5) * 0.06;
      ctx.save();
      const grad = ctx.createRadialGradient(sx, groundY - 76, 6, sx, groundY - 76, 56);
      grad.addColorStop(0, `rgba(255, 117, 151, ${pulse.toFixed(3)})`);
      grad.addColorStop(1, "rgba(199, 125, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, groundY - 76, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Arcade cabinet body
      ctx.fillStyle = "#2b1940";
      ctx.fillRect(sx - 28, groundY - 114, 56, 114);
      ctx.fillStyle = "#5a3282";
      ctx.fillRect(sx - 24, groundY - 110, 48, 106);

      // Glowing marquee header
      ctx.fillStyle = "#ff4d7d";
      ctx.fillRect(sx - 24, groundY - 110, 48, 16);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(sx - 18, groundY - 104, 36, 4);

      // CRT Pixel Screen with animated mini falling tulip & heart!
      ctx.fillStyle = "#140d24";
      ctx.fillRect(sx - 20, groundY - 88, 40, 32);
      const dropY = Math.round(((time * 22) % 24));
      ctx.fillStyle = "#ff7597";
      ctx.fillRect(sx - 10, groundY - 84 + dropY, 4, 4);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(sx + 6, groundY - 84 + ((dropY + 12) % 24), 4, 4);
      ctx.fillStyle = "#9bf6ff";
      ctx.fillRect(sx - 6 + Math.round(Math.sin(time * 3) * 8), groundY - 62, 12, 4);

      // Control deck with joystick & cute colored buttons
      ctx.fillStyle = "#3a2159";
      ctx.fillRect(sx - 28, groundY - 52, 56, 12);
      ctx.fillStyle = "#ff4d7d";
      ctx.fillRect(sx - 14, groundY - 58, 4, 8);
      ctx.fillRect(sx - 16, groundY - 61, 8, 5);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(sx + 4, groundY - 50, 6, 4);
      ctx.fillStyle = "#9bf6ff";
      ctx.fillRect(sx + 13, groundY - 50, 6, 4);

      // Coin slot panel
      ctx.fillStyle = "#241436";
      ctx.fillRect(sx - 14, groundY - 32, 28, 22);
      ctx.fillStyle = "#ff8fab";
      ctx.fillRect(sx - 8, groundY - 26, 6, 8);
      ctx.fillRect(sx + 2, groundY - 26, 6, 8);

      if (showPrompt) {
        const bob = Math.sin(time * 4.5) * 3.5;
        const py = Math.round(groundY - 140 + bob);
        const label = "Press E / ♥  Play Tulip Catch 🕹️";
        ctx.save();
        const fontSize = viewW < 480 ? 11 : 13;
        ctx.font = `700 ${fontSize}px "Pixelify Sans", sans-serif`;
        ctx.textAlign = "center";
        const tw = ctx.measureText(label).width;
        const bw = Math.ceil(tw) + 22;
        const bh = 28;
        const clampedCx = Math.round(Math.max(bw / 2 + 8, Math.min(viewW - bw / 2 - 8, sx)));
        const bx = Math.round(clampedCx - bw / 2);
        const by = Math.round(py - bh / 2);

        ctx.fillStyle = "rgba(31, 20, 48, 0.94)";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = "#9bf6ff";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);

        const tipX = Math.max(bx + 12, Math.min(bx + bw - 12, sx));
        ctx.fillStyle = "#9bf6ff";
        ctx.fillRect(tipX - 4, by + bh, 8, 4);
        ctx.fillRect(tipX - 2, by + bh + 4, 4, 3);

        ctx.fillStyle = "#fff5f8";
        ctx.fillText(label, clampedCx, by + 19);
        ctx.restore();
      }
    }

    /** Draw Separate Pastel Mint-Teal Card-Parlor Arcade Machine for Couple Memory Match (x=2155) */
    drawMemoryArcadeCabinet(ctx, cameraX, viewW, groundY, time, showPrompt) {
      const sx = Math.round(this.memoryArcadeX - cameraX);
      if (sx < -140 || sx > viewW + 140) return;

      // Ground shadow
      ctx.save();
      ctx.fillStyle = "rgba(16, 10, 28, 0.34)";
      ctx.fillRect(sx - 33, groundY - 2, 66, 6);
      ctx.restore();

      // Soft warm teal & gold arcade glow
      const pulse = 0.22 + Math.sin(time * 4.0 + 1.4) * 0.06;
      ctx.save();
      const grad = ctx.createRadialGradient(sx, groundY - 78, 6, sx, groundY - 78, 58);
      grad.addColorStop(0, `rgba(114, 239, 221, ${pulse.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(255, 209, 102, ${(pulse * 0.5).toFixed(3)})`);
      grad.addColorStop(1, "rgba(114, 239, 221, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, groundY - 78, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Cute perched mini pixel playing-card topper crown!
      ctx.fillStyle = "#173c48";
      ctx.fillRect(sx - 12, groundY - 130, 24, 18);
      ctx.fillStyle = "#fff8ee";
      ctx.fillRect(sx - 10, groundY - 128, 20, 14);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(sx - 10, groundY - 128, 20, 2);
      // Tiny red pixel heart on the card topper
      if (PW.drawPixelHeart) {
        PW.drawPixelHeart(ctx, sx, groundY - 120, 1.15, "#ff4d7d", 0.95);
      }

      // Main rounded-style pastel mint-teal cabinet casing (wider & sleeker than purple cabinet)
      ctx.fillStyle = "#173c48";
      ctx.fillRect(sx - 31, groundY - 114, 62, 114);
      ctx.fillStyle = "#2b7a88";
      ctx.fillRect(sx - 27, groundY - 110, 54, 106);
      // Bright pastel mint vertical side trim rails
      ctx.fillStyle = "#64dfdf";
      ctx.fillRect(sx - 27, groundY - 110, 4, 106);
      ctx.fillRect(sx + 23, groundY - 110, 4, 106);

      // Warm cream & butter-gold marquee banner
      ctx.fillStyle = "#fff3d6";
      ctx.fillRect(sx - 23, groundY - 108, 46, 15);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(sx - 23, groundY - 108, 46, 2);
      ctx.fillRect(sx - 23, groundY - 95, 46, 2);
      // Little card-suit dots on marquee (pink heart, gold diamond, teal club, pink heart)
      const suitCols = ["#ff4d7d", "#ff9f1c", "#2b7a88", "#ff4d7d"];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = suitCols[i];
        ctx.fillRect(sx - 15 + i * 9, groundY - 103, 5, 5);
      }

      // CRT Screen with live animated 2x2 flipping pixel memory cards!
      ctx.fillStyle = "#1a112c";
      ctx.fillRect(sx - 21, groundY - 88, 42, 34);
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx - 21, groundY - 88, 42, 34);

      const flipPhase = Math.floor(time * 1.4) % 4;
      const cards = [
        { ox: -15, oy: -83, col: "#ff7597", flipped: flipPhase === 1 || flipPhase === 2 },
        { ox: 3,   oy: -83, col: "#ffd166", flipped: flipPhase === 2 || flipPhase === 3 },
        { ox: -15, oy: -68, col: "#ffd166", flipped: flipPhase === 3 },
        { ox: 3,   oy: -68, col: "#ff7597", flipped: flipPhase === 1 || flipPhase === 2 },
      ];
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        ctx.fillStyle = c.flipped ? "#fff8f0" : "#5a3282";
        ctx.fillRect(sx + c.ox, groundY + c.oy, 12, 11);
        ctx.fillStyle = c.flipped ? c.col : "#ffb3c6";
        ctx.fillRect(sx + c.ox + 3, groundY + c.oy + 3, 6, 5);
      }

      // Tactile 4-button card-flip deck (distinct from Catch cabinet's joystick!)
      ctx.fillStyle = "#1c4e5c";
      ctx.fillRect(sx - 31, groundY - 50, 62, 12);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(sx - 29, groundY - 50, 58, 2);
      const btnCols = ["#ff7597", "#ffd166", "#72efdd", "#cdb4db"];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = btnCols[i];
        ctx.fillRect(sx - 21 + i * 12, groundY - 46, 8, 5);
      }

      // Lower front card-ticket dispenser & glowing pink heart coin slot
      ctx.fillStyle = "#173c48";
      ctx.fillRect(sx - 18, groundY - 32, 36, 24);
      ctx.fillStyle = "#0e2630";
      ctx.fillRect(sx - 13, groundY - 27, 26, 6); // Card dispenser slot
      ctx.fillStyle = "#fff8ee";
      ctx.fillRect(sx - 8, groundY - 25, 16, 3);  // Peeking souvenir card
      if (PW.drawPixelHeart) {
        PW.drawPixelHeart(ctx, sx, groundY - 14, 1.1, "#ff8fab", 0.9);
      }

      if (showPrompt) {
        const bob = Math.sin(time * 4.5 + 0.8) * 3.5;
        const minBy = viewW < 560 ? 108 : 54;
        const py = Math.round(Math.max(minBy + 14, groundY - 150 + bob));
        const label = "Press E / ♥  Play Memory Match 🃏";
        ctx.save();
        const fontSize = viewW < 480 ? 11 : 13;
        ctx.font = `700 ${fontSize}px "Pixelify Sans", sans-serif`;
        ctx.textAlign = "center";
        const tw = ctx.measureText(label).width;
        const bw = Math.ceil(tw) + 22;
        const bh = 28;
        const clampedCx = Math.round(Math.max(bw / 2 + 8, Math.min(viewW - bw / 2 - 8, sx)));
        const bx = Math.round(clampedCx - bw / 2);
        const by = Math.round(py - bh / 2);

        ctx.fillStyle = "rgba(31, 20, 48, 0.94)";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);

        const tipX = Math.max(bx + 12, Math.min(bx + bw - 12, sx));
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(tipX - 4, by + bh, 8, 4);
        ctx.fillRect(tipX - 2, by + bh + 4, 4, 3);

        ctx.fillStyle = "#fff5f8";
        ctx.fillText(label, clampedCx, by + 19);
        ctx.restore();
      }
    }

    /** Draw uncollected glowing Pixel Tulips (only visible to Iza!) & active bouncy Tennis Ball */
    drawCollectiblesAndBall(ctx, cameraX, viewW, groundY, time, showTulips = true) {
      // Hidden glowing pixel tulips (only rendered when controlling Iza!)
      if (showTulips) {
        for (let i = 0; i < this.tulips.length; i++) {
          const t = this.tulips[i];
          if (t.collected) continue;
          const sx = Math.round(t.x - cameraX);
          if (sx < -40 || sx > viewW + 40) continue;
          const bob = Math.sin(time * 3.6 + t.phase) * 4.5;
          const cy = Math.round(groundY - t.yOff - 14 + bob);

          // Soft magical glow aura
          ctx.save();
          const glow = ctx.createRadialGradient(sx, cy, 2, sx, cy, 22);
          glow.addColorStop(0, "rgba(255, 214, 102, 0.45)");
          glow.addColorStop(1, "rgba(255, 117, 151, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(sx, cy, 22, 0, Math.PI * 2);
          ctx.fill();

          // Crisp pixel tulip icon
          ctx.fillStyle = "#52b788";
          ctx.fillRect(sx - 1, cy + 2, 3, 10);
          ctx.fillRect(sx - 5, cy + 5, 4, 3);
          ctx.fillRect(sx + 2, cy + 6, 4, 3);
          ctx.fillStyle = t.color;
          ctx.fillRect(sx - 6, cy - 7, 13, 10);
          ctx.fillRect(sx - 7, cy - 10, 4, 5);
          ctx.fillRect(sx - 2, cy - 11, 5, 6);
          ctx.fillRect(sx + 4, cy - 10, 4, 5);
          ctx.fillStyle = t.hi;
          ctx.fillRect(sx - 2, cy - 8, 3, 5);

          // Tiny twinkling sparkle beside tulip
          if (Math.sin(time * 6 + t.phase) > 0.25) {
            ctx.fillStyle = "#fff8d6";
            ctx.fillRect(sx + 8, cy - 12, 4, 2);
            ctx.fillRect(sx + 9, cy - 13, 2, 4);
          }
          ctx.restore();
        }
      }

      // Active round pixel-art tennis ball (hide separate floating ball when dog uses her biting-ball sprite!)
      if (this.ball) {
        const carriedWithSprite =
          this.ball.state === "carried" &&
          this.ball.carrierDog &&
          this.ball.carrierDog.hasCarryBallSprite &&
          this.ball.carrierDog.hasCarryBallSprite();
        if (!carriedWithSprite) {
          const bx = Math.round(this.ball.x - cameraX);
          const by = Math.round(this.ball.y);
          if (bx >= -20 && bx <= viewW + 20) {
            // Elliptical ground shadow scaled by height above ground
            if (this.ball.state === "flying") {
              const lift = Math.max(0, groundY - 7 - by);
              const shScale = Math.max(0.45, 1 - lift / 220);
              ctx.save();
              ctx.fillStyle = "rgba(16, 10, 28, 0.34)";
              ctx.beginPath();
              ctx.ellipse(bx, groundY - 1, 7 * shScale, 2.5 * shScale, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }

            this._drawPixelTennisBall(ctx, bx, by, this.ball.angle || 0);
          }
        }
      }

      // Active tossed pet treats (detailed pixel mackerel fish & rounded dog bones!)
      for (let i = 0; i < this.treats.length; i++) {
        const tr = this.treats[i];
        const tx = Math.round(tr.x - cameraX);
        const ty = Math.round(tr.y);
        if (tx < -28 || tx > viewW + 28) continue;

        // Soft elliptical ground shadow scaled by height above ground
        const lift = Math.max(0, groundY - 6 - ty);
        const shScale = Math.max(0.45, 1 - lift / 220);
        ctx.save();
        ctx.fillStyle = "rgba(16, 10, 28, 0.30)";
        ctx.beginPath();
        ctx.ellipse(tx, groundY - 1, 8.5 * shScale, 2.5 * shScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (tr.kind === "fish") {
          this._drawPixelFish(ctx, tx, ty, tr.angle || 0, tr.facing || 1);
        } else {
          this._drawPixelBone(ctx, tx, ty, tr.angle || 0, tr.facing || 1);
        }
      }
    }

    _drawPixelFish(ctx, cx, cy, angle, facing) {
      // Exact horizontal 1:1 sprite extracted from Sean & Iza's fish-throw hands (42x24 -> 25x14 world px)
      const img = this.treatFishImg;
      if (img && img.complete && img.naturalWidth > 0) {
        const scale = 158 / 264; // Exact same pixel density & size as Sean & Iza's sprite strips!
        const dw = Math.round(img.naturalWidth * scale);
        const dh = Math.round(img.naturalHeight * scale);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(cx, cy);
        if (angle) ctx.rotate(angle);
        if (facing < 0) ctx.scale(-1, 1);
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
        return;
      }
      // Fallback pixel mackerel while image loads
      const rows = [
        ".......ooo......",
        ".....ooddmo.....",
        ".oo.odddmmmoo...",
        "omooddmwllmmmo..",
        ".omoodmlldmweoo.",
        ".omoodllbbmbdoo.",
        "omoo.ombbbbmmo..",
        ".oo..oombbboo...",
        ".......oooo.....",
      ];
      const pal = {
        o: "#14263d",
        d: "#247ea6",
        m: "#4fb3d4",
        l: "#8be0ee",
        b: "#eaf7fb",
        w: "#ffffff",
        e: "#0c1424",
      };
      const px = 1.45;
      const w = rows[0].length * px;
      const h = rows.length * px;

      ctx.save();
      ctx.translate(cx, cy);
      if (angle) ctx.rotate(angle);
      if (facing < 0) ctx.scale(-1, 1);
      const ox = -w / 2;
      const oy = -h / 2;
      for (let r = 0; r < rows.length; r++) {
        const line = rows[r];
        for (let c = 0; c < line.length; c++) {
          const ch = line[c];
          if (ch === ".") continue;
          ctx.fillStyle = pal[ch];
          ctx.fillRect(ox + c * px, oy + r * px, px + 0.15, px + 0.15);
        }
      }
      ctx.restore();
    }

    _drawPixelBone(ctx, cx, cy, angle, facing) {
      // Exact horizontal 1:1 sprite extracted from Sean & Iza's bone-throw hands (34x19 -> 20x11 world px)
      const img = this.treatBoneImg;
      if (img && img.complete && img.naturalWidth > 0) {
        const scale = 158 / 264;
        const dw = Math.round(img.naturalWidth * scale);
        const dh = Math.round(img.naturalHeight * scale);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(cx, cy);
        if (angle) ctx.rotate(angle);
        if (facing < 0) ctx.scale(-1, 1);
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
        return;
      }
      // Fallback pixel bone while image loads
      const rows = [
        ".oo........oo.",
        "ohho......ohho",
        "ohcoo....oocbo",
        ".oohccccccbbo.",
        ".oobbbbbbbbso.",
        "ocboo....oobso",
        "obso......obso",
        ".oo........oo.",
      ];
      const pal = {
        o: "#3a2318",
        h: "#ffffff",
        c: "#fff7e4",
        b: "#f3e2be",
        s: "#d9bd8c",
      };
      const px = 1.4;
      const w = rows[0].length * px;
      const h = rows.length * px;

      ctx.save();
      ctx.translate(cx, cy);
      if (angle) ctx.rotate(angle);
      const ox = -w / 2;
      const oy = -h / 2;
      for (let r = 0; r < rows.length; r++) {
        const line = rows[r];
        for (let c = 0; c < line.length; c++) {
          const ch = line[c];
          if (ch === ".") continue;
          ctx.fillStyle = pal[ch];
          ctx.fillRect(ox + c * px, oy + r * px, px + 0.15, px + 0.15);
        }
      }
      ctx.restore();
    }

    _drawPixelTennisBall(ctx, cx, cy, angle) {
      // Crisp 12x12 stepped circular pixel-art tennis ball (no harsh square corners!)
      // Palette: o=dark outline, y=lime-yellow, h=bright highlight, s=shade, w=white seam
      const spinFrame = ((Math.floor(angle * 1.4) % 4) + 4) % 4;
      const rows = [
        "....oooo....",
        "..oohhyyoo..",
        ".ohhyyyyyyo.",
        ".ohyyyyyyso.",
        "ooyyyyyyyyso",
        "ooyyyyyyyyso",
        "ooyyyyyyyyso",
        "ooyyyyyyssso",
        ".oyyyyyysso.",
        ".oyysssssso.",
        "..oossssoo..",
        "....oooo....",
      ];
      // Rotating curved white tennis seam coordinates across 4 spin orientations
      const seams = [
        [[3, 2], [4, 3], [5, 4], [5, 5], [5, 6], [4, 7], [3, 8], [8, 3], [7, 4], [7, 5], [7, 6], [8, 7]],
        [[2, 4], [3, 4], [4, 5], [5, 5], [6, 5], [7, 4], [8, 4], [4, 8], [5, 8], [6, 8], [7, 8]],
        [[4, 2], [5, 3], [6, 4], [6, 5], [6, 6], [5, 7], [4, 8], [9, 4], [8, 5], [8, 6], [9, 7]],
        [[3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [3, 7], [4, 6], [5, 6], [6, 6], [7, 7], [8, 7]],
      ][spinFrame];

      const pal = {
        o: "#241630",
        y: "#d9ff4d",
        h: "#f4ffa8",
        s: "#9cd624",
      };

      const ox = Math.round(cx - 6);
      const oy = Math.round(cy - 6);
      ctx.save();
      for (let r = 0; r < rows.length; r++) {
        const line = rows[r];
        for (let c = 0; c < line.length; c++) {
          const ch = line[c];
          if (ch !== ".") {
            ctx.fillStyle = pal[ch];
            ctx.fillRect(ox + c, oy + r, 1, 1);
          }
        }
      }
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < seams.length; i++) {
        const [sc, sr] = seams[i];
        ctx.fillRect(ox + sc, oy + sr, 1, 1);
      }
      ctx.restore();
    }
  }

  PW.WorldActivities = WorldActivities;
})(window.PixelWorld);
