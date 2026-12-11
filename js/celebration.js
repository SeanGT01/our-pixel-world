/**
 * ============================================================================
 *  CELEBRATION.JS — Full-Screen Radial Flower & Heart Burst Unlock Animation
 * ============================================================================
 *  Spawns pixel-art tulips, blossoms, hearts, and sparkles from the exact
 *  center of the screen, expanding outward in a 360° circular radial pattern
 *  with varied sizes, rotations, and speeds, then gently fading away before
 *  cleaning up completely.
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  function drawBlossom(ctx, size, color, centerColor) {
    const r = size * 0.34;
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      const px = Math.cos(a) * r * 1.15;
      const py = Math.sin(a) * r * 1.15;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = centerColor;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTulip(ctx, size, petalColor, highlightColor) {
    const s = size * 0.14;
    // Little green stem
    ctx.fillStyle = "#52b788";
    ctx.fillRect(-s * 0.5, s * 1.2, s, s * 3.2);
    ctx.fillRect(-s * 2.2, s * 2.2, s * 1.8, s * 0.9);
    ctx.fillRect(s * 0.5, s * 2.5, s * 1.8, s * 0.9);
    // Cute tulip cup
    ctx.fillStyle = petalColor;
    ctx.fillRect(-s * 2.4, -s * 2.6, s * 4.8, s * 3.8);
    ctx.fillRect(-s * 2.8, -s * 3.4, s * 1.6, s * 2.0);
    ctx.fillRect(-s * 0.8, -s * 3.8, s * 1.6, s * 2.4);
    ctx.fillRect(s * 1.2, -s * 3.4, s * 1.6, s * 2.0);
    // Highlight
    ctx.fillStyle = highlightColor;
    ctx.fillRect(-s * 0.6, -s * 2.6, s * 1.2, s * 2.0);
  }

  function drawHeart(ctx, size, color) {
    const p = Math.max(2, Math.round(size / 8));
    if (PW.drawPixelHeart) {
      PW.drawPixelHeart(ctx, 0, 0, p, color, 1);
      return;
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(-size * 0.22, -size * 0.15, size * 0.25, 0, Math.PI * 2);
    ctx.arc(size * 0.22, -size * 0.15, size * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSparkle(ctx, size, color) {
    ctx.fillStyle = color;
    const arm = size * 0.45;
    const thick = Math.max(2, size * 0.12);
    ctx.fillRect(-arm, -thick / 2, arm * 2, thick);
    ctx.fillRect(-thick / 2, -arm, thick, arm * 2);
  }

  class CelebrationOverlay {
    constructor() {
      this.canvas = document.getElementById("celebration-canvas");
      this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
      this.running = false;
      this.particles = [];
      this.rafId = null;
      this._stampCache = new Map();
    }

    /** Pre-render each particle type/color onto a tiny offscreen canvas stamp once for locked 60 FPS */
    _getStamp(kind, color, highlight) {
      const key = `${kind}|${color}|${highlight || ""}`;
      const cached = this._stampCache.get(key);
      if (cached) return cached;

      const stampSize = 48;
      const off = document.createElement("canvas");
      off.width = stampSize;
      off.height = stampSize;
      const octx = off.getContext("2d");
      octx.imageSmoothingEnabled = false;
      octx.translate(stampSize / 2, stampSize / 2);

      const baseSize = 30;
      if (kind === "tulip") {
        drawTulip(octx, baseSize, color, highlight);
      } else if (kind === "blossom") {
        drawBlossom(octx, baseSize, color, "#ffd166");
      } else if (kind === "heart") {
        drawHeart(octx, baseSize, color);
      } else {
        drawSparkle(octx, baseSize, color);
      }

      this._stampCache.set(key, off);
      return off;
    }

    /**
     * Play the full-screen circular radial burst of flowers and hearts.
     * @param {Object} callbacks - { onMidFade, onComplete }
     */
    play({ onMidFade, onComplete } = {}) {
      if (!this.canvas || !this.ctx) {
        onMidFade?.();
        onComplete?.();
        return;
      }

      this.running = true;
      this.canvas.classList.remove("hidden");

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const viewW = window.innerWidth;
      const viewH = window.innerHeight;
      this.canvas.width = Math.floor(viewW * dpr);
      this.canvas.height = Math.floor(viewH * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = false;

      const cx = viewW / 2;
      const cy = viewH / 2;
      const maxReach = Math.hypot(viewW, viewH) * 0.72;

      const heartColors = ["#ff4d7d", "#ff7597", "#ffb3c6", "#ff8fab"];
      const tulipColors = [
        ["#ff4d7d", "#ffb3c6"],
        ["#ff7597", "#ffd6e5"],
        ["#ff9ebb", "#fff0f5"],
        ["#c77dff", "#f3d5ff"],
      ];
      const blossomColors = ["#ffc8dd", "#ffafcc", "#ffd6a5", "#fff1f5", "#e0aaff"];

      // Spawn 6 lush concentric 360-degree radial waves (~440 particles, ~4.6x density) using fast cached stamps
      this.particles = [];
      const waves = [
        { count: 95, delay: 0.0, speedMin: 0.78, speedMax: 1.08, sizeMin: 20, sizeMax: 34 },
        { count: 90, delay: 0.07, speedMin: 0.58, speedMax: 0.94, sizeMin: 17, sizeMax: 31 },
        { count: 85, delay: 0.14, speedMin: 0.42, speedMax: 0.78, sizeMin: 16, sizeMax: 29 },
        { count: 75, delay: 0.21, speedMin: 0.26, speedMax: 0.62, sizeMin: 14, sizeMax: 27 },
        { count: 55, delay: 0.28, speedMin: 0.12, speedMax: 0.44, sizeMin: 14, sizeMax: 25 },
        { count: 40, delay: 0.36, speedMin: 0.18, speedMax: 0.86, sizeMin: 12, sizeMax: 22 },
      ];

      waves.forEach((wave, wIdx) => {
        for (let i = 0; i < wave.count; i++) {
          const baseAngle = (i / wave.count) * Math.PI * 2 + wIdx * 0.21;
          const angle = baseAngle + (Math.random() - 0.5) * 0.22;
          const speedFactor = wave.speedMin + Math.random() * (wave.speedMax - wave.speedMin);
          const distTarget = maxReach * speedFactor;

          const kindRoll = (i + wIdx) % 5;
          let kind = "heart";
          if (kindRoll === 0) kind = "tulip";
          else if (kindRoll === 1 || kindRoll === 3) kind = "heart";
          else if (kindRoll === 2) kind = "blossom";
          else kind = "sparkle";

          const tulipPair = tulipColors[Math.floor(Math.random() * tulipColors.length)];
          const color =
            kind === "heart"
              ? heartColors[Math.floor(Math.random() * heartColors.length)]
              : kind === "tulip"
              ? tulipPair[0]
              : kind === "blossom"
              ? blossomColors[Math.floor(Math.random() * blossomColors.length)]
              : "#ffd166";
          const highlight = kind === "tulip" ? tulipPair[1] : "";
          const size = wave.sizeMin + Math.random() * (wave.sizeMax - wave.sizeMin);

          this.particles.push({
            stamp: this._getStamp(kind, color, highlight),
            angle,
            distTarget,
            delay: wave.delay + Math.random() * 0.1,
            duration: 1.85 + Math.random() * 0.55,
            drawSize: (size / 30) * 48,
            rot: (Math.random() - 0.5) * 0.6,
            rotSpeed: (Math.random() - 0.5) * 3.4,
            swirl: (Math.random() - 0.5) * 0.24,
          });
        }
      });

      const startTs = performance.now();
      const totalDuration = 2.85;
      let midTriggered = false;

      const tick = (now) => {
        if (!this.running) return;
        const elapsed = (now - startTs) / 1000;

        if (!midTriggered && elapsed >= 0.85) {
          midTriggered = true;
          onMidFade?.();
        }

        const ctx = this.ctx;
        ctx.clearRect(0, 0, viewW, viewH);

        // Soft glowing central bloom flash right at burst start
        if (elapsed < 0.75) {
          const flashProgress = elapsed / 0.75;
          const rad = 40 + flashProgress * Math.max(viewW, viewH) * 0.58;
          const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
          grad.addColorStop(0, `rgba(255, 224, 236, ${(0.55 * (1 - flashProgress)).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(255, 117, 151, ${(0.28 * (1 - flashProgress)).toFixed(3)})`);
          grad.addColorStop(1, "rgba(255, 117, 151, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, viewW, viewH);
        }

        for (let i = 0; i < this.particles.length; i++) {
          const p = this.particles[i];
          const localT = elapsed - p.delay;
          if (localT <= 0 || localT >= p.duration) continue;

          const u = localT / p.duration; // 0 -> 1
          const eased = 1 - Math.pow(1 - u, 2.6);
          const dist = eased * p.distTarget;
          const curAngle = p.angle + p.swirl * eased;

          const x = cx + Math.cos(curAngle) * dist;
          const y = cy + Math.sin(curAngle) * dist;

          const popScale = u < 0.12 ? u / 0.12 : 1;
          const alpha = u < 0.12 ? u / 0.12 : u > 0.52 ? Math.max(0, 1 - (u - 0.52) / 0.48) : 1;
          const rot = p.rot + p.rotSpeed * localT;
          const drawS = p.drawSize * popScale;
          const half = drawS * 0.5;

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(x, y);
          ctx.rotate(rot);
          ctx.drawImage(p.stamp, -half, -half, drawS, drawS);
          ctx.restore();
        }

        if (elapsed < totalDuration) {
          this.rafId = requestAnimationFrame(tick);
        } else {
          this.stop();
          onComplete?.();
        }
      };

      this.rafId = requestAnimationFrame(tick);
    }

    stop() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.ctx && this.canvas) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.canvas.classList.add("hidden");
      }
      this.particles = [];
    }
  }

  PW.CelebrationOverlay = CelebrationOverlay;
})(window.PixelWorld);
