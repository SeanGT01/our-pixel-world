/**
 * ============================================================================
 *  WORLD.JS — Multi-Theme Parallax Background (Morning, Sunset, Evening)
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  const TIME_THEMES = {
    morning: {
      id: "morning",
      label: "☀ Morning",
      sky: ["#5cb8f2", "#8fd3fe", "#cdeeff", "#ffefd1", "#ffe4b8"],
      starAlpha: 0,
      celestial: "sun_high",
      cloudFill: "rgba(255, 255, 255, 0.86)",
      cloudTop: "rgba(255, 255, 255, 0.98)",
      farHill: { color: "#6d98b0", highlight: "#8ab6cc" },
      midHill: { color: "#528c7d", highlight: "#6da896" },
      trunk: { dark: "#634033", light: "#825747" },
      sakura: { dark: "#d96b90", mid: "#ff9ebb", light: "#ffd6e5" },
      pine: { dark: "#2d6a4f", mid: "#40916c", light: "#74c69d" },
      lampLit: false,
      lampGlow: 0,
      groundSoil: "#4a333d",
      grassA: "#52b788",
      grassB: "#48a87c",
      grassTopA: "#8be0b0",
      grassTopB: "#76d19f",
      grassNotch: "#3b8c67",
      stoneA: "#6e4e58",
      stoneB: "#60434c",
      stoneTop: "#85626d",
      stoneDeepA: "#543a44",
      stoneDeepB: "#634550",
      stemColor: "#40916c",
    },
    sunset: {
      id: "sunset",
      label: "🌅 Sunset",
      sky: ["#241942", "#4a2c6b", "#9c4d7e", "#f28482", "#ffd6a5"],
      starAlpha: 0.75,
      celestial: "sun_low",
      cloudFill: "rgba(255, 214, 224, 0.72)",
      cloudTop: "rgba(255, 240, 245, 0.86)",
      farHill: { color: "#43285c", highlight: "#5e387a" },
      midHill: { color: "#35214d", highlight: "#4c2f69" },
      trunk: { dark: "#3b2333", light: "#523246" },
      sakura: { dark: "#b54872", mid: "#f08cae", light: "#ffc8dd" },
      pine: { dark: "#24474e", mid: "#35686b", light: "#568f87" },
      lampLit: true,
      lampGlow: 0.22,
      groundSoil: "#2b1c36",
      grassA: "#4e8075",
      grassB: "#447369",
      grassTopA: "#74ad9b",
      grassTopB: "#649c8b",
      grassNotch: "#375e56",
      stoneA: "#3f2a4d",
      stoneB: "#372445",
      stoneTop: "#4d355e",
      stoneDeepA: "#311f3d",
      stoneDeepB: "#3b274a",
      stemColor: "#5d9984",
    },
    evening: {
      id: "evening",
      label: "🌙 Evening",
      sky: ["#0a0e24", "#141a3d", "#212554", "#32306b", "#453b7a"],
      starAlpha: 1.0,
      celestial: "moon",
      cloudFill: "rgba(130, 140, 198, 0.42)",
      cloudTop: "rgba(186, 196, 240, 0.56)",
      farHill: { color: "#1d1d42", highlight: "#303266" },
      midHill: { color: "#141633", highlight: "#262a57" },
      trunk: { dark: "#1d1529", light: "#2e2240" },
      sakura: { dark: "#63325c", mid: "#8f4f85", light: "#ba7cb0" },
      pine: { dark: "#162938", mid: "#213f4f", light: "#356073" },
      lampLit: true,
      lampGlow: 0.34,
      groundSoil: "#181326",
      grassA: "#2a4d52",
      grassB: "#244347",
      grassTopA: "#3f6e73",
      grassTopB: "#365f63",
      grassNotch: "#1b3336",
      stoneA: "#261d38",
      stoneB: "#201830",
      stoneTop: "#33284a",
      stoneDeepA: "#1b1429",
      stoneDeepB: "#231a33",
      stemColor: "#39686b",
    },
  };

  const TIME_ORDER = ["morning", "sunset", "evening"];

  class WorldRenderer {
    constructor(initialTimeOfDay = "sunset") {
      this.timeOfDay = TIME_THEMES[initialTimeOfDay] ? initialTimeOfDay : "sunset";
      this.stars = [];
      this.clouds = [];
      this.trees = [];
      this.flowers = [];
      this.lanterns = [];
      this._generateScenery();
    }

    setTimeOfDay(mode) {
      if (TIME_THEMES[mode]) {
        this.timeOfDay = mode;
      }
      return this.getTheme();
    }

    cycleTimeOfDay() {
      const idx = TIME_ORDER.indexOf(this.timeOfDay);
      const next = TIME_ORDER[(idx + 1) % TIME_ORDER.length];
      return this.setTimeOfDay(next);
    }

    getTheme() {
      return TIME_THEMES[this.timeOfDay] || TIME_THEMES.sunset;
    }

    _generateScenery() {
      // Twinkling stars across sky
      for (let i = 0; i < 85; i++) {
        this.stars.push({
          x: Math.random() * 1600,
          y: 16 + Math.random() * 230,
          size: i % 4 === 0 ? 3 : 2,
          phase: Math.random() * Math.PI * 2,
        });
      }

      // Soft pixel clouds
      for (let i = 0; i < 16; i++) {
        this.clouds.push({
          x: i * 240 + Math.random() * 110,
          y: 44 + (i % 4) * 34 + Math.random() * 12,
          scale: 0.8 + (i % 3) * 0.35,
          speed: 4 + (i % 3) * 2.5,
        });
      }

      // Midground sakura & cozy trees across the world
      for (let x = 90; x < CONFIG.WORLD_WIDTH - 80; x += 190 + Math.floor((x * 37) % 110)) {
        const nearLandmark = (window.SITE_CONTENT?.sections || []).some(
          (s) => Math.abs(s.worldX - x) < 115
        );
        const nearBench = Math.abs(x - CONFIG.BENCH_X) < 115;
        if (nearLandmark || nearBench) continue;
        this.trees.push({
          x,
          isSakura: (x / 10) % 2 < 1,
          height: 115 + ((x * 13) % 45),
        });
      }

      // Ground flowers & grass tufts
      const flowerColors = ["#ff8fab", "#ffd166", "#cdb4db", "#fff1f5", "#ffafcc"];
      for (let x = 40; x < CONFIG.WORLD_WIDTH - 40; x += 48 + ((x * 19) % 42)) {
        this.flowers.push({
          x,
          color: flowerColors[x % flowerColors.length],
          tall: x % 3 === 0,
        });
      }

      // Cozy warm pixel lamp posts along the trail
      for (let x = 520; x < CONFIG.WORLD_WIDTH - 200; x += 740) {
        this.lanterns.push({ x });
      }
    }

    drawBackground(ctx, cameraX, viewW, viewH, time, groundH = CONFIG.GROUND_HEIGHT, opts = {}) {
      const groundY = viewH - groundH;
      const theme = this.getTheme();

      // 1. Sky Gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
      skyGrad.addColorStop(0.0, theme.sky[0]);
      skyGrad.addColorStop(0.32, theme.sky[1]);
      skyGrad.addColorStop(0.65, theme.sky[2]);
      skyGrad.addColorStop(0.88, theme.sky[3]);
      skyGrad.addColorStop(1.0, theme.sky[4]);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, viewW, groundY);

      // 2. Twinkling Pixel Stars (sunset & evening)
      if (theme.starAlpha > 0) {
        const maxStarY = theme.id === "evening" ? groundY * 0.72 : groundY * 0.58;
        for (let i = 0; i < this.stars.length; i++) {
          const s = this.stars[i];
          const sx = ((s.x - cameraX * 0.06) % (viewW + 80) + (viewW + 80)) % (viewW + 80) - 40;
          if (s.y > maxStarY) continue;
          const twinkle = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 2.4 + s.phase))) * theme.starAlpha;
          ctx.fillStyle = `rgba(255, 248, 232, ${twinkle.toFixed(2)})`;
          ctx.fillRect(Math.round(sx), Math.round(s.y), s.size, s.size);
        }
      }

      // 3. Celestial Body (Morning Sun, Sunset Horizon Sun, or Evening Crescent Moon)
      this._drawCelestial(ctx, cameraX, viewW, groundY, theme);

      // 4. Pixel Clouds (parallax 0.14 + gentle drift)
      const cloudSpan = 3800;
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        const cx = ((c.x + time * c.speed - cameraX * 0.14) % cloudSpan + cloudSpan) % cloudSpan - 180;
        if (cx < -160 || cx > viewW + 160) continue;
        this._drawPixelCloud(ctx, Math.round(cx), Math.round(c.y), c.scale, theme);
      }

      // 5. Distant Mountains (parallax 0.22)
      this._drawHillLayer(ctx, cameraX * 0.22, viewW, groundY, {
        color: theme.farHill.color,
        highlight: theme.farHill.highlight,
        amplitude: 68,
        baseOffset: 76,
        freq: 0.0045,
        step: 16,
      });

      // 6. Mid Rolling Hills (parallax 0.42)
      this._drawHillLayer(ctx, cameraX * 0.42, viewW, groundY, {
        color: theme.midHill.color,
        highlight: theme.midHill.highlight,
        amplitude: 42,
        baseOffset: 38,
        freq: 0.0075,
        step: 12,
      });

      // 7. Foreground-adjacent Trees & Lanterns (skipped in clean cutscene backdrop mode!)
      if (!opts.noProps) {
        for (let i = 0; i < this.trees.length; i++) {
          const t = this.trees[i];
          const sx = t.x - cameraX;
          if (sx < -120 || sx > viewW + 120) continue;
          this._drawPixelTree(ctx, Math.round(sx), groundY, t.height, t.isSakura, theme);
        }

        for (let i = 0; i < this.lanterns.length; i++) {
          const l = this.lanterns[i];
          const sx = l.x - cameraX;
          if (sx < -60 || sx > viewW + 60) continue;
          this._drawLampPost(ctx, Math.round(sx), groundY, time + i, theme);
        }
      }
    }

    _drawCelestial(ctx, cameraX, viewW, groundY, theme) {
      if (theme.celestial === "sun_high") {
        // Bright warm morning sun high in the sky
        const sx = Math.round(viewW * 0.78 - cameraX * 0.025);
        const sy = Math.round(Math.max(105, groundY * 0.28));
        ctx.fillStyle = "rgba(255, 245, 190, 0.22)";
        ctx.beginPath();
        ctx.arc(sx, sy, 74, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 248, 204, 0.42)";
        ctx.beginPath();
        ctx.arc(sx, sy, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff9d6";
        ctx.beginPath();
        ctx.arc(sx, sy, 30, 0, Math.PI * 2);
        ctx.fill();
      } else if (theme.celestial === "moon") {
        // Glowing crescent moon in the starry evening sky
        const mx = Math.round(viewW * 0.76 - cameraX * 0.025);
        const my = Math.round(Math.max(115, groundY * 0.3));
        ctx.fillStyle = "rgba(196, 214, 255, 0.14)";
        ctx.beginPath();
        ctx.arc(mx, my, 68, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(222, 232, 255, 0.24)";
        ctx.beginPath();
        ctx.arc(mx, my, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f4f7ff";
        ctx.beginPath();
        ctx.arc(mx, my, 27, 0, Math.PI * 2);
        ctx.fill();
        // Cut out crescent bite using matching night sky color
        ctx.fillStyle = theme.sky[1];
        ctx.beginPath();
        ctx.arc(mx + 11, my - 6, 22, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Classic low golden sunset sun on the horizon
        const sunX = Math.round(viewW * 0.72 - cameraX * 0.03);
        const sunY = Math.round(groundY - 120);
        ctx.fillStyle = "rgba(255, 214, 165, 0.16)";
        ctx.beginPath();
        ctx.arc(sunX, sunY, 82, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 232, 189, 0.32)";
        ctx.beginPath();
        ctx.arc(sunX, sunY, 54, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff1c9";
        ctx.beginPath();
        ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawPixelCloud(ctx, x, y, scale, theme) {
      const p = Math.round(8 * scale);
      ctx.fillStyle = theme.cloudFill;
      ctx.fillRect(x + p, y, p * 5, p * 2);
      ctx.fillRect(x, y + p, p * 7, p * 2);
      ctx.fillRect(x + p * 2, y - p, p * 3, p);
      ctx.fillStyle = theme.cloudTop;
      ctx.fillRect(x + p * 2, y - p, p * 3, Math.max(3, Math.round(p * 0.5)));
      ctx.fillRect(x + p, y, p * 5, Math.max(3, Math.round(p * 0.5)));
    }

    _drawHillLayer(ctx, scrollX, viewW, groundY, opts) {
      const { color, highlight, amplitude, baseOffset, freq, step } = opts;
      ctx.fillStyle = color;
      for (let sx = -step; sx <= viewW + step; sx += step) {
        const wx = sx + scrollX;
        const h =
          baseOffset +
          Math.sin(wx * freq) * amplitude +
          Math.cos(wx * freq * 2.1 + 1.4) * (amplitude * 0.35);
        const topY = Math.round(groundY - h);
        ctx.fillRect(sx, topY, step + 1, groundY - topY + 2);
        ctx.fillStyle = highlight;
        ctx.fillRect(sx, topY, step + 1, 4);
        ctx.fillStyle = color;
      }
    }

    _drawPixelTree(ctx, x, groundY, h, isSakura, theme) {
      ctx.fillStyle = theme.trunk.dark;
      ctx.fillRect(x - 8, groundY - h * 0.55, 16, h * 0.55);
      ctx.fillStyle = theme.trunk.light;
      ctx.fillRect(x - 4, groundY - h * 0.55, 5, h * 0.55);

      const pal = isSakura ? theme.sakura : theme.pine;
      const cy = Math.round(groundY - h * 0.62);
      ctx.fillStyle = pal.dark;
      ctx.fillRect(x - 36, cy - 22, 72, 36);
      ctx.fillRect(x - 26, cy - 42, 52, 26);

      ctx.fillStyle = pal.mid;
      ctx.fillRect(x - 32, cy - 26, 64, 28);
      ctx.fillRect(x - 22, cy - 46, 44, 24);

      ctx.fillStyle = pal.light;
      ctx.fillRect(x - 24, cy - 42, 34, 12);
      ctx.fillRect(x - 30, cy - 22, 20, 8);
    }

    _drawLampPost(ctx, x, groundY, t, theme) {
      ctx.fillStyle = "#2b1d3d";
      ctx.fillRect(x - 3, groundY - 124, 6, 124);
      ctx.fillRect(x - 8, groundY - 10, 16, 10);
      ctx.fillRect(x - 9, groundY - 126, 18, 5);

      // Lantern head (warm glow in sunset/evening, glass pane in morning)
      ctx.fillStyle = theme.lampLit ? "#ffd166" : "#d8eef8";
      ctx.fillRect(x - 6, groundY - 140, 12, 14);
      ctx.fillStyle = "#2b1d3d";
      ctx.fillRect(x - 8, groundY - 144, 16, 4);

      if (theme.lampLit) {
        const glow = theme.lampGlow + 0.08 * Math.sin(t * 4);
        ctx.save();
        ctx.fillStyle = `rgba(255, 214, 122, ${glow.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, groundY - 133, theme.id === "evening" ? 44 : 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawGround(ctx, cameraX, viewW, viewH, groundH = CONFIG.GROUND_HEIGHT) {
      const groundY = viewH - groundH;
      const tileSize = 32;
      const theme = this.getTheme();

      ctx.fillStyle = theme.groundSoil;
      ctx.fillRect(0, groundY, viewW, groundH);

      const startTile = Math.floor(cameraX / tileSize) - 1;
      const endTile = startTile + Math.ceil(viewW / tileSize) + 3;

      for (let t = startTile; t <= endTile; t++) {
        const sx = Math.round(t * tileSize - cameraX);
        const alt = ((t % 2) + 2) % 2 === 0;

        ctx.fillStyle = alt ? theme.grassA : theme.grassB;
        ctx.fillRect(sx, groundY, tileSize, 14);
        ctx.fillStyle = alt ? theme.grassTopA : theme.grassTopB;
        ctx.fillRect(sx, groundY, tileSize, 5);

        ctx.fillStyle = theme.grassNotch;
        ctx.fillRect(sx + 6, groundY + 14, 8, 4);
        ctx.fillRect(sx + 20, groundY + 14, 6, 6);

        ctx.fillStyle = alt ? theme.stoneA : theme.stoneB;
        ctx.fillRect(sx + 2, groundY + 22, tileSize - 4, 18);
        ctx.fillStyle = theme.stoneTop;
        ctx.fillRect(sx + 4, groundY + 24, tileSize - 10, 4);

        ctx.fillStyle = alt ? theme.stoneDeepA : theme.stoneDeepB;
        ctx.fillRect(sx + 8, groundY + 46, tileSize - 6, 16);
      }

      for (let i = 0; i < this.flowers.length; i++) {
        const f = this.flowers[i];
        const sx = Math.round(f.x - cameraX);
        if (sx < -12 || sx > viewW + 12) continue;
        const stemH = f.tall ? 10 : 6;
        ctx.fillStyle = theme.stemColor;
        ctx.fillRect(sx, groundY - stemH, 2, stemH);
        ctx.fillStyle = f.color;
        ctx.fillRect(sx - 2, groundY - stemH - 3, 6, 4);
        ctx.fillStyle = "#fff8d6";
        ctx.fillRect(sx, groundY - stemH - 2, 2, 2);
      }
    }
  }

  PW.WorldRenderer = WorldRenderer;
  PW.TIME_THEMES = TIME_THEMES;
})(window.PixelWorld);
