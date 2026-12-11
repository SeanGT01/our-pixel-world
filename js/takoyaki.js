/**
 * ============================================================================
 *  TAKOYAKI.JS — Interactive Cozy Japanese Takoyaki Stall + Chubby Chef
 * ============================================================================
 *  States:
 *    - "idle"    : Chef welcomes Sean & Iza; interact to Order Takoyaki.
 *    - "cooking" : Chef actively flips sizzling takoyaki (~4.6s) with steam,
 *                  progress bar, and "Takoyaki cooking, please wait..." badge.
 *    - "ready"   : Chef beams proudly holding a fresh steaming boat tray;
 *                  Sean or Iza can interact to eat takoyaki with sprite animation!
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  class TakoyakiStall {
    constructor(worldX = CONFIG.TAKOYAKI_X, audio, particles, content) {
      this.worldX = worldX;
      this.audio = audio;
      this.particles = particles;
      this.content = content || {};

      // Visual dimensions in world pixels (matches 256x256 HD frames cleanly to human scale)
      this.frameW = 256;
      this.frameH = 256;
      this.drawW = 216;
      this.drawH = 216;

      this.img = new Image();
      this.img.decoding = "async";
      this.img.src = "assets/sprites/takoyaki_stall.png?v=1";
      if (typeof this.img.decode === "function") this.img.decode().catch(() => {});
      this.blinkImg = new Image();
      this.blinkImg.decoding = "async";
      this.blinkImg.src = "assets/sprites/takoyaki_stall_blink.png?v=1";
      if (typeof this.blinkImg.decode === "function") this.blinkImg.decode().catch(() => {});

      this.state = "idle"; // "idle" | "cooking" | "ready"
      this.cookTimer = 0;
      this.cookDuration = CONFIG.TAKOYAKI_COOK_DURATION || 4.6;
      this.animTime = 0;
      this.steamTimer = 0;
      this.sizzleTimer = 0;
      this.orderedBy = null;

      // Natural randomized idle blinking matching Sean & Iza
      this.blinkTimer = 2.2 + Math.random() * 2.6;
      this.blinkDuration = 0;
      this.pendingDoubleBlink = false;
    }

    isNear(x) {
      return Math.abs(x - this.worldX) <= CONFIG.TAKOYAKI_INTERACT_RANGE;
    }

    hitTest(screenX, screenY, cameraX, groundY) {
      const sx = this.worldX - cameraX;
      const halfW = this.drawW * 0.46;
      return (
        screenX >= sx - halfW &&
        screenX <= sx + halfW &&
        screenY >= groundY - this.drawH &&
        screenY <= groundY + 4
      );
    }

    getCookProgress() {
      if (this.state !== "cooking") return this.state === "ready" ? 1 : 0;
      return Math.max(0, Math.min(1, 1 - this.cookTimer / this.cookDuration));
    }

    /**
     * Handle interaction from Sean or Iza.
     * Returns an action string: "ordered" | "cooking" | "eat" | null
     */
    interact(char, groundY) {
      if (!char) return null;

      if (this.state === "idle") {
        this.state = "cooking";
        this.cookTimer = this.cookDuration;
        this.animTime = 0;
        this.steamTimer = 0.08;
        this.sizzleTimer = 1.6;
        this.orderedBy = char.name || (char.id === "girl" ? "Iza" : "Sean");

        this.audio?.playOpen?.();
        this.audio?.playSizzle?.();
        this.particles?.spawnSparkles?.(this.worldX - 24, groundY - 82, 8, "#ffd166");
        this.particles?.spawnFloatingText?.(
          this.worldX,
          groundY - this.drawH - 12,
          "Takoyaki cooking, please wait! 🔥",
          "#ffd166"
        );
        return "ordered";
      }

      if (this.state === "cooking") {
        this.audio?.playOpen?.();
        this.particles?.spawnFloatingText?.(
          this.worldX,
          groundY - this.drawH - 12,
          "Almost ready, please wait! 🐙",
          "#ffe5b4"
        );
        return "cooking";
      }

      if (this.state === "ready") {
        this.state = "idle";
        this.cookTimer = 0;
        this.particles?.spawnSparkles?.(this.worldX, groundY - 88, 12, "#ffd166");
        this.particles?.spawnHearts?.(this.worldX, groundY - 125, 5, false);
        return "eat";
      }

      return null;
    }

    update(dt, groundY) {
      this.animTime += dt;

      // Natural randomized blinking while chef is idle
      if (this.state === "idle") {
        if (this.blinkDuration > 0) {
          this.blinkDuration = Math.max(0, this.blinkDuration - dt);
          if (this.blinkDuration === 0) {
            if (this.pendingDoubleBlink) {
              this.pendingDoubleBlink = false;
              this.blinkTimer = 0.16;
            } else {
              this.blinkTimer = 2.6 + Math.random() * 3.2;
            }
          }
        } else {
          this.blinkTimer -= dt;
          if (this.blinkTimer <= 0) {
            this.blinkDuration = 0.13 + Math.random() * 0.04;
            this.pendingDoubleBlink = Math.random() < 0.18;
          }
        }
      } else {
        this.blinkDuration = 0;
        this.pendingDoubleBlink = false;
        if (this.blinkTimer < 0.9) {
          this.blinkTimer = 0.9 + Math.random() * 1.8;
        }
      }

      if (this.state === "cooking") {
        this.cookTimer -= dt;
        this.steamTimer -= dt;
        this.sizzleTimer -= dt;

        if (this.steamTimer <= 0) {
          this.steamTimer = 0.24;
          // Rising cozy white cooking steam above the left takoyaki griddle
          this.particles?.spawnDust?.(
            this.worldX - 28 + (Math.random() - 0.5) * 28,
            groundY - 84,
            1
          );
          if (Math.random() < 0.45) {
            this.particles?.spawnSparkles?.(
              this.worldX - 28 + (Math.random() - 0.5) * 26,
              groundY - 86,
              2,
              "#ffd166"
            );
          }
        }

        if (this.sizzleTimer <= 0 && this.cookTimer > 0.8) {
          this.sizzleTimer = 1.9;
          this.audio?.playSizzle?.();
        }

        if (this.cookTimer <= 0) {
          this.cookTimer = 0;
          this.state = "ready";
          this.audio?.playBell?.();
          this.particles?.spawnSparkles?.(this.worldX, groundY - 94, 16, "#ffd166");
          this.particles?.spawnHearts?.(this.worldX, groundY - 140, 6, false);
          this.particles?.spawnFloatingText?.(
            this.worldX,
            groundY - this.drawH - 14,
            "Done cooking! Fresh takoyaki! 🐙✨",
            "#fff3b0"
          );
        }
      } else if (this.state === "ready") {
        this.steamTimer -= dt;
        if (this.steamTimer <= 0) {
          this.steamTimer = 0.48;
          // Gentle steam rising from the steaming boat tray held on center counter
          this.particles?.spawnDust?.(
            this.worldX + (Math.random() - 0.5) * 16,
            groundY - 86,
            1
          );
        }
      }
    }

    draw(ctx, cameraX, viewW, groundY, time, showPrompt, hideOverlays = false) {
      const sx = Math.round(this.worldX - cameraX);
      if (sx < -240 || sx > viewW + 240) return;

      // Soft warm ground shadow under the stall
      ctx.save();
      ctx.fillStyle = "rgba(16, 10, 28, 0.36)";
      ctx.fillRect(Math.round(sx - this.drawW * 0.36), groundY - 3, Math.round(this.drawW * 0.72), 7);
      ctx.restore();

      // Warm cozy ambient glow around the hanging red lantern on the upper right
      const lanternX = sx + Math.round(this.drawW * 0.33);
      const lanternY = groundY - Math.round(this.drawH * 0.67);
      const lanternPulse = 0.22 + Math.sin(time * 3.4) * 0.05;
      ctx.save();
      const grad = ctx.createRadialGradient(lanternX, lanternY, 4, lanternX, lanternY, 54);
      grad.addColorStop(0, `rgba(255, 196, 108, ${lanternPulse.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(255, 118, 82, ${(lanternPulse * 0.45).toFixed(3)})`);
      grad.addColorStop(1, "rgba(255, 118, 82, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lanternX, lanternY, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Choose frame based on state: 0=Idle (or blink frame), 1/2=Cooking alternating, 3=Ready/Serving
      let frameIdx = 0;
      if (this.state === "cooking") {
        frameIdx = Math.floor(this.animTime * 4.2) % 2 === 0 ? 1 : 2;
      } else if (this.state === "ready") {
        frameIdx = 3;
      }

      const useBlink =
        this.state === "idle" &&
        this.blinkDuration > 0 &&
        this.blinkImg &&
        this.blinkImg.complete &&
        this.blinkImg.naturalWidth > 0;

      if (useBlink) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          this.blinkImg,
          0,
          0,
          this.frameW,
          this.frameH,
          Math.round(sx - this.drawW / 2),
          Math.round(groundY - this.drawH),
          this.drawW,
          this.drawH
        );
        ctx.restore();
      } else if (this.img && this.img.complete && this.img.naturalWidth > 0) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          this.img,
          frameIdx * this.frameW,
          0,
          this.frameW,
          this.frameH,
          Math.round(sx - this.drawW / 2),
          Math.round(groundY - this.drawH),
          this.drawW,
          this.drawH
        );
        ctx.restore();
      }

      // Live status badge or prompt bubble above the roof (hidden during Polaroid snapshots!)
      if (hideOverlays) return;
      const bubbleY = groundY - this.drawH - 22;
      if (this.state === "cooking") {
        this._drawCookingBadge(ctx, sx, bubbleY, viewW);
      } else if (this.state === "ready") {
        const label = showPrompt
          ? "Press E / ♥  Eat Takoyaki 🐙"
          : "✨ Done cooking! Takoyaki Ready! 🐙";
        this._drawPromptBubble(ctx, sx, bubbleY, label, "#ffd166", time, viewW);
      } else if (showPrompt) {
        this._drawPromptBubble(ctx, sx, bubbleY, "Press E / ♥  Order Takoyaki 🐙", "#ffb3c6", time, viewW);
      }
    }

    _drawCookingBadge(ctx, sx, y, viewW) {
      const progress = this.getCookProgress();
      const dots = ".".repeat((Math.floor(this.animTime * 3) % 3) + 1);
      const label = `🐙 Cooking takoyaki, please wait${dots}`;

      ctx.save();
      const fontSize = viewW < 480 ? 10 : 12;
      ctx.font = `700 ${fontSize}px "Pixelify Sans", sans-serif`;
      ctx.textAlign = "center";
      const tw = ctx.measureText("🐙 Cooking takoyaki, please wait...").width;
      const bw = Math.max(170, Math.ceil(tw) + 22);
      const bh = 38;
      const clampedCx = Math.round(Math.max(bw / 2 + 8, Math.min(viewW - bw / 2 - 8, sx)));
      const bx = Math.round(clampedCx - bw / 2);
      const by = Math.round(y - bh / 2);

      ctx.fillStyle = "rgba(31, 20, 48, 0.94)";
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = "#ff9f1c";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw, bh);

      ctx.fillStyle = "#fff3d6";
      ctx.fillText(label, clampedCx, by + 16);

      // Cozy pixel progress bar
      const barW = bw - 20;
      const barH = 7;
      const barX = bx + 10;
      const barY = by + 24;
      ctx.fillStyle = "#412a52";
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * progress), barH - 2);
      ctx.restore();
    }

    _drawPromptBubble(ctx, sx, y, label, borderColor, time, viewW) {
      const bob = Math.sin(time * 4.5) * 3.5;
      const py = Math.round(y + bob);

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
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw, bh);

      const tipX = Math.max(bx + 12, Math.min(bx + bw - 12, sx));
      ctx.fillStyle = borderColor;
      ctx.fillRect(tipX - 4, by + bh, 8, 4);
      ctx.fillRect(tipX - 2, by + bh + 4, 4, 3);

      ctx.fillStyle = "#fff5f8";
      ctx.fillText(label, clampedCx, by + 19);
      ctx.restore();
    }
  }

  PW.TakoyakiStall = TakoyakiStall;
})(window.PixelWorld);
