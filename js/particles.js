/**
 * ============================================================================
 *  PARTICLES.JS — Pixel Hearts, Sparkles, Fireflies, Petals & Floating Text
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  /** Crisp 7x6 pixel-art heart bitmap */
  const HEART_PIXELS = [
    [1, 0], [2, 0], [4, 0], [5, 0],
    [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1],
    [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2],
    [1, 3], [2, 3], [3, 3], [4, 3], [5, 3],
    [2, 4], [3, 4], [4, 4],
    [3, 5],
  ];

  function drawPixelHeart(ctx, x, y, pixelSize, color, alpha) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = color;
    const ox = Math.round(x - 3.5 * pixelSize);
    const oy = Math.round(y - 3 * pixelSize);
    for (let i = 0; i < HEART_PIXELS.length; i++) {
      const [px, py] = HEART_PIXELS[i];
      ctx.fillRect(ox + px * pixelSize, oy + py * pixelSize, pixelSize, pixelSize);
    }
    ctx.restore();
  }

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.floatingTexts = [];
      this.ambient = [];
      this._initAmbient();
    }

    _initAmbient() {
      // Ambient fireflies and soft drifting petals scattered across the whole world
      for (let i = 0; i < 65; i++) {
        this.ambient.push({
          kind: i % 3 === 0 ? "petal" : "firefly",
          x: Math.random() * CONFIG.WORLD_WIDTH,
          y: 80 + Math.random() * 420,
          vx: i % 3 === 0 ? -12 - Math.random() * 14 : (Math.random() - 0.5) * 16,
          vy: i % 3 === 0 ? 10 + Math.random() * 12 : (Math.random() - 0.5) * 10,
          phase: Math.random() * Math.PI * 2,
          size: i % 3 === 0 ? 3 : 2 + Math.floor(Math.random() * 2),
        });
      }
    }

    spawnHearts(worldX, worldY, count = 8, big = false) {
      const palette = ["#ff4d7d", "#ff7597", "#ffb3c6", "#ffd166"];
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * (big ? 1.9 : 1.2);
        const speed = (big ? 65 : 42) + Math.random() * (big ? 95 : 55);
        this.particles.push({
          type: "heart",
          x: worldX + (Math.random() - 0.5) * 28,
          y: worldY + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          gravity: big ? 45 : 15,
          life: 1.1 + Math.random() * 0.9,
          maxLife: 2.0,
          size: big ? 2 + Math.floor(Math.random() * 2) : 2,
          color: palette[Math.floor(Math.random() * palette.length)],
        });
      }
    }

    spawnSparkles(worldX, worldY, count = 6, color = "#ffd166") {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 28 + Math.random() * 64;
        this.particles.push({
          type: "sparkle",
          x: worldX + (Math.random() - 0.5) * 18,
          y: worldY + (Math.random() - 0.5) * 14,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 18,
          gravity: 30,
          life: 0.45 + Math.random() * 0.45,
          maxLife: 0.9,
          size: 3 + Math.floor(Math.random() * 2),
          color,
        });
      }
    }

    spawnDust(worldX, worldY, count = 4) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          type: "dust",
          x: worldX + (Math.random() - 0.5) * 18,
          y: worldY - 2,
          vx: (Math.random() - 0.5) * 45,
          vy: -15 - Math.random() * 25,
          gravity: 65,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          size: 3,
          color: "#f5d0d8",
        });
      }
    }

    spawnFloatingText(worldX, worldY, text, color = "#fff5f8") {
      this.floatingTexts.push({
        x: worldX,
        y: worldY,
        text,
        color,
        life: 2.4,
        maxLife: 2.4,
      });
    }

    update(dt, canvasHeight, groundH = CONFIG.GROUND_HEIGHT) {
      const groundY = Math.max(120, canvasHeight - groundH);
      const minY = Math.min(54, groundY * 0.16);
      const maxY = Math.max(minY + 30, groundY - 18);

      // Update ambient fireflies & petals (keep cleanly distributed inside visible sky on short phones!)
      for (let i = 0; i < this.ambient.length; i++) {
        const a = this.ambient[i];
        a.phase += dt * 2.2;
        a.x += a.vx * dt;
        a.y += a.vy * dt + (a.kind === "firefly" ? Math.sin(a.phase) * 8 * dt : 0);

        if (a.x < 0) a.x = CONFIG.WORLD_WIDTH;
        if (a.x > CONFIG.WORLD_WIDTH) a.x = 0;
        if (a.kind === "petal" && a.y > groundY) {
          a.y = 14 + Math.random() * Math.max(36, groundY * 0.24);
          a.x = Math.random() * CONFIG.WORLD_WIDTH;
        }
        if (a.kind === "firefly") {
          if (a.y < minY) {
            a.y = minY;
            a.vy = Math.abs(a.vy) || 6;
          }
          if (a.y > maxY) {
            a.y = minY + Math.random() * (maxY - minY);
            a.vy = -Math.abs(a.vy) || -6;
          }
        }
      }

      // Update active burst particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // Update floating texts
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life -= dt;
        ft.y -= 20 * dt;
        if (ft.life <= 0) {
          this.floatingTexts.splice(i, 1);
        }
      }
    }

    drawAmbient(ctx, cameraX, viewWidth, time, timeOfDay = "sunset") {
      for (let i = 0; i < this.ambient.length; i++) {
        const a = this.ambient[i];
        const sx = a.x - cameraX;
        if (sx < -20 || sx > viewWidth + 20) continue;

        if (a.kind === "firefly") {
          // In bright morning, show soft sunlit dust motes; in evening, brighter glowing fireflies
          if (timeOfDay === "morning") {
            const shimmer = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(time * 2.5 + a.phase));
            ctx.save();
            ctx.globalAlpha = shimmer;
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(Math.round(sx), Math.round(a.y), 2, 2);
            ctx.restore();
            continue;
          }
          const boost = timeOfDay === "evening" ? 1.25 : 1.0;
          const glow = Math.min(1, (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 3 + a.phase))) * boost);
          ctx.save();
          ctx.globalAlpha = glow * (timeOfDay === "evening" ? 0.42 : 0.32);
          ctx.fillStyle = "#ffe58f";
          ctx.fillRect(Math.round(sx - 3), Math.round(a.y - 3), a.size + 6, a.size + 6);
          ctx.globalAlpha = glow;
          ctx.fillStyle = "#fff9c4";
          ctx.fillRect(Math.round(sx), Math.round(a.y), a.size, a.size);
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = timeOfDay === "evening" ? 0.55 : 0.82;
          ctx.fillStyle = timeOfDay === "morning" ? "#ffb3c6" : "#ffc2d4";
          const wobble = Math.sin(time * 2.5 + a.phase) * 3;
          ctx.fillRect(Math.round(sx + wobble), Math.round(a.y), a.size + 1, a.size);
          ctx.restore();
        }
      }
    }

    drawEffects(ctx, cameraX, viewWidth, opts = {}) {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const sx = p.x - cameraX;
        if (sx < -30 || sx > viewWidth + 30) continue;
        const alpha = Math.min(1, p.life / (p.maxLife * 0.45));

        if (p.type === "heart") {
          drawPixelHeart(ctx, sx, p.y, p.size, p.color, alpha);
        } else if (p.type === "sparkle") {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          const x = Math.round(sx);
          const y = Math.round(p.y);
          ctx.fillRect(x - p.size, y, p.size * 2 + 1, 2);
          ctx.fillRect(x, y - p.size, 2, p.size * 2 + 1);
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = alpha * 0.75;
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(sx), Math.round(p.y), p.size, p.size);
          ctx.restore();
        }
      }

      if (opts && opts.skipText) return;

      // Draw floating love messages above characters (clamped inside viewport & below HUD for mobile screens)
      for (let i = 0; i < this.floatingTexts.length; i++) {
        const ft = this.floatingTexts[i];
        const rawX = Math.round(ft.x - cameraX);
        const minSy = viewWidth < 560 ? 118 : 66;
        const sy = Math.round(Math.max(minSy, ft.y));
        const alpha = Math.min(1, ft.life / 0.6);

        ctx.save();
        ctx.globalAlpha = alpha;
        let fontSize = viewWidth < 480 ? 10.5 : 13;
        ctx.font = `700 ${fontSize}px "Pixelify Sans", sans-serif`;
        ctx.textAlign = "center";
        const padX = viewWidth < 480 ? 8 : 10;
        let textW = ctx.measureText(ft.text).width;
        if (textW + padX * 2 > viewWidth - 16 && fontSize > 9) {
          fontSize = 9;
          ctx.font = `700 ${fontSize}px "Pixelify Sans", sans-serif`;
          textW = ctx.measureText(ft.text).width;
        }
        const boxW = Math.min(viewWidth - 14, textW + padX * 2);
        const sx = Math.round(Math.max(boxW / 2 + 7, Math.min(viewWidth - boxW / 2 - 7, rawX)));

        ctx.fillStyle = "rgba(30, 18, 44, 0.9)";
        ctx.fillRect(sx - boxW / 2, sy - 16, boxW, 24);
        ctx.strokeStyle = "#ffb3c6";
        ctx.lineWidth = 2;
        ctx.strokeRect(sx - boxW / 2, sy - 16, boxW, 24);

        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, sx, sy, boxW - 8);
        ctx.restore();
      }
    }
  }

  PW.ParticleSystem = ParticleSystem;
  PW.drawPixelHeart = drawPixelHeart;
})(window.PixelWorld);
