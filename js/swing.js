/**
 * ============================================================================
 *  SWING.JS — Interactive Fairy-Light Couple Swing (Pendulum Physics + Lights)
 * ============================================================================
 *  A cozy wooden pergola swing draped in twinkling pixel fairy lights & ivy.
 *  Sean, Iza, or BOTH together can hop on, sway gently in sync with pendulum
 *  physics, pump higher with sparkles & hearts, and share sweet bubbles!
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  class FairySwing {
    constructor(worldX = CONFIG.SWING_X || 3520) {
      this.worldX = worldX;
      this.frameWidth = 176;
      this.frameHeight = 204;
      this.ropeAnchorYOffset = 188; // Height of top beam above groundY
      this.ropeLength = 136;        // Rope drop down to seat plank

      // Smooth damped pendulum state
      this.angle = 0;               // Radians (positive = swings right, negative = left)
      this.angVel = 0;
      this.targetAmp = 0.04;        // Subtle breeze sway even when empty
      this.breezePhase = 0;
    }

    isNear(playerX) {
      return Math.abs(playerX - this.worldX) <= (CONFIG.SWING_INTERACT_RANGE || 104);
    }

    hitTest(screenX, screenY, cameraX, groundY) {
      const sx = this.worldX - cameraX;
      return (
        screenX >= sx - 86 &&
        screenX <= sx + 86 &&
        screenY >= groundY - 196 &&
        screenY <= groundY + 4
      );
    }

    /** Give the swing a playful gentle push higher! */
    push(dir = 0, strength = 1.05) {
      const sign = dir !== 0 ? Math.sign(dir) : this.angVel >= 0 ? 1 : -1;
      this.angVel += sign * strength;
      this.angVel = Math.max(-2.1, Math.min(2.1, this.angVel));
    }

    /** Compute exact current world (x, y) & tilt of the wooden swing seat center */
    getSeatTransform(groundY) {
      const pivotY = groundY - this.ropeAnchorYOffset;
      const seatX = this.worldX + Math.sin(this.angle) * this.ropeLength;
      const seatY = pivotY + Math.cos(this.angle) * this.ropeLength;
      return {
        pivotX: this.worldX,
        pivotY,
        seatX,
        seatY,
        angle: this.angle,
      };
    }

    /** Exact seat coordinates for Boy (left side) or Girl (right side) when swinging */
    getSeatPointFor(charId, groundY, bothSwinging = false) {
      const tf = this.getSeatTransform(groundY);
      const offset = bothSwinging ? (charId === "boy" ? -20 : 20) : 0;
      return {
        x: tf.seatX + offset * Math.cos(tf.angle),
        y: tf.seatY + offset * Math.sin(tf.angle) + 34, // Feet Y matching seated sprite baseline
        angle: tf.angle,
      };
    }

    update(dt, hasRiders = false) {
      this.breezePhase += dt * 1.45;
      if (hasRiders) {
        // Real gentle pendulum physics with natural damping & minimum cozy sway
        const gravityRestoring = -11.5 * Math.sin(this.angle);
        this.angVel += gravityRestoring * dt;
        this.angVel *= Math.pow(0.84, dt);
        this.angle += this.angVel * dt;
        this.angle = Math.max(-0.52, Math.min(0.52, this.angle));

        // Maintain a soft romantic sway even if player isn't actively pumping
        if (Math.abs(this.angle) < 0.07 && Math.abs(this.angVel) < 0.16) {
          this.angVel += Math.cos(this.breezePhase) * 0.45 * dt;
        }
      } else {
        // Empty breeze settle
        const target = Math.sin(this.breezePhase * 0.8) * 0.032;
        this.angVel += ((target - this.angle) * 7.5 - this.angVel * 2.6) * dt;
        this.angle += this.angVel * dt;
      }
    }

    /** Draw pergola posts, crossbeam, vines, glowing fairy lights & swing ropes/seat */
    draw(ctx, cameraX, viewW, groundY, time, isHighlighted) {
      const sx = Math.round(this.worldX - cameraX);
      if (sx < -160 || sx > viewW + 160) return;

      const halfW = 76;
      const topY = groundY - this.ropeAnchorYOffset;
      const tf = this.getSeatTransform(groundY);
      const seatSx = tf.seatX - cameraX;
      const seatSy = tf.seatY;

      ctx.save();

      // 1. Soft warm fairy-light ambient glow halo
      const glow = ctx.createRadialGradient(sx, topY + 24, 10, sx, topY + 34, 128);
      glow.addColorStop(0, "rgba(255, 224, 140, 0.24)");
      glow.addColorStop(0.55, "rgba(255, 165, 198, 0.12)");
      glow.addColorStop(1, "rgba(255, 165, 198, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, topY + 34, 128, 0, Math.PI * 2);
      ctx.fill();

      // 2. Wooden pergola posts (left & right A-frame style)
      for (const side of [-1, 1]) {
        const px = sx + side * halfW;
        // Post base stone
        ctx.fillStyle = "#483a56";
        ctx.fillRect(px - 8, groundY - 8, 16, 8);
        // Main timber post
        ctx.fillStyle = "#593629";
        ctx.fillRect(px - 6, topY - 4, 12, this.ropeAnchorYOffset - 4);
        ctx.fillStyle = "#7d4f3d";
        ctx.fillRect(px - 3, topY - 4, 5, this.ropeAnchorYOffset - 4);
        // Decorative diagonal brace
        ctx.fillStyle = "#684031";
        for (let i = 0; i < 6; i++) {
          const bx = px - side * (6 + i * 4);
          const by = topY + 24 - i * 4;
          ctx.fillRect(bx - 2, by, 5, 5);
        }
      }

      // 3. Top wooden crossbeam with scalloped ends
      ctx.fillStyle = "#47291f";
      ctx.fillRect(sx - halfW - 14, topY - 12, (halfW + 14) * 2, 16);
      ctx.fillStyle = "#7a4d3a";
      ctx.fillRect(sx - halfW - 12, topY - 10, (halfW + 12) * 2, 10);
      ctx.fillStyle = "#9c664e";
      ctx.fillRect(sx - halfW - 10, topY - 10, (halfW + 10) * 2, 3);

      // 4. Pixel ivy & little blossoms draped across top beam and down posts
      const vineOffsets = [-68, -46, -24, -4, 18, 40, 62];
      for (let i = 0; i < vineOffsets.length; i++) {
        const vx = sx + vineOffsets[i];
        const vy = topY - 12 + (i % 2) * 3;
        ctx.fillStyle = "#3f8f66";
        ctx.fillRect(vx - 5, vy, 10, 6);
        ctx.fillStyle = "#66c28e";
        ctx.fillRect(vx - 3, vy - 2, 6, 4);
        if (i % 2 === 0) {
          ctx.fillStyle = i % 4 === 0 ? "#ffb3c6" : "#fff1f5";
          ctx.fillRect(vx - 1, vy + 1, 3, 3);
        }
      }

      // 5. Twinkling pixel fairy-light string draped gently across the pergola!
      const bulbColors = ["#ffe680", "#ffb3c6", "#fff4c2", "#ffd166", "#ffc8dd"];
      ctx.strokeStyle = "rgba(70, 50, 82, 0.75)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const bx = sx - halfW + t * (halfW * 2);
        const sag = Math.sin(t * Math.PI) * 18;
        const by = topY + 2 + sag;
        if (i === 0) ctx.moveTo(bx, by);
        else ctx.lineTo(bx, by);
      }
      ctx.stroke();

      for (let i = 1; i < 10; i++) {
        const t = i / 10;
        const bx = sx - halfW + t * (halfW * 2);
        const sag = Math.sin(t * Math.PI) * 18;
        const by = topY + 4 + sag;
        const twinkle = 0.58 + 0.42 * Math.sin(time * 3.8 + i * 1.15);
        const col = bulbColors[i % bulbColors.length];

        ctx.fillStyle = `rgba(255, 224, 140, ${(0.28 * twinkle).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = col;
        ctx.globalAlpha = twinkle;
        ctx.fillRect(Math.round(bx - 2), Math.round(by - 2), 4, 4);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(Math.round(bx - 1), Math.round(by - 1), 2, 2);
        ctx.globalAlpha = 1;
      }

      // 6. Ropes anchored to crossbeam -> tilted wooden seat
      const ropeSpan = 34;
      const cosA = Math.cos(tf.angle);
      const sinA = Math.sin(tf.angle);
      for (const side of [-1, 1]) {
        const ax = sx + side * ropeSpan;
        const ay = topY + 3;
        const ex = seatSx + side * ropeSpan * cosA;
        const ey = seatSy + side * ropeSpan * sinA;
        ctx.strokeStyle = "#d9b487";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      // Ground shadow under swinging seat
      ctx.fillStyle = "rgba(18, 10, 32, 0.28)";
      ctx.beginPath();
      ctx.ellipse(Math.round(seatSx), groundY + 2, 34, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 7. Wooden swing seat plank (rotates naturally with pendulum angle)
      ctx.save();
      ctx.translate(Math.round(seatSx), Math.round(seatSy));
      ctx.rotate(tf.angle);
      ctx.fillStyle = "#4a2a1f";
      ctx.fillRect(-42, -3, 84, 11);
      ctx.fillStyle = "#8a5640";
      ctx.fillRect(-40, -2, 80, 7);
      ctx.fillStyle = "#b0765a";
      ctx.fillRect(-38, -2, 76, 2);
      // Cute carved pixel heart in the middle of the swing seat
      if (PW.drawPixelHeart) {
        PW.drawPixelHeart(ctx, 0, 2, 1.3, "#ff9ebb", 0.9);
      }
      ctx.restore();

      // 8. Floating interactive prompt when nearby
      if (isHighlighted) {
        const bob = Math.sin(time * 4.2) * 3;
        const label = "🌿 Fairy-Light Swing (E)";
        ctx.font = '700 12px "Pixelify Sans", sans-serif';
        const tw = ctx.measureText(label).width;
        const bw = Math.max(150, tw + 22);
        const bh = 26;
        const bx = Math.round(sx - bw / 2);
        const by = Math.round(topY - 46 + bob);

        ctx.fillStyle = "rgba(31, 20, 44, 0.94)";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);

        ctx.fillStyle = "#fff8dc";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, sx, by + bh / 2 + 1);
      }

      ctx.restore();
    }
  }

  PW.FairySwing = FairySwing;
})(window.PixelWorld);
