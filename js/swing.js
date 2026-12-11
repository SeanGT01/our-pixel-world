/**
 * ============================================================================
 *  SWING.JS — Front-and-Back 3D Perspective Fairy-Light Couple Swing
 * ============================================================================
 *  A cozy wooden A-frame pergola swing draped in twinkling pixel fairy lights
 *  and ivy. Swings smoothly FORWARD (toward the viewer — closer, larger,
 *  kicking feet out in front of the archway) and BACKWARD (receding smaller &
 *  higher behind the glowing fairy-light string!).
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  class FairySwing {
    constructor(worldX = CONFIG.SWING_X || 3520) {
      this.worldX = worldX;
      this.frameWidth = 184;
      this.frameHeight = 208;
      this.ropeAnchorYOffset = 192; // Top crossbeam height above groundY
      this.ropeLength = 138;        // Rope drop down to resting wooden seat

      // Front-and-back Z-plane pendulum physics:
      // angle > 0 = swinging FORWARD (closer to camera)
      // angle < 0 = swinging BACKWARD (receding behind pergola)
      this.angle = 0;
      this.angVel = 0;
      this.breezePhase = 0;

      // Smooth rope span adapts between cozy solo (27px) and couple (44px)
      // so the ropes line up right through Sean & Iza's raised fists!
      this.currentRopeSpan = 34;
    }

    isNear(playerX) {
      return Math.abs(playerX - this.worldX) <= (CONFIG.SWING_INTERACT_RANGE || 104);
    }

    hitTest(screenX, screenY, cameraX, groundY) {
      const sx = this.worldX - cameraX;
      return (
        screenX >= sx - 90 &&
        screenX <= sx + 90 &&
        screenY >= groundY - 200 &&
        screenY <= groundY + 4
      );
    }

    /** Give the swing a playful push forward or backward in 3D depth! */
    push(dir = 0, strength = 1.25) {
      let sign = dir !== 0 ? Math.sign(dir) : 0;
      if (sign === 0) {
        // Pump WITH current momentum (or forward if nearly still)
        if (Math.abs(this.angVel) > 0.12) {
          sign = Math.sign(this.angVel);
        } else {
          sign = this.angle <= 0 ? 1 : -1;
        }
      }
      this.angVel += sign * strength;
      this.angVel = Math.max(-2.65, Math.min(2.65, this.angVel));
    }

    /**
     * Compute exact 3D-projected seat position, perspective scale & depth factor.
     * - z = sin(angle): positive = forward/closer, negative = backward/further
     * - scale: 0.82 (far back) .. 1.00 (center) .. 1.18 (high forward!)
     * - seatY: rises on BOTH forward & backward arcs along the pendulum circle
     */
    getSeatTransform(groundY) {
      const pivotY = groundY - this.ropeAnchorYOffset;
      const z = Math.sin(this.angle);
      const lift = this.ropeLength * (1 - Math.cos(this.angle));
      const scale = 1 + z * 0.27;

      // Resting plank Y is pivotY + ropeLength (= groundY - 54)
      // Lifts up along circular arc; slight foreground/horizon foreshortening adds 3D punch
      const restSeatY = pivotY + this.ropeLength;
      const seatY = restSeatY - lift * 0.92 + z * 9.5;

      // Shadow sits on ground: shifts slightly toward/away from camera and shrinks as seat lifts
      const shadowY = groundY + 2 + z * 9;
      const shadowScale = Math.max(0.55, scale * (1 - lift * 0.008));

      return {
        pivotX: this.worldX,
        pivotY,
        seatX: this.worldX,
        seatY,
        angle: this.angle,
        z,
        lift,
        scale,
        ropeSpan: this.currentRopeSpan,
        shadowY,
        shadowScale,
        isBehindArch: z < -0.05,
      };
    }

    /** Exact seat anchor for Boy (left) or Girl (right) in front-and-back perspective */
    getSeatPointFor(charId, groundY, bothSwinging = false) {
      const tf = this.getSeatTransform(groundY);
      const baseOffset = bothSwinging ? (charId === "boy" ? -18 : 18) : 0;
      const seatX = tf.seatX + baseOffset * tf.scale;
      // Feet baseline offset scaled with perspective so hips stay planted cleanly on the plank!
      const feetY = tf.seatY + 34 * tf.scale;
      return {
        x: seatX,
        y: feetY,
        angle: tf.angle,
        z: tf.z,
        scale: tf.scale,
      };
    }

    update(dt, riderCount = 0) {
      const hasRiders = Boolean(riderCount);
      const targetSpan = riderCount >= 2 ? 47 : riderCount === 1 ? 27 : 34;
      this.currentRopeSpan += (targetSpan - this.currentRopeSpan) * Math.min(1, dt * 8);

      this.breezePhase += dt * 1.55;
      if (hasRiders) {
        // Real pendulum gravity in the Z (front-back) plane
        const gravityRestoring = -11.2 * Math.sin(this.angle);
        this.angVel += gravityRestoring * dt;
        this.angVel *= Math.pow(0.86, dt);
        this.angle += this.angVel * dt;
        this.angle = Math.max(-0.66, Math.min(0.66, this.angle));

        // Maintain a gentle romantic front-and-back sway even when hands-off
        if (Math.abs(this.angle) < 0.14 && Math.abs(this.angVel) < 0.28) {
          this.angVel += Math.cos(this.breezePhase) * 0.65 * dt;
        }
      } else {
        // Empty gentle breeze settle
        const target = Math.sin(this.breezePhase * 0.85) * 0.045;
        this.angVel += ((target - this.angle) * 7.2 - this.angVel * 2.5) * dt;
        this.angle += this.angVel * dt;
      }
    }

    _drawPergolaFrame(ctx, sx, topY, groundY, time, drawLights = true) {
      const halfW = 82;

      // 1. Soft warm fairy-light ambient glow halo
      const glow = ctx.createRadialGradient(sx, topY + 22, 10, sx, topY + 32, 134);
      glow.addColorStop(0, "rgba(255, 224, 140, 0.22)");
      glow.addColorStop(0.55, "rgba(255, 165, 198, 0.10)");
      glow.addColorStop(1, "rgba(255, 165, 198, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, topY + 32, 134, 0, Math.PI * 2);
      ctx.fill();

      // 2. Wooden pergola A-frame posts (back leg + main front post for 3D depth)
      for (const side of [-1, 1]) {
        const px = sx + side * halfW;
        // Darker rear depth leg angled slightly inward at ground
        ctx.fillStyle = "#3f241c";
        ctx.fillRect(px - side * 12 - 4, topY + 14, 8, this.ropeAnchorYOffset - 22);

        // Stone footing
        ctx.fillStyle = "#483a56";
        ctx.fillRect(px - 9, groundY - 8, 18, 8);

        // Main front timber post
        ctx.fillStyle = "#593629";
        ctx.fillRect(px - 6, topY - 4, 12, this.ropeAnchorYOffset - 4);
        ctx.fillStyle = "#7d4f3d";
        ctx.fillRect(px - 3, topY - 4, 5, this.ropeAnchorYOffset - 4);

        // Decorative diagonal knee brace
        ctx.fillStyle = "#684031";
        for (let i = 0; i < 6; i++) {
          const bx = px - side * (6 + i * 4);
          const by = topY + 24 - i * 4;
          ctx.fillRect(bx - 2, by, 5, 5);
        }
      }

      // 3. Top wooden crossbeam with highlight ridge
      ctx.fillStyle = "#47291f";
      ctx.fillRect(sx - halfW - 14, topY - 12, (halfW + 14) * 2, 16);
      ctx.fillStyle = "#7a4d3a";
      ctx.fillRect(sx - halfW - 12, topY - 10, (halfW + 12) * 2, 10);
      ctx.fillStyle = "#9c664e";
      ctx.fillRect(sx - halfW - 10, topY - 10, (halfW + 10) * 2, 3);

      // 4. Pixel ivy & little pastel blossoms draped across top beam
      const vineOffsets = [-74, -50, -26, -2, 22, 46, 70];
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

      if (drawLights) {
        this._drawFairyLights(ctx, sx, halfW, topY, time);
      }
    }

    _drawFairyLights(ctx, sx, halfW, topY, time) {
      const bulbColors = ["#ffe680", "#ffb3c6", "#fff4c2", "#ffd166", "#ffc8dd"];
      ctx.strokeStyle = "rgba(70, 50, 82, 0.78)";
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
    }

    _drawRopesAndSeat(ctx, sx, topY, tf) {
      const seatSx = sx;
      const seatSy = tf.seatY;
      const topSpan = tf.ropeSpan;
      const seatSpan = tf.ropeSpan * tf.scale;

      // 1. Dynamic perspective ropes (flare outward & thicken when swinging forward!)
      const ropeW = Math.max(1.8, 2.6 * tf.scale);
      for (const side of [-1, 1]) {
        const ax = sx + side * topSpan;
        const ay = topY + 3;
        const ex = seatSx + side * seatSpan;
        const ey = seatSy + 2 * tf.scale;

        // Subtle dark outline behind rope so it reads crisply against any sky
        ctx.strokeStyle = "rgba(54, 32, 26, 0.72)";
        ctx.lineWidth = ropeW + 1.4;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Warm hemp rope color (brighter closer to viewer, slightly cooler when swinging back)
        ctx.strokeStyle = tf.z < -0.15 ? "#b89674" : "#e3be91";
        ctx.lineWidth = ropeW;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Top iron ring on crossbeam
        ctx.fillStyle = "#5c4a6b";
        ctx.fillRect(Math.round(ax - 3), Math.round(ay - 2), 6, 4);
      }

      // 2. Wooden swing seat plank scaled in 3D perspective!
      const plankW = Math.round((tf.ropeSpan * 2 + 18) * tf.scale);
      const plankH = Math.max(7, Math.round(10 * tf.scale));
      const px = Math.round(seatSx - plankW / 2);
      const py = Math.round(seatSy - plankH / 2);

      // Visible underside edge when swinging high forward (looking slightly up at the plank!)
      if (tf.z > 0.14) {
        const underH = Math.round(tf.z * 7);
        ctx.fillStyle = "#3a1f17";
        ctx.fillRect(px + 2, py + plankH - 1, plankW - 4, underH);
      }

      // Main seat plank
      ctx.fillStyle = "#4a2a1f";
      ctx.fillRect(px, py, plankW, plankH);
      ctx.fillStyle = tf.z < -0.15 ? "#704636" : "#8e5942";
      ctx.fillRect(px + 2, py + 1, plankW - 4, Math.max(4, plankH - 3));
      ctx.fillStyle = tf.z < -0.15 ? "#8b5c48" : "#b87d60";
      ctx.fillRect(px + 3, py + 1, plankW - 6, Math.max(2, Math.round(2.4 * tf.scale)));

      // Rope knot wraps at both ends of plank
      for (const side of [-1, 1]) {
        const kx = Math.round(seatSx + side * seatSpan);
        ctx.fillStyle = "#c9a072";
        ctx.fillRect(kx - 2, py - 1, 4, plankH + 2);
      }

      // Cute carved pixel heart in the middle of the swing plank
      if (PW.drawPixelHeart) {
        PW.drawPixelHeart(ctx, seatSx, seatSy + 1, 1.3 * tf.scale, "#ff9ebb", 0.92);
      }
    }

    /** Back pass — drawn BEFORE Sean & Iza */
    drawBack(ctx, cameraX, viewW, groundY, time, isHighlighted) {
      const sx = Math.round(this.worldX - cameraX);
      if (sx < -170 || sx > viewW + 170) return;

      const topY = groundY - this.ropeAnchorYOffset;
      const tf = this.getSeatTransform(groundY);

      ctx.save();

      // Dynamic ground shadow (moves & shrinks cleanly with height and Z depth!)
      const shW = Math.round((tf.ropeSpan + 10) * tf.shadowScale);
      const shH = Math.max(3.5, 6 * tf.shadowScale);
      ctx.fillStyle = `rgba(18, 10, 32, ${(0.30 - tf.lift * 0.003).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(sx, Math.round(tf.shadowY), shW, shH, 0, 0, Math.PI * 2);
      ctx.fill();

      // Always draw the pergola structure in the back pass; draw fairy lights in back
      // when swinging forward, or defer fairy lights to drawFront when swinging behind!
      this._drawPergolaFrame(ctx, sx, topY, groundY, time, !tf.isBehindArch);

      // Draw ropes & wooden seat plank right behind the riders
      this._drawRopesAndSeat(ctx, sx, topY, tf);

      ctx.restore();
    }

    /** Front pass — drawn AFTER Sean & Iza for crisp 3D depth layering & breeze lines */
    drawFront(ctx, cameraX, viewW, groundY, time, isHighlighted) {
      const sx = Math.round(this.worldX - cameraX);
      if (sx < -170 || sx > viewW + 170) return;

      const halfW = 82;
      const topY = groundY - this.ropeAnchorYOffset;
      const tf = this.getSeatTransform(groundY);

      ctx.save();

      // When swinging BACKWARD behind the arch, drape the twinkling fairy-light string
      // and front top beam slightly IN FRONT of them for magical 3D depth!
      if (tf.isBehindArch) {
        this._drawFairyLights(ctx, sx, halfW, topY, time);
      }

      // Playful crisp pixel breeze lines when swooping high forward ("Wheee!")
      if (tf.z > 0.28) {
        const windAlpha = Math.min(0.65, (tf.z - 0.28) * 1.9);
        ctx.fillStyle = `rgba(255, 245, 250, ${windAlpha.toFixed(2)})`;
        for (let i = 0; i < 3; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const wy = Math.round(tf.seatY - 58 + i * 28 + Math.sin(time * 9 + i) * 4);
          const wx = Math.round(sx + side * (54 + i * 10) * tf.scale);
          ctx.fillRect(wx - 6, wy, 12, 2);
        }
      }

      // Floating interactive prompt when nearby (clamped inside viewport for narrow/short phone screens)
      if (isHighlighted) {
        const bob = Math.sin(time * 4.2) * 3;
        const label = "🌿 Fairy-Light Swing (E)";
        const fontSize = viewW < 480 ? 11 : 12;
        ctx.font = `700 ${fontSize}px "Pixelify Sans", sans-serif`;
        const tw = ctx.measureText(label).width;
        const bw = Math.max(144, Math.ceil(tw) + 22);
        const bh = 26;
        const clampedCx = Math.round(Math.max(bw / 2 + 8, Math.min(viewW - bw / 2 - 8, sx)));
        const bx = Math.round(clampedCx - bw / 2);
        const minBy = viewW < 560 ? 108 : 54;
        const by = Math.round(Math.max(minBy, topY - 46 + bob));

        ctx.fillStyle = "rgba(24, 15, 38, 0.90)";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = "#ffe680";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
        ctx.fillStyle = "#fff5f8";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, clampedCx, by + bh / 2 + 1);
      }

      ctx.restore();
    }

    /** Backwards-compatible alias if anything calls swing.draw() */
    draw(ctx, cameraX, viewW, groundY, time, isHighlighted) {
      this.drawBack(ctx, cameraX, viewW, groundY, time, isHighlighted);
      this.drawFront(ctx, cameraX, viewW, groundY, time, isHighlighted);
    }
  }

  PW.FairySwing = FairySwing;
})(window.PixelWorld);
