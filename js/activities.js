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
      // 1. Check Hidden Pixel Tulip pickups against active character (and carried girl!)
      const active = couple.getActiveCharacter();
      const checkChars = couple.isCarrying() ? [couple.boy, couple.girl] : [active];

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
    }

    _getDaysTogetherText() {
      const raw = this.content.relationshipStartDate || "2026-06-12";
      const parsed = new Date(`${raw}T00:00:00`);
      if (Number.isNaN(parsed.getTime())) {
        return { days: 1, sinceLabel: "Forever Counting ♥" };
      }
      const diffMs = Math.max(0, Date.now() - parsed.getTime());
      const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const monthNames = [
        "Jan", "Feb", "Mar", "Apr", "May", "June",
        "July", "Aug", "Sep", "Oct", "Nov", "Dec",
      ];
      const sinceLabel = `Since ${monthNames[parsed.getMonth()]} ${parsed.getDate()}`;
      return {
        days,
        sinceLabel,
      };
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
      const sinceLine = info.sinceLabel;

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
      ctx.font = '600 10px "Pixelify Sans", sans-serif';
      const w3 = ctx.measureText(sinceLine).width;
      const bw = Math.max(128, Math.ceil(Math.max(w1, w2, w3)) + 24);
      const bh = 54;
      const bx = Math.round(sx - bw / 2);
      const by = groundY - 132;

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
      ctx.fillText(titleLine, sx, by + 15);

      ctx.fillStyle = "#ffd166";
      ctx.font = '700 12px "Pixelify Sans", sans-serif';
      ctx.fillText(daysLine, sx, by + 32);

      ctx.fillStyle = "#e8dcf5";
      ctx.font = '600 10px "Pixelify Sans", sans-serif';
      ctx.fillText(sinceLine, sx, by + 46);
      ctx.restore();

      // Tiny bobbing heart perched on top of the milestone sign
      if (PW.drawPixelHeart) {
        const bob = Math.sin(time * 3) * 2.5;
        PW.drawPixelHeart(ctx, sx, groundY - 144 + bob, 2, "#ff7597", 0.95);
      }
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

      // Active round pixel-art tennis ball (with stepped circular outline, shading & spinning white seam)
      if (this.ball) {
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
