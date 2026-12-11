/**
 * ============================================================================
 *  ACTIVITIES.JS — Hidden Pixel Tulips, Dog Fetch Ball, Arcade Cabinet &
 *                  Live "Days Together" Milestone Signpost
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  // 7 Hidden Pixel Tulips along the trail (some floating high for jumps / piggyback!)
  const TULIP_SPOTS = [
    { x: 455, yOff: 22, color: "#ff7597", hi: "#ffd6e5" },
    { x: 1065, yOff: 142, color: "#c77dff", hi: "#f3d5ff" },
    { x: 1860, yOff: 24, color: "#ff4d7d", hi: "#ffb3c6" },
    { x: 2170, yOff: 152, color: "#ffd166", hi: "#fff8d6" },
    { x: 2945, yOff: 22, color: "#ff8fab", hi: "#ffe5ec" },
    { x: 3490, yOff: 146, color: "#c77dff", hi: "#f3d5ff" },
    { x: 4135, yOff: 24, color: "#ff4d7d", hi: "#ffd6e5" },
  ];

  class WorldActivities {
    constructor(content, audio, particles) {
      this.content = content || {};
      this.audio = audio;
      this.particles = particles;

      this.arcadeX = CONFIG.ARCADE_X || 2000;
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
    }

    getTulipProgress() {
      const found = this.tulips.filter((t) => t.collected).length;
      return { found, total: this.tulips.length };
    }

    isNearArcade(playerX) {
      return Math.abs(playerX - this.arcadeX) <= 98;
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

    isNearTreatStand(playerX) {
      return Math.abs(playerX - this.treatStandX) <= 104;
    }

    hitTestTreatStand(screenX, screenY, cameraX, groundY) {
      const sx = this.treatStandX - cameraX;
      return (
        screenX >= sx - 46 &&
        screenX <= sx + 46 &&
        screenY >= groundY - 118 &&
        screenY <= groundY + 4
      );
    }

    /** Toss a yummy pixel fish (Cloud) or bone treat (Chope / Panda)! */
    tossTreat(targetId, throwerChar, cat, dogs = []) {
      if (!throwerChar) return null;
      const order = ["cloud", "chope", "panda"];
      let chosen = targetId;
      if (!chosen || chosen === "auto") {
        chosen = order[this._nextTreatPetIdx % order.length];
        this._nextTreatPetIdx += 1;
      }

      const isFish = chosen === "cloud";
      const dir = throwerChar.facing || 1;
      const treat = {
        kind: isFish ? "fish" : "bone",
        targetId: chosen,
        x: throwerChar.x + dir * 20,
        y: throwerChar.y - 78,
        vx: dir * (145 + Math.random() * 55),
        vy: -245,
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
      // 1. Check Hidden Pixel Tulip pickups against active character (and partner when carrying or holding hands!)
      const active = couple.getActiveCharacter();
      const checkChars = couple.isCarrying() || couple.followMode ? [couple.boy, couple.girl] : [active];

      for (let i = 0; i < this.tulips.length; i++) {
        const t = this.tulips[i];
        if (t.collected) continue;
        const ty = groundY - t.yOff - 14;

        for (let c = 0; c < checkChars.length; c++) {
          const ch = checkChars[c];
          const charCx = ch.x;
          const charCy = ch.y - ch.hitboxH * 0.5;
          const dx = Math.abs(charCx - t.x);
          const dy = Math.abs(charCy - ty);
          if (dx <= 38 && dy <= ch.hitboxH * 0.55 + 20) {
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
              callbacks.onAllTulipsFound?.(ch.x, groundY);
            }
            break;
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

    /** Draw Cozy Wooden Pet Treat Stand for Cloud, Chope & Panda (x=1810) */
    drawTreatStand(ctx, cameraX, viewW, groundY, time, isHighlighted) {
      const sx = Math.round(this.treatStandX - cameraX);
      if (sx < -120 || sx > viewW + 120) return;

      ctx.save();
      // Warm cozy halo
      const glow = ctx.createRadialGradient(sx, groundY - 62, 6, sx, groundY - 62, 74);
      glow.addColorStop(0, "rgba(255, 224, 150, 0.25)");
      glow.addColorStop(1, "rgba(255, 224, 150, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, groundY - 62, 74, 0, Math.PI * 2);
      ctx.fill();

      // Wooden posts holding pastel awning
      ctx.fillStyle = "#5c392a";
      ctx.fillRect(sx - 34, groundY - 102, 6, 102);
      ctx.fillRect(sx + 28, groundY - 102, 6, 102);
      ctx.fillStyle = "#855640";
      ctx.fillRect(sx - 32, groundY - 102, 2, 102);
      ctx.fillRect(sx + 30, groundY - 102, 2, 102);

      // Striped pastel awning (mint & cream-pink)
      const awningCols = ["#72efdd", "#fff0f5", "#ff9ebb", "#fff0f5", "#72efdd", "#fff0f5", "#ff9ebb"];
      for (let i = 0; i < awningCols.length; i++) {
        ctx.fillStyle = awningCols[i];
        ctx.fillRect(sx - 42 + i * 12, groundY - 114, 12, 16);
      }
      ctx.strokeStyle = "#2b1c36";
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - 42, groundY - 114, 84, 16);

      // Wooden counter body
      ctx.fillStyle = "#5c392a";
      ctx.fillRect(sx - 38, groundY - 48, 76, 48);
      ctx.fillStyle = "#8b5a42";
      ctx.fillRect(sx - 35, groundY - 45, 70, 42);
      ctx.fillStyle = "#a97255";
      ctx.fillRect(sx - 40, groundY - 52, 80, 7);

      // Cute sign plaque on counter front
      ctx.fillStyle = "#2d1b3d";
      ctx.fillRect(sx - 28, groundY - 36, 56, 22);
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx - 28, groundY - 36, 56, 22);
      ctx.fillStyle = "#ffe5ec";
      ctx.font = '700 8px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillText("TREATS", sx, groundY - 22);

      // Two cute treat jars sitting on the counter (left: Fish jar, right: Bone jar)
      // Fish jar
      ctx.fillStyle = "rgba(180, 240, 255, 0.72)";
      ctx.fillRect(sx - 24, groundY - 68, 16, 16);
      ctx.fillStyle = "#c98a5b";
      ctx.fillRect(sx - 22, groundY - 72, 12, 4);
      ctx.fillStyle = "#48bfe3";
      ctx.fillRect(sx - 21, groundY - 62, 10, 5);
      // Bone jar
      ctx.fillStyle = "rgba(255, 244, 214, 0.78)";
      ctx.fillRect(sx + 8, groundY - 68, 16, 16);
      ctx.fillStyle = "#c98a5b";
      ctx.fillRect(sx + 10, groundY - 72, 12, 4);
      ctx.fillStyle = "#fff8e8";
      ctx.fillRect(sx + 11, groundY - 61, 10, 4);

      if (isHighlighted) {
        const bob = Math.sin(time * 4.5) * 3;
        const label = "🐟🦴 Pet Treats (E)";
        ctx.font = '700 12px "Pixelify Sans", sans-serif';
        const tw = ctx.measureText(label).width;
        const bw = Math.max(132, tw + 22);
        const bh = 26;
        const bx = Math.round(sx - bw / 2);
        const by = Math.round(groundY - 148 + bob);
        ctx.fillStyle = "rgba(31, 20, 44, 0.94)";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = "#72efdd";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);
        ctx.fillStyle = "#e0fbfc";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, sx, by + bh / 2 + 1);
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

    /** Draw uncollected glowing Pixel Tulips & active bouncy Tennis Ball */
    drawCollectiblesAndBall(ctx, cameraX, viewW, groundY, time) {
      // Hidden glowing pixel tulips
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

      // Active tossed pet treats (crisp pixel fish & bones!)
      for (let i = 0; i < this.treats.length; i++) {
        const tr = this.treats[i];
        const tx = Math.round(tr.x - cameraX);
        const ty = Math.round(tr.y);
        if (tx < -20 || tx > viewW + 20) continue;

        ctx.save();
        if (tr.kind === "fish") {
          // Cute pixel fish treat
          ctx.fillStyle = "#1d2d44";
          ctx.fillRect(tx - 6, ty - 4, 12, 8);
          ctx.fillStyle = "#64dfdf";
          ctx.fillRect(tx - 4, ty - 3, 8, 6);
          ctx.fillStyle = "#48bfe3";
          ctx.fillRect(tx - 7, ty - 3, 3, 6);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(tx + 2, ty - 2, 2, 2);
        } else {
          // Cute pixel bone treat
          ctx.fillStyle = "#3a2520";
          ctx.fillRect(tx - 7, ty - 4, 14, 8);
          ctx.fillStyle = "#fff8e8";
          ctx.fillRect(tx - 5, ty - 2, 10, 4);
          ctx.fillRect(tx - 6, ty - 3, 3, 6);
          ctx.fillRect(tx + 3, ty - 3, 3, 6);
        }
        ctx.restore();
      }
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
