/**
 * ============================================================================
 *  WORLD.JS — Romantic Pastel Sunset Parallax Background & Pixel Ground Tiles
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  class WorldRenderer {
    constructor() {
      this.stars = [];
      this.clouds = [];
      this.trees = [];
      this.flowers = [];
      this.lanterns = [];
      this._generateScenery();
    }

    _generateScenery() {
      // Twinkling twilight stars in upper sky
      for (let i = 0; i < 65; i++) {
        this.stars.push({
          x: Math.random() * 1600,
          y: 16 + Math.random() * 190,
          size: i % 4 === 0 ? 3 : 2,
          phase: Math.random() * Math.PI * 2,
        });
      }

      // Soft pastel pixel clouds
      for (let i = 0; i < 16; i++) {
        this.clouds.push({
          x: i * 240 + Math.random() * 110,
          y: 44 + (i % 4) * 34 + Math.random() * 12,
          scale: 0.8 + (i % 3) * 0.35,
          speed: 4 + (i % 3) * 2.5,
        });
      }

      // Midground sakura & cozy twilight trees across the world
      for (let x = 90; x < CONFIG.WORLD_WIDTH - 80; x += 190 + Math.floor((x * 37) % 110)) {
        // Keep space clear right behind section signposts
        const nearLandmark = (window.SITE_CONTENT?.sections || []).some(
          (s) => Math.abs(s.worldX - x) < 115
        );
        if (nearLandmark) continue;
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

    drawBackground(ctx, cameraX, viewW, viewH, time) {
      const groundY = viewH - CONFIG.GROUND_HEIGHT;

      // 1. Romantic Sunset-to-Twilight Gradient Sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
      skyGrad.addColorStop(0.0, "#241942");
      skyGrad.addColorStop(0.32, "#4a2c6b");
      skyGrad.addColorStop(0.65, "#9c4d7e");
      skyGrad.addColorStop(0.88, "#f28482");
      skyGrad.addColorStop(1.0, "#ffd6a5");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, viewW, groundY);

      // 2. Twinkling Pixel Stars (parallax 0.06)
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const sx = ((s.x - cameraX * 0.06) % (viewW + 80) + (viewW + 80)) % (viewW + 80) - 40;
        if (s.y > groundY * 0.58) continue;
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 2.4 + s.phase));
        ctx.fillStyle = `rgba(255, 245, 224, ${twinkle.toFixed(2)})`;
        ctx.fillRect(Math.round(sx), Math.round(s.y), s.size, s.size);
      }

      // 3. Pixel Sun / Moon Glow on the Horizon (parallax 0.03)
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

      // 4. Pastel Pixel Clouds (parallax 0.14 + gentle drift)
      const cloudSpan = 3800;
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        const cx = ((c.x + time * c.speed - cameraX * 0.14) % cloudSpan + cloudSpan) % cloudSpan - 180;
        if (cx < -160 || cx > viewW + 160) continue;
        this._drawPixelCloud(ctx, Math.round(cx), Math.round(c.y), c.scale);
      }

      // 5. Distant Mountains (parallax 0.22)
      this._drawHillLayer(ctx, cameraX * 0.22, viewW, groundY, {
        color: "#43285c",
        highlight: "#5e387a",
        amplitude: 68,
        baseOffset: 76,
        freq: 0.0045,
        step: 16,
      });

      // 6. Mid Rolling Hills (parallax 0.42)
      this._drawHillLayer(ctx, cameraX * 0.42, viewW, groundY, {
        color: "#35214d",
        highlight: "#4c2f69",
        amplitude: 42,
        baseOffset: 38,
        freq: 0.0075,
        step: 12,
      });

      // 7. Foreground-adjacent Trees & Lanterns (parallax 1.0, behind characters)
      for (let i = 0; i < this.trees.length; i++) {
        const t = this.trees[i];
        const sx = t.x - cameraX;
        if (sx < -120 || sx > viewW + 120) continue;
        this._drawPixelTree(ctx, Math.round(sx), groundY, t.height, t.isSakura);
      }

      for (let i = 0; i < this.lanterns.length; i++) {
        const l = this.lanterns[i];
        const sx = l.x - cameraX;
        if (sx < -60 || sx > viewW + 60) continue;
        this._drawLampPost(ctx, Math.round(sx), groundY, time + i);
      }
    }

    _drawPixelCloud(ctx, x, y, scale) {
      const p = Math.round(8 * scale);
      ctx.fillStyle = "rgba(255, 214, 224, 0.72)";
      ctx.fillRect(x + p, y, p * 5, p * 2);
      ctx.fillRect(x, y + p, p * 7, p * 2);
      ctx.fillRect(x + p * 2, y - p, p * 3, p);
      ctx.fillStyle = "rgba(255, 240, 245, 0.85)";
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
        // Crisp pixel rim highlight
        ctx.fillStyle = highlight;
        ctx.fillRect(sx, topY, step + 1, 4);
        ctx.fillStyle = color;
      }
    }

    _drawPixelTree(ctx, x, groundY, h, isSakura) {
      // Trunk
      ctx.fillStyle = "#3b2333";
      ctx.fillRect(x - 8, groundY - h * 0.55, 16, h * 0.55);
      ctx.fillStyle = "#523246";
      ctx.fillRect(x - 4, groundY - h * 0.55, 5, h * 0.55);

      // Canopy blocks
      const dark = isSakura ? "#b54872" : "#24474e";
      const mid = isSakura ? "#f08cae" : "#35686b";
      const light = isSakura ? "#ffc8dd" : "#568f87";

      const cy = Math.round(groundY - h * 0.62);
      ctx.fillStyle = dark;
      ctx.fillRect(x - 36, cy - 22, 72, 36);
      ctx.fillRect(x - 26, cy - 42, 52, 26);

      ctx.fillStyle = mid;
      ctx.fillRect(x - 32, cy - 26, 64, 28);
      ctx.fillRect(x - 22, cy - 46, 44, 24);

      ctx.fillStyle = light;
      ctx.fillRect(x - 24, cy - 42, 34, 12);
      ctx.fillRect(x - 30, cy - 22, 20, 8);
    }

    _drawLampPost(ctx, x, groundY, t) {
      // Post
      ctx.fillStyle = "#2b1d3d";
      ctx.fillRect(x - 3, groundY - 124, 6, 124);
      ctx.fillRect(x - 8, groundY - 10, 16, 10);
      ctx.fillRect(x - 9, groundY - 126, 18, 5);

      // Lantern head
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(x - 6, groundY - 140, 12, 14);
      ctx.fillStyle = "#2b1d3d";
      ctx.fillRect(x - 8, groundY - 144, 16, 4);

      // Warm flickering halo
      const glow = 0.2 + 0.08 * Math.sin(t * 4);
      ctx.save();
      ctx.fillStyle = `rgba(255, 214, 122, ${glow.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, groundY - 133, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawGround(ctx, cameraX, viewW, viewH) {
      const groundY = viewH - CONFIG.GROUND_HEIGHT;
      const tileSize = 32;

      // Deep soil base
      ctx.fillStyle = "#2b1c36";
      ctx.fillRect(0, groundY, viewW, CONFIG.GROUND_HEIGHT);

      // Cobblestone / pixel soil blocks
      const startTile = Math.floor(cameraX / tileSize) - 1;
      const endTile = startTile + Math.ceil(viewW / tileSize) + 3;

      for (let t = startTile; t <= endTile; t++) {
        const sx = Math.round(t * tileSize - cameraX);
        const alt = ((t % 2) + 2) % 2 === 0;

        // Top lush pixel grass strip (sunset-lit lavender-teal grass)
        ctx.fillStyle = alt ? "#4e8075" : "#447369";
        ctx.fillRect(sx, groundY, tileSize, 14);
        ctx.fillStyle = alt ? "#74ad9b" : "#649c8b";
        ctx.fillRect(sx, groundY, tileSize, 5);

        // Overhanging pixel grass notches
        ctx.fillStyle = "#375e56";
        ctx.fillRect(sx + 6, groundY + 14, 8, 4);
        ctx.fillRect(sx + 20, groundY + 14, 6, 6);

        // Warm footpath stones underneath
        ctx.fillStyle = alt ? "#3f2a4d" : "#372445";
        ctx.fillRect(sx + 2, groundY + 22, tileSize - 4, 18);
        ctx.fillStyle = "#4d355e";
        ctx.fillRect(sx + 4, groundY + 24, tileSize - 10, 4);

        ctx.fillStyle = alt ? "#311f3d" : "#3b274a";
        ctx.fillRect(sx + 8, groundY + 46, tileSize - 6, 16);
      }

      // Little pixel flowers along the path edge
      for (let i = 0; i < this.flowers.length; i++) {
        const f = this.flowers[i];
        const sx = Math.round(f.x - cameraX);
        if (sx < -12 || sx > viewW + 12) continue;
        const stemH = f.tall ? 10 : 6;
        ctx.fillStyle = "#5d9984";
        ctx.fillRect(sx, groundY - stemH, 2, stemH);
        ctx.fillStyle = f.color;
        ctx.fillRect(sx - 2, groundY - stemH - 3, 6, 4);
        ctx.fillStyle = "#fff8d6";
        ctx.fillRect(sx, groundY - stemH - 2, 2, 2);
      }
    }
  }

  PW.WorldRenderer = WorldRenderer;
})(window.PixelWorld);
