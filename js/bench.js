/**
 * ============================================================================
 *  BENCH.JS — Front-Facing Cozy Pixel Park Bench + Floating Prompt
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  class ParkBench {
    constructor(worldX = CONFIG.BENCH_X) {
      this.worldX = worldX;
    }

    isNear(x) {
      return Math.abs(x - this.worldX) <= CONFIG.BENCH_INTERACT_RANGE;
    }

    getSeatX(charId) {
      // Sean sits on the left, Iza sits on the right so their head-tilts lean toward each other!
      return charId === "boy"
        ? this.worldX - CONFIG.BENCH_SEAT_OFFSET
        : this.worldX + CONFIG.BENCH_SEAT_OFFSET;
    }

    /** Draw the bench backrest, seat, legs, and heart carving behind the sitting characters */
    drawBack(ctx, cameraX, viewW, groundY, time, showPrompt) {
      const sx = Math.round(this.worldX - cameraX);
      if (sx < -160 || sx > viewW + 160) return;

      const benchW = 136;
      const left = sx - benchW / 2;

      // Soft ground shadow under bench
      ctx.save();
      ctx.fillStyle = "rgba(16, 10, 28, 0.34)";
      ctx.fillRect(left + 6, groundY - 2, benchW - 12, 6);
      ctx.restore();

      // Cast-iron legs & back uprights (front-facing symmetry)
      ctx.fillStyle = "#261b33";
      // Left leg + back support
      ctx.fillRect(left + 10, groundY - 82, 8, 82);
      ctx.fillRect(left + 6, groundY - 6, 16, 6);
      // Right leg + back support
      ctx.fillRect(left + benchW - 18, groundY - 82, 8, 82);
      ctx.fillRect(left + benchW - 22, groundY - 6, 16, 6);
      // Center iron brace under seat
      ctx.fillRect(sx - 4, groundY - 40, 8, 34);

      // 3 Horizontal wooden backrest slats (warm cozy cedar wood)
      const slats = [groundY - 80, groundY - 64, groundY - 48];
      slats.forEach((sy) => {
        ctx.fillStyle = "#593529";
        ctx.fillRect(left + 4, sy, benchW - 8, 12);
        ctx.fillStyle = "#85523f";
        ctx.fillRect(left + 6, sy + 1, benchW - 12, 8);
        ctx.fillStyle = "#a36b54";
        ctx.fillRect(left + 8, sy + 2, benchW - 16, 3);
        // Iron bolt rivets on left & right supports
        ctx.fillStyle = "#3a2b4d";
        ctx.fillRect(left + 12, sy + 4, 4, 4);
        ctx.fillRect(left + benchW - 16, sy + 4, 4, 4);
      });

      // Tiny carved pink heart in the center of the top backrest slat
      if (PW.drawPixelHeart) {
        PW.drawPixelHeart(ctx, sx, groundY - 74, 1, "#ff8fab", 0.9);
      }

      // Front-facing wooden seat plank
      ctx.fillStyle = "#4d2c22";
      ctx.fillRect(left, groundY - 34, benchW, 14);
      ctx.fillStyle = "#8f5944";
      ctx.fillRect(left + 2, groundY - 33, benchW - 4, 10);
      ctx.fillStyle = "#b0745c";
      ctx.fillRect(left + 4, groundY - 32, benchW - 8, 4);

      // Decorative wrought-iron side armrests
      ctx.fillStyle = "#261b33";
      ctx.fillRect(left - 2, groundY - 52, 12, 6);
      ctx.fillRect(left, groundY - 52, 6, 22);
      ctx.fillRect(left + benchW - 10, groundY - 52, 12, 6);
      ctx.fillRect(left + benchW - 6, groundY - 52, 6, 22);

      // Subtle warm highlight on armrests
      ctx.fillStyle = "#4c3866";
      ctx.fillRect(left, groundY - 51, 8, 2);
      ctx.fillRect(left + benchW - 8, groundY - 51, 8, 2);

      // Floating prompt bubble when player approaches the bench (clamped inside mobile screen)
      if (showPrompt) {
        const bob = Math.sin(time * 4.5) * 3.5;
        const py = Math.round(groundY - 120 + bob);
        const label = "Press E / ♥  Sit on Bench";

        ctx.save();
        const fontSize = viewW < 480 ? 11 : 13;
        ctx.font = `700 ${fontSize}px "Pixelify Sans", sans-serif`;
        ctx.textAlign = "center";
        const tw = ctx.measureText(label).width;
        const bw = tw + 22;
        const bh = 28;
        const clampedCx = Math.round(Math.max(bw / 2 + 8, Math.min(viewW - bw / 2 - 8, sx)));
        const bx = Math.round(clampedCx - bw / 2);
        const by = Math.round(py - bh / 2);

        ctx.fillStyle = "rgba(31, 20, 48, 0.94)";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = "#ffb3c6";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);

        const tipX = Math.max(bx + 12, Math.min(bx + bw - 12, sx));
        ctx.fillStyle = "#ffb3c6";
        ctx.fillRect(tipX - 4, by + bh, 8, 4);
        ctx.fillRect(tipX - 2, by + bh + 4, 4, 3);

        ctx.fillStyle = "#fff5f8";
        ctx.fillText(label, clampedCx, by + 19);
        ctx.restore();
      }
    }
  }

  PW.ParkBench = ParkBench;
})(window.PixelWorld);
