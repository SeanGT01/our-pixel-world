/**
 * ============================================================================
 *  SKYMAGIC.JS — Living World Weather, Shooting Stars, Sky Lanterns & Fireworks
 * ============================================================================
 *  - Weather modes: "clear" | "petals" | "rain" | "stars"
 *  - Interactive Shooting Stars (click/tap one to make a wish!)
 *  - Tangled-style floating Sky Lanterns + in-world Lantern Launch Pier (x=2760)
 *  - Pixel Heart-Shaped Fireworks bursts across the sky!
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  const WEATHER_MODES = [
    { id: "clear", label: "✨ Clear" },
    { id: "petals", label: "🌸 Petals" },
    { id: "rain", label: "🌧 Rain" },
    { id: "stars", label: "🌠 Stars" },
  ];

  // Classic 7x6 pixel heart offsets for heart-shaped firework bursts
  const HEART_OFFSETS = [
    [-2, -2], [-1, -2], [1, -2], [2, -2],
    [-3, -1], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [3, -1],
    [-3, 0], [-2, 0], [2, 0], [3, 0],
    [-2, 1], [2, 1],
    [-1, 2], [1, 2],
    [0, 3],
  ];

  const WISH_MESSAGES = [
    "🌠 Wish upon a star! Forever with you, Bebe ♥",
    "✨ Starlight wish made! May all our dreams come true ♥",
    "🌠 You're already my favorite wish come true ♥",
    "✨ Wish granted! Endless happy days together ♥",
  ];

  class SkyMagicSystem {
    constructor(audio, particles, content, initialWeather = "clear") {
      this.audio = audio;
      this.particles = particles;
      this.content = content || {};
      this.weather = WEATHER_MODES.some((w) => w.id === initialWeather) ? initialWeather : "clear";

      this.lanternPierX = CONFIG.LANTERN_PIER_X || 2760;
      this.lanternCooldown = 0;

      // Active sky effects
      this.rainDrops = [];
      this.rainSplashes = [];
      this.breezePetals = [];
      this.shootingStars = [];
      this.skyLanterns = [];
      this.fireworkRockets = [];
      this.fireworkSparks = [];
      this.shootingStarTimer = 3.5;
      this._lastViewW = 0;
      this._lastGroundY = 0;
      this._activeRainCount = 85;
      this._activePetalCount = 60;

      this._seedWeatherPools();
    }

    _seedWeatherPools() {
      for (let i = 0; i < 115; i++) {
        this.rainDrops.push({
          x: Math.random() * 1600,
          y: Math.random() * 700,
          len: 8 + Math.random() * 7,
          speed: 440 + Math.random() * 140,
        });
      }
      const petalColors = ["#ffb3c6", "#ffc8dd", "#ffe5ec", "#ff8fab", "#fff0f5"];
      for (let i = 0; i < 85; i++) {
        this.breezePetals.push({
          x: Math.random() * 1600,
          y: Math.random() * 680,
          vx: -55 - Math.random() * 48,
          vy: 28 + Math.random() * 34,
          phase: Math.random() * Math.PI * 2,
          size: 3 + Math.floor(Math.random() * 3),
          color: petalColors[i % petalColors.length],
        });
      }
    }

    /** Keep rain & petal density and spawn area proportional to phone/tablet/desktop viewport! */
    _syncWeatherViewport(viewW, groundY) {
      const w = Math.max(240, viewW || 800);
      const h = Math.max(180, groundY || 420);
      const targetRain = Math.max(28, Math.min(this.rainDrops.length, Math.round(w * 0.082)));
      const targetPetals = Math.max(22, Math.min(this.breezePetals.length, Math.round(w * 0.058)));
      this._activeRainCount = targetRain;
      this._activePetalCount = targetPetals;

      // On first frame, orientation change, or zoom switch, redistribute cleanly across visible sky
      if (Math.abs(w - this._lastViewW) > 36 || Math.abs(h - this._lastGroundY) > 36) {
        this._lastViewW = w;
        this._lastGroundY = h;
        for (let i = 0; i < this.rainDrops.length; i++) {
          this.rainDrops[i].x = Math.random() * (w + 90);
          this.rainDrops[i].y = Math.random() * h;
        }
        for (let i = 0; i < this.breezePetals.length; i++) {
          this.breezePetals[i].x = Math.random() * (w + 100);
          this.breezePetals[i].y = Math.random() * h;
        }
      }
    }

    getWeatherMeta() {
      return WEATHER_MODES.find((w) => w.id === this.weather) || WEATHER_MODES[0];
    }

    cycleWeather() {
      const idx = WEATHER_MODES.findIndex((w) => w.id === this.weather);
      const next = WEATHER_MODES[(idx + 1) % WEATHER_MODES.length];
      this.weather = next.id;
      if (this.weather === "stars") {
        this.shootingStarTimer = 0.35;
      }
      return next;
    }

    isNearLanternPier(playerX) {
      return Math.abs(playerX - this.lanternPierX) <= 104;
    }

    /** Release 1 or more warm glowing Tangled-style floating sky lanterns */
    releaseSkyLanterns(worldX, groundY, count = 1) {
      for (let i = 0; i < count; i++) {
        this.skyLanterns.push({
          x: worldX + (Math.random() - 0.5) * (count > 1 ? 260 : 32),
          y: groundY - 68 - Math.random() * (count > 1 ? 60 : 12),
          vy: -(22 + Math.random() * 16),
          swayPhase: Math.random() * Math.PI * 2,
          swayAmp: 12 + Math.random() * 14,
          size: 12 + Math.floor(Math.random() * 6),
          life: 16 + Math.random() * 8,
          maxLife: 24,
        });
      }
    }

    interactLanternPier(groundY) {
      if (this.lanternCooldown > 0) return false;
      this.lanternCooldown = 0.65;
      this.releaseSkyLanterns(this.lanternPierX, groundY, 3);
      this.launchHeartFirework(this.lanternPierX + (Math.random() - 0.5) * 140, groundY);
      this.audio?.playOpen?.();
      this.particles?.spawnSparkles?.(this.lanternPierX, groundY - 90, 10, "#ffd166");
      this.particles?.spawnFloatingText?.(
        this.lanternPierX,
        groundY - 165,
        "🏮 Sky lantern released! Make a wish ♥",
        "#ffe599"
      );
      return true;
    }

    /** Launch a firework rocket that explodes into a pixel heart in the sky! */
    launchHeartFirework(worldX, groundY) {
      const palettes = [
        ["#ff4d7d", "#ffb3c6", "#fff0f5"],
        ["#ffd166", "#ff9ebb", "#fff8d6"],
        ["#c77dff", "#ff8fab", "#e0fbff"],
        ["#ff7597", "#ffd166", "#ffffff"],
      ];
      this.fireworkRockets.push({
        x: worldX,
        y: groundY - 40,
        vx: (Math.random() - 0.5) * 40,
        vy: -(320 + Math.random() * 90),
        targetY: Math.max(46, Math.min(groundY - 120, groundY * (0.18 + Math.random() * 0.24))),
        palette: palettes[Math.floor(Math.random() * palettes.length)],
      });
    }

    /** Trigger a grand celebration of sky lanterns & heart fireworks around worldX */
    triggerGrandFinale(worldX, groundY) {
      this.releaseSkyLanterns(worldX, groundY, 12);
      for (let i = 0; i < 6; i++) {
        window.setTimeout(() => {
          this.launchHeartFirework(worldX + (Math.random() - 0.5) * 420, groundY);
        }, i * 320);
      }
    }

    _spawnShootingStar(viewW, groundY) {
      const startX = viewW * (0.16 + Math.random() * 0.68);
      const minY = viewW < 560 ? 64 : 30;
      const bandH = Math.max(48, groundY * 0.34 - minY);
      const startY = minY + Math.random() * bandH;
      const dir = Math.random() < 0.65 ? -1 : 1;
      const speedScale = viewW < 520 ? 0.78 : 1.0;
      this.shootingStars.push({
        x: startX,
        y: startY,
        vx: dir * (280 + Math.random() * 140) * speedScale,
        vy: (80 + Math.random() * 60) * speedScale,
        life: 1.65,
        maxLife: 1.65,
        wished: false,
      });
    }

    /** Tap/click near a shooting star in screen coordinates to make a wish! */
    tryWishOnStar(screenX, screenY, cameraX) {
      const hitRadius = (this._lastViewW || 800) < 760 ? 64 : 48;
      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const s = this.shootingStars[i];
        if (s.wished) continue;
        const dx = screenX - s.x;
        const dy = screenY - s.y;
        if (dx * dx + dy * dy <= hitRadius * hitRadius) {
          s.wished = true;
          s.life = 0.05;
          const worldX = s.x + cameraX;
          this.audio?.playCure?.();
          this.particles?.spawnSparkles?.(worldX, s.y, 18, "#ffd166");
          this.particles?.spawnHearts?.(worldX, s.y, 6, false);
          const msg = WISH_MESSAGES[Math.floor(Math.random() * WISH_MESSAGES.length)];
          this.particles?.spawnFloatingText?.(worldX, Math.max(64, s.y + 18), msg, "#fff3b0");
          return true;
        }
      }
      return false;
    }

    update(dt, viewW, groundY, timeOfDay) {
      this._syncWeatherViewport(viewW, groundY);
      if (this.lanternCooldown > 0) {
        this.lanternCooldown = Math.max(0, this.lanternCooldown - dt);
      }

      const compact = viewW < 560 || groundY < 380;
      const speedScale = compact ? 0.84 : 1.0;

      // 1. Weather: Cozy Rain (count & respawn bounds scale cleanly with viewport!)
      if (this.weather === "rain") {
        const rainCount = this._activeRainCount;
        for (let i = 0; i < rainCount; i++) {
          const d = this.rainDrops[i];
          d.x -= 62 * speedScale * dt;
          d.y += d.speed * speedScale * dt;
          if (d.y >= groundY) {
            if (Math.random() < (compact ? 0.28 : 0.38)) {
              this.rainSplashes.push({ x: d.x, y: groundY, life: 0.24, maxLife: 0.24 });
            }
            d.y = -Math.random() * 70;
            d.x = Math.random() * (viewW + 90);
          }
          if (d.x < -30) d.x = viewW + 20;
        }
      }
      for (let i = this.rainSplashes.length - 1; i >= 0; i--) {
        this.rainSplashes[i].life -= dt;
        if (this.rainSplashes[i].life <= 0) this.rainSplashes.splice(i, 1);
      }

      // 2. Weather: Sakura Petal Breeze (wrap horizontally so petals fall all the way to ground level on narrow phones!)
      if (this.weather === "petals") {
        const petalCount = this._activePetalCount;
        for (let i = 0; i < petalCount; i++) {
          const p = this.breezePetals[i];
          p.phase += dt * 3.4;
          p.x += (p.vx + Math.sin(p.phase) * 18) * speedScale * dt;
          p.y += p.vy * speedScale * dt;
          if (p.x < -20) {
            p.x = viewW + 18;
          }
          if (p.y > groundY + 6) {
            p.x = Math.random() * (viewW + 40);
            p.y = -10 - Math.random() * 50;
          }
        }
      }

      // 3. Shooting Stars (frequent in "stars" mode, occasional surprise during Sunset/Evening!)
      const allowStars = this.weather === "stars" || timeOfDay === "evening" || timeOfDay === "sunset";
      if (allowStars) {
        this.shootingStarTimer -= dt;
        if (this.shootingStarTimer <= 0) {
          this._spawnShootingStar(viewW, groundY);
          this.shootingStarTimer =
            this.weather === "stars" ? 1.4 + Math.random() * 1.8 : 9.5 + Math.random() * 8.0;
        }
      }
      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const s = this.shootingStars[i];
        s.life -= dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.life <= 0 || s.x < -80 || s.x > viewW + 80 || s.y > groundY) {
          this.shootingStars.splice(i, 1);
        }
      }

      // 4. Floating Sky Lanterns
      for (let i = this.skyLanterns.length - 1; i >= 0; i--) {
        const l = this.skyLanterns[i];
        l.life -= dt;
        l.swayPhase += dt * 1.6;
        l.y += l.vy * dt;
        l.x += Math.sin(l.swayPhase) * l.swayAmp * dt;
        if (l.life <= 0 || l.y < -60) {
          this.skyLanterns.splice(i, 1);
        }
      }

      // 5. Heart Fireworks Rockets & Sparks
      for (let i = this.fireworkRockets.length - 1; i >= 0; i--) {
        const r = this.fireworkRockets[i];
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 120 * dt;
        if (r.y <= r.targetY || r.vy >= -20) {
          this._explodeHeartFirework(r);
          this.fireworkRockets.splice(i, 1);
        }
      }
      for (let i = this.fireworkSparks.length - 1; i >= 0; i--) {
        const sp = this.fireworkSparks[i];
        sp.life -= dt;
        if (sp.life <= 0) {
          this.fireworkSparks.splice(i, 1);
          continue;
        }
        sp.vx *= 0.965;
        sp.vy = sp.vy * 0.965 + 48 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
      }
    }

    _explodeHeartFirework(rocket) {
      this.audio?.playFirework?.();
      for (let i = 0; i < HEART_OFFSETS.length; i++) {
        const [ox, oy] = HEART_OFFSETS[i];
        const speed = 28 + Math.random() * 8;
        this.fireworkSparks.push({
          x: rocket.x,
          y: rocket.y,
          vx: ox * speed + (Math.random() - 0.5) * 10,
          vy: oy * speed + (Math.random() - 0.5) * 10,
          color: rocket.palette[i % rocket.palette.length],
          size: 4,
          life: 1.25 + Math.random() * 0.4,
          maxLife: 1.65,
        });
      }
      // Extra outer shimmer dust
      for (let j = 0; j < 10; j++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 65;
        this.fireworkSparks.push({
          x: rocket.x,
          y: rocket.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          color: "#fff8d6",
          size: 3,
          life: 0.75 + Math.random() * 0.35,
          maxLife: 1.1,
        });
      }
    }

    /** Draw background sky effects (shooting stars, sky lanterns, heart fireworks) */
    drawSkyLayer(ctx, cameraX, viewW, time) {
      // Shooting Stars (screen space so they streak cleanly across the sky)
      for (let i = 0; i < this.shootingStars.length; i++) {
        const s = this.shootingStars[i];
        const alpha = Math.min(1, s.life / 0.45);
        ctx.save();
        ctx.globalAlpha = alpha;
        // Glowing tail
        const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 0.22, s.y - s.vy * 0.22);
        grad.addColorStop(0, "rgba(255, 250, 210, 0.98)");
        grad.addColorStop(0.45, "rgba(255, 195, 224, 0.65)");
        grad.addColorStop(1, "rgba(255, 195, 224, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.22, s.y - s.vy * 0.22);
        ctx.stroke();

        // Crisp twinkling pixel star head
        ctx.fillStyle = "#fffbe6";
        ctx.fillRect(Math.round(s.x - 3), Math.round(s.y - 3), 6, 6);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(Math.round(s.x - 5), Math.round(s.y - 1), 10, 2);
        ctx.fillRect(Math.round(s.x - 1), Math.round(s.y - 5), 2, 10);
        ctx.restore();
      }

      // Floating Sky Lanterns (world space)
      for (let i = 0; i < this.skyLanterns.length; i++) {
        const l = this.skyLanterns[i];
        const sx = Math.round(l.x - cameraX);
        if (sx < -40 || sx > viewW + 40) continue;
        const alpha = Math.min(1, l.life / 2.5);
        const w = l.size;
        const h = Math.round(l.size * 1.25);

        ctx.save();
        ctx.globalAlpha = alpha;
        // Soft warm lantern halo
        const glow = ctx.createRadialGradient(sx, l.y, 2, sx, l.y, w * 2.2);
        glow.addColorStop(0, "rgba(255, 208, 102, 0.45)");
        glow.addColorStop(1, "rgba(255, 145, 77, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, l.y, w * 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Pixel paper lantern body
        ctx.fillStyle = "#ff9f1c";
        ctx.fillRect(Math.round(sx - w / 2), Math.round(l.y - h / 2), w, h);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(Math.round(sx - w / 2 + 2), Math.round(l.y - h / 2 + 2), w - 4, h - 5);
        ctx.fillStyle = "#fff8d6";
        ctx.fillRect(Math.round(sx - 2), Math.round(l.y + h / 2 - 5), 4, 3);
        ctx.restore();
      }

      // Firework Rockets
      for (let i = 0; i < this.fireworkRockets.length; i++) {
        const r = this.fireworkRockets[i];
        const sx = Math.round(r.x - cameraX);
        if (sx < -20 || sx > viewW + 20) continue;
        ctx.fillStyle = "#fff3b0";
        ctx.fillRect(sx - 2, Math.round(r.y - 4), 4, 8);
      }

      // Heart Firework Sparks
      for (let i = 0; i < this.fireworkSparks.length; i++) {
        const sp = this.fireworkSparks[i];
        const sx = Math.round(sp.x - cameraX);
        if (sx < -20 || sx > viewW + 20) continue;
        const alpha = Math.max(0, Math.min(1, sp.life / (sp.maxLife * 0.55)));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.fillRect(sx - 2, Math.round(sp.y - 2), sp.size, sp.size);
        ctx.restore();
      }
    }

    /** Draw in-world Sky Lantern Release Pier (x=2760) */
    drawLanternPier(ctx, cameraX, viewW, groundY, time, showPrompt) {
      const sx = Math.round(this.lanternPierX - cameraX);
      if (sx < -160 || sx > viewW + 160) return;

      // Cozy pixel wooden lantern stand
      ctx.fillStyle = "#5c3b2e";
      ctx.fillRect(sx - 38, groundY - 96, 8, 96);
      ctx.fillRect(sx + 30, groundY - 96, 8, 96);
      ctx.fillRect(sx - 44, groundY - 102, 88, 8);
      // Small wooden shelf holding glowing lanterns ready to release
      ctx.fillStyle = "#7a4e3c";
      ctx.fillRect(sx - 34, groundY - 36, 68, 8);

      // Hanging glowing lanterns across top beam
      const spots = [-22, 0, 22];
      spots.forEach((ox, idx) => {
        const bob = Math.round(Math.sin(time * 2.8 + idx) * 2);
        const lx = sx + ox;
        const ly = groundY - 82 + bob;

        ctx.save();
        const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 24);
        g.addColorStop(0, "rgba(255, 209, 102, 0.36)");
        g.addColorStop(1, "rgba(255, 145, 77, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = "#3b2333";
        ctx.fillRect(lx - 1, groundY - 94, 2, 6 + bob);
        ctx.fillStyle = "#ff9f1c";
        ctx.fillRect(lx - 6, ly - 7, 12, 15);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(lx - 4, ly - 5, 8, 10);
        ctx.fillStyle = "#fff8d6";
        ctx.fillRect(lx - 2, ly + 1, 4, 3);
      });

      // Mini lantern resting on lower shelf
      ctx.fillStyle = "#ff9f1c";
      ctx.fillRect(sx - 7, groundY - 52, 14, 16);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(sx - 5, groundY - 50, 10, 11);

      if (showPrompt) {
        const bob = Math.sin(time * 4.5) * 3.5;
        const py = Math.round(groundY - 134 + bob);
        const label = "Press E / ♥  Release Sky Lantern 🏮";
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
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);

        const tipX = Math.max(bx + 12, Math.min(bx + bw - 12, sx));
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(tipX - 4, by + bh, 8, 4);
        ctx.fillRect(tipX - 2, by + bh + 4, 4, 3);

        ctx.fillStyle = "#fff5f8";
        ctx.fillText(label, clampedCx, by + 19);
        ctx.restore();
      }
    }

    /** Draw foreground weather overlay (rain streaks + splashes or lush petal breeze) */
    drawForegroundWeather(ctx) {
      const compact = (this._lastViewW || 800) < 560 || (this._lastGroundY || 450) < 380;
      if (this.weather === "rain") {
        const rainCount = this._activeRainCount;
        const lenScale = compact ? 0.8 : 1.0;
        ctx.save();
        ctx.strokeStyle = "rgba(186, 224, 255, 0.56)";
        ctx.lineWidth = compact ? 1.25 : 1.5;
        ctx.beginPath();
        for (let i = 0; i < rainCount; i++) {
          const d = this.rainDrops[i];
          ctx.moveTo(Math.round(d.x), Math.round(d.y));
          ctx.lineTo(Math.round(d.x - 2), Math.round(d.y + d.len * lenScale));
        }
        ctx.stroke();

        for (let i = 0; i < this.rainSplashes.length; i++) {
          const sp = this.rainSplashes[i];
          const u = 1 - sp.life / sp.maxLife;
          ctx.globalAlpha = Math.max(0, 1 - u) * 0.7;
          ctx.fillStyle = "#cdeeff";
          const spread = Math.round(u * (compact ? 5.5 : 7));
          ctx.fillRect(Math.round(sp.x - spread), Math.round(sp.y - 2), 2, 2);
          ctx.fillRect(Math.round(sp.x + spread), Math.round(sp.y - 2), 2, 2);
        }
        ctx.restore();
      } else if (this.weather === "petals") {
        const petalCount = this._activePetalCount;
        const sizeDelta = compact ? -1 : 0;
        ctx.save();
        for (let i = 0; i < petalCount; i++) {
          const p = this.breezePetals[i];
          const sz = Math.max(2, p.size + sizeDelta);
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), sz + 1, sz);
        }
        ctx.restore();
      }
    }
  }

  PW.SkyMagicSystem = SkyMagicSystem;
  PW.WEATHER_MODES = WEATHER_MODES;
})(window.PixelWorld);
