/**
 * ============================================================================
 *  SECTIONS.JS — 5 Interactive Pixel-Art Landmarks Along the World Path
 * ============================================================================
 *  Reads all section data from window.SITE_CONTENT.sections so text, dates,
 *  photos, letters, playlist, and surprise can be edited without touching code.
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  class SectionManager {
    constructor(content) {
      this.sections = (content.sections || []).map((s) => ({
        ...s,
        visited: false,
      }));
      this.surpriseOpened = false;
      // Preload & pre-decode crisp pixel jar sprite for the Quotes world landmark
      this.jarImg = new Image();
      this.jarImg.decoding = "async";
      this.jarImg.src = "assets/sprites/quote_jar.png?v=16";
      if (typeof this.jarImg.decode === "function") this.jarImg.decode().catch(() => {});

      // Preload up to 3 real gallery photos (pixel-art versions) for tiny Polaroid previews on the in-world trellis
      const gallerySec = this.sections.find((s) => s.id === "gallery" || s.theme === "gallery");
      const previewSources = (gallerySec?.photos || [])
        .map((p) => p && (p.pixelSrc || p.src))
        .filter(Boolean)
        .slice(0, 3);
      this.photoWallThumbs = previewSources.map((src) => {
        const img = new Image();
        img.decoding = "async";
        img.src = src;
        if (typeof img.decode === "function") img.decode().catch(() => {});
        return img;
      });
    }

    getNearestSection(playerX) {
      let best = null;
      let bestDist = Infinity;
      for (let i = 0; i < this.sections.length; i++) {
        const s = this.sections[i];
        if (s.id === "surprise" && this.surpriseOpened) continue;
        const d = Math.abs(playerX - s.worldX);
        if (d <= CONFIG.SECTION_INTERACT_RANGE && d < bestDist) {
          best = s;
          bestDist = d;
        }
      }
      return best;
    }

    getCurrentZoneName(playerX) {
      const chraMidX = ((CONFIG.CHRA_BOX_X || 840) + (CONFIG.CHRA_BULLETIN_X || 955)) * 0.5;
      if (Math.abs(playerX - chraMidX) < 145) {
        return "💌 CHRA Care Drop";
      }
      if (Math.abs(playerX - CONFIG.TAKOYAKI_X) < 175) {
        return "🐙 Takoyaki Stall";
      }
      if (Math.abs(playerX - CONFIG.TREAT_STAND_X) < 120) {
        return "🐟🦴 Pet Treat Stand";
      }
      if (Math.abs(playerX - CONFIG.ARCADE_X) < 85) {
        return "🕹️ Tulip Arcade";
      }
      if (Math.abs(playerX - (CONFIG.MEMORY_ARCADE_X || 2155)) < 85) {
        return "🃏 Memory Match";
      }
      if (Math.abs(playerX - CONFIG.LANTERN_PIER_X) < 165) {
        return "🏮 Lantern Pier";
      }
      if (Math.abs(playerX - CONFIG.SWING_X) < 175) {
        return "🌿 Fairy-Light Swing";
      }
      for (let i = 0; i < this.sections.length; i++) {
        const s = this.sections[i];
        if (Math.abs(playerX - s.worldX) < 260) {
          return `${s.icon} ${s.title}`;
        }
      }
      if (playerX < 580) return "🌸 Starting Meadow";
      return "✨ Sunset Trail";
    }

    markVisited(sectionId) {
      const sec = this.sections.find((s) => s.id === sectionId);
      if (sec && !sec.visited) {
        sec.visited = true;
        return true;
      }
      return false;
    }

    getVisitedCount() {
      return this.sections.filter((s) => s.visited).length;
    }

    setSurpriseOpened(opened) {
      this.surpriseOpened = Boolean(opened);
    }

    draw(ctx, cameraX, viewW, groundY, time, nearestSection) {
      for (let i = 0; i < this.sections.length; i++) {
        const sec = this.sections[i];
        const sx = Math.round(sec.worldX - cameraX);
        if (sx < -220 || sx > viewW + 220) continue;

        const isNear =
          nearestSection &&
          nearestSection.id === sec.id &&
          !(sec.id === "surprise" && this.surpriseOpened);
        this._drawLandmark(ctx, sec, sx, groundY, time, isNear);
        this._drawSignpost(ctx, sec, sx, groundY, isNear);

        if (isNear) {
          this._drawPromptBubble(ctx, sec, sx, groundY - 196, time, viewW);
        }
      }
    }

    _drawSignpost(ctx, sec, sx, groundY, isNear) {
      const postX = sx - 74;
      // Wooden post
      ctx.fillStyle = "#59372a";
      ctx.fillRect(postX - 4, groundY - 82, 8, 82);
      ctx.fillStyle = "#7a4e3c";
      ctx.fillRect(postX - 2, groundY - 82, 3, 82);

      // Auto-fit signboard width so long titles never overflow
      ctx.font = '700 12px "Pixelify Sans", sans-serif';
      const titleW = ctx.measureText(sec.title || "").width;
      ctx.font = '10px "Pixelify Sans", sans-serif';
      const subW = ctx.measureText(sec.signSubtitle || "").width;

      const boardW = Math.max(118, Math.ceil(Math.max(titleW, subW)) + 26);
      const boardH = 38;
      const bx = Math.round(postX - boardW / 2);
      const by = groundY - 114;

      ctx.fillStyle = "#2b1c36";
      ctx.fillRect(bx - 2, by - 2, boardW + 4, boardH + 4);
      ctx.fillStyle = isNear ? "#4e3166" : "#3a254d";
      ctx.fillRect(bx, by, boardW, boardH);
      ctx.strokeStyle = sec.visited ? "#ffd166" : sec.accentColor || "#ffb3c6";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, boardW, boardH);

      // Visited star badge
      if (sec.visited) {
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(bx + boardW - 14, by + 4, 8, 8);
      }

      ctx.fillStyle = "#fff5f8";
      ctx.font = '700 12px "Pixelify Sans", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(sec.title, postX, by + 16);

      ctx.fillStyle = "#e6cde0";
      ctx.font = '10px "Pixelify Sans", sans-serif';
      ctx.fillText(sec.signSubtitle || "", postX, by + 30);
    }

    _drawLandmark(ctx, sec, sx, groundY, time, isNear) {
      const pulse = Math.sin(time * 3.5);
      const glowAlpha = isNear ? 0.28 + 0.08 * pulse : 0.12;

      // Soft warm glow behind landmark
      ctx.save();
      ctx.fillStyle = sec.accentColor || "#ff8fab";
      ctx.globalAlpha = glowAlpha;
      ctx.beginPath();
      ctx.arc(sx + 14, groundY - 76, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      switch (sec.theme) {
        case "quotes":
          this._drawQuotesJarStand(ctx, sx + 16, groundY, time);
          break;
        case "story":
          this._drawStoryArch(ctx, sx + 16, groundY, time);
          break;
        case "gallery":
          this._drawPhotoWall(ctx, sx + 16, groundY, time);
          break;
        case "letters":
          this._drawMailbox(ctx, sx + 16, groundY, time);
          break;
        case "playlist":
          this._drawJukebox(ctx, sx + 16, groundY, time);
          break;
        case "surprise":
          this._drawSurpriseChest(ctx, sx + 16, groundY, time);
          break;
        default:
          this._drawStoryArch(ctx, sx + 16, groundY, time);
      }
    }

    _drawQuotesJarStand(ctx, x, groundY, time) {
      // Cozy garden arch behind the Quotes Jar pedestal
      ctx.fillStyle = "#6c4636";
      ctx.fillRect(x - 46, groundY - 126, 10, 126);
      ctx.fillRect(x + 36, groundY - 126, 10, 126);
      ctx.fillRect(x - 52, groundY - 138, 104, 14);
      ctx.fillStyle = "#52b788";
      ctx.fillRect(x - 48, groundY - 142, 96, 8);
      ctx.fillStyle = "#ff8fab";
      for (let ox = -38; ox <= 34; ox += 18) {
        ctx.fillRect(x + ox, groundY - 144 + ((ox % 4) === 0 ? 0 : 4), 8, 8);
      }

      // Cozy wooden table/pedestal holding the glass Quotes Jar
      ctx.fillStyle = "#593529";
      ctx.fillRect(x - 24, groundY - 38, 48, 8);
      ctx.fillRect(x - 16, groundY - 30, 8, 30);
      ctx.fillRect(x + 8, groundY - 30, 8, 30);
      ctx.fillStyle = "#85523f";
      ctx.fillRect(x - 22, groundY - 37, 44, 4);

      // Draw crisp pixel glass mason jar sprite (Frame 0) on the pedestal
      if (this.jarImg && this.jarImg.complete && this.jarImg.naturalWidth > 0) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const bob = Math.sin(time * 2.5) * 1.5;
        // Compensate for the jar's slight left offset inside its 180x180 frame (+4px) so it sits dead-center on the table
        ctx.drawImage(this.jarImg, 0, 0, 180, 180, x - 30, groundY - 102 + bob, 68, 68);
        ctx.restore();
      } else if (PW.drawPixelHeart) {
        PW.drawPixelHeart(ctx, x, groundY - 68, 2, "#ff7597", 0.95);
      }

      // Gently floating pixel heart above the jar
      if (PW.drawPixelHeart) {
        PW.drawPixelHeart(ctx, x, groundY - 112 + Math.sin(time * 3.2) * 4, 2, "#ff8fab", 0.95);
      }
    }

    _drawStoryArch(ctx, x, groundY, time) {
      // Floral pixel archway
      ctx.fillStyle = "#6c4636";
      ctx.fillRect(x - 46, groundY - 126, 12, 126);
      ctx.fillRect(x + 34, groundY - 126, 12, 126);
      ctx.fillRect(x - 52, groundY - 138, 104, 16);

      // Vine & pink blossoms on arch
      ctx.fillStyle = "#52b788";
      ctx.fillRect(x - 48, groundY - 142, 96, 8);
      ctx.fillStyle = "#ff8fab";
      for (let ox = -38; ox <= 34; ox += 18) {
        ctx.fillRect(x + ox, groundY - 144 + ((ox % 4) === 0 ? 0 : 4), 8, 8);
      }

      // Open storybook pedestal in center
      ctx.fillStyle = "#4d355e";
      ctx.fillRect(x - 14, groundY - 38, 28, 38);
      ctx.fillStyle = "#fff5f8";
      ctx.fillRect(x - 18, groundY - 48, 36, 12);
      ctx.fillStyle = "#ff7597";
      ctx.fillRect(x - 1, groundY - 48, 2, 12);

      // Floating pixel heart above book
      if (PW.drawPixelHeart) {
        PW.drawPixelHeart(ctx, x, groundY - 72 + Math.sin(time * 3) * 4, 2, "#ff7597", 0.95);
      }
    }

    _drawPhotoWall(ctx, x, groundY, time) {
      // Wooden photo wall trellis
      ctx.fillStyle = "#5c3b2e";
      ctx.fillRect(x - 52, groundY - 118, 8, 118);
      ctx.fillRect(x + 44, groundY - 118, 8, 118);
      ctx.fillRect(x - 52, groundY - 114, 104, 6);
      ctx.fillRect(x - 52, groundY - 54, 104, 6);

      // 3 pixel Polaroid photo frames hanging
      const frames = [
        { ox: -34, oy: -102, bg: "#ffcad4" },
        { ox: -10, oy: -98, bg: "#ffd6a5" },
        { ox: 14, oy: -102, bg: "#cdb4db" },
      ];
      frames.forEach((f, idx) => {
        const sway = Math.round(Math.sin(time * 2 + idx) * 1.5);
        const fx = x + f.ox + sway;
        const fy = groundY + f.oy;
        ctx.fillStyle = "#fff8fa";
        ctx.fillRect(fx, fy, 22, 28);

        const thumb = this.photoWallThumbs && this.photoWallThumbs[idx];
        if (thumb && thumb.complete && thumb.naturalWidth > 0) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          // Center-top square crop matching gallery framing
          const sw = thumb.naturalWidth;
          const sh = thumb.naturalHeight;
          const side = Math.min(sw, sh);
          const sx0 = Math.floor((sw - side) / 2);
          const sy0 = Math.floor((sh - side) * 0.22);
          ctx.drawImage(thumb, sx0, sy0, side, side, fx + 3, fy + 3, 16, 18);
          ctx.restore();
        } else {
          ctx.fillStyle = f.bg;
          ctx.fillRect(fx + 3, fy + 3, 16, 16);
          ctx.fillStyle = "#ff4d7d";
          ctx.fillRect(fx + 9, fy + 9, 4, 4);
        }
      });

      // String lights across top
      for (let lx = -40; lx <= 40; lx += 16) {
        const bright = Math.sin(time * 4 + lx) > 0;
        ctx.fillStyle = bright ? "#ffd166" : "#ff9f1c";
        ctx.fillRect(x + lx, groundY - 118, 5, 5);
      }
    }

    _drawMailbox(ctx, x, groundY, time) {
      // Cute romantic pixel postbox
      ctx.fillStyle = "#6c4636";
      ctx.fillRect(x - 5, groundY - 64, 10, 64);

      ctx.fillStyle = "#e84878";
      ctx.fillRect(x - 24, groundY - 98, 48, 36);
      ctx.fillStyle = "#ff7597";
      ctx.fillRect(x - 20, groundY - 104, 40, 10);
      ctx.fillStyle = "#2b1c36";
      ctx.fillRect(x - 16, groundY - 86, 22, 6);

      // Raised golden flag
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(x + 24, groundY - 96, 4, 18);
      ctx.fillRect(x + 24, groundY - 100, 12, 8);

      // Floating love envelope above mailbox
      const ey = Math.round(groundY - 130 + Math.sin(time * 3.2) * 5);
      ctx.fillStyle = "#fff5f8";
      ctx.fillRect(x - 14, ey, 28, 18);
      ctx.strokeStyle = "#f28482";
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 14, ey, 28, 18);
      ctx.fillStyle = "#ff4d7d";
      ctx.fillRect(x - 3, ey + 6, 6, 6);
    }

    _drawJukebox(ctx, x, groundY, time) {
      // Cozy retro pixel jukebox
      ctx.fillStyle = "#48285c";
      ctx.fillRect(x - 28, groundY - 96, 56, 96);
      ctx.fillStyle = "#ff7597";
      ctx.fillRect(x - 24, groundY - 108, 48, 16);

      // Glowing neon arch & speaker grille
      ctx.fillStyle = "#9bf6ff";
      ctx.fillRect(x - 18, groundY - 96, 36, 26);
      ctx.fillStyle = "#ffd166";
      for (let gy = groundY - 60; gy <= groundY - 20; gy += 10) {
        ctx.fillRect(x - 18, gy, 36, 4);
      }

      // Animated pixel music notes floating up
      const noteOffset1 = (time * 24) % 36;
      const noteOffset2 = ((time * 24) + 18) % 36;
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(x - 18, groundY - 118 - noteOffset1, 5, 5);
      ctx.fillRect(x - 14, groundY - 128 - noteOffset1, 2, 12);

      ctx.fillStyle = "#9bf6ff";
      ctx.fillRect(x + 14, groundY - 116 - noteOffset2, 5, 5);
      ctx.fillRect(x + 18, groundY - 126 - noteOffset2, 2, 12);
    }

    _drawSurpriseChest(ctx, x, groundY, time) {
      // Romantic flower gazebo backdrop
      ctx.fillStyle = "#5c3b6e";
      ctx.fillRect(x - 50, groundY - 130, 8, 130);
      ctx.fillRect(x + 42, groundY - 130, 8, 130);
      ctx.fillStyle = "#c77dff";
      ctx.fillRect(x - 58, groundY - 142, 116, 14);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(x - 42, groundY - 152, 84, 10);

      if (this.surpriseOpened) {
        // Already opened gift box: lid resting beside box, soft golden glow & ribbon unfurled!
        const glowPulse = 0.24 + Math.sin(time * 2.8) * 0.08;
        ctx.save();
        const grad = ctx.createRadialGradient(x, groundY - 46, 4, x, groundY - 46, 46);
        grad.addColorStop(0, `rgba(255, 224, 130, ${glowPulse.toFixed(3)})`);
        grad.addColorStop(1, "rgba(255, 179, 198, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, groundY - 46, 46, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Open box base with dark hollow top rim
        ctx.fillStyle = "#ff4d7d";
        ctx.fillRect(x - 24, groundY - 42, 48, 42);
        ctx.fillStyle = "#2b1636";
        ctx.fillRect(x - 20, groundY - 42, 40, 8);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(x - 5, groundY - 34, 10, 34);

        // Lid resting tilted beside the box on the right + unraveled golden ribbon
        ctx.save();
        ctx.translate(x + 30, groundY - 8);
        ctx.rotate(0.28);
        ctx.fillStyle = "#ff7597";
        ctx.fillRect(-20, -10, 40, 11);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(-4, -10, 8, 11);
        ctx.fillRect(-10, -16, 8, 6);
        ctx.fillRect(2, -16, 8, 6);
        ctx.restore();

        // Soft floating golden sparkles rising gently from the opened gift
        const rise = (time * 18) % 28;
        ctx.fillStyle = "#fff8d6";
        ctx.fillRect(x - 8, Math.round(groundY - 48 - rise), 3, 3);
        ctx.fillStyle = "#ffb3c6";
        ctx.fillRect(x + 6, Math.round(groundY - 58 - ((rise + 14) % 28)), 3, 3);
        return;
      }

      // Closed wrapped gift box with golden ribbon & bow
      const bob = Math.round(Math.abs(Math.sin(time * 3)) * 3);
      ctx.fillStyle = "#ff4d7d";
      ctx.fillRect(x - 24, groundY - 46 - bob, 48, 46);
      ctx.fillStyle = "#ff7597";
      ctx.fillRect(x - 28, groundY - 56 - bob, 56, 14);
      // Golden ribbon & bow
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(x - 5, groundY - 56 - bob, 10, 56);
      ctx.fillRect(x - 16, groundY - 66 - bob, 12, 10);
      ctx.fillRect(x + 4, groundY - 66 - bob, 12, 10);

      // Twinkling sparkles around closed gift box
      const sp = Math.sin(time * 6) > 0;
      ctx.fillStyle = sp ? "#fff8d6" : "#ffd166";
      ctx.fillRect(x - 36, groundY - 72, 6, 2);
      ctx.fillRect(x - 34, groundY - 74, 2, 6);
      ctx.fillRect(x + 30, groundY - 80, 6, 2);
      ctx.fillRect(x + 32, groundY - 82, 2, 6);
    }

    _drawPromptBubble(ctx, sec, sx, y, time, viewW = 1280) {
      const bob = Math.sin(time * 4.5) * 4;
      const py = Math.round(y + bob);
      const label = `Press E / ♥  ${sec.promptText || sec.title}`;

      ctx.save();
      const fontSize = viewW < 480 ? 11 : 13;
      ctx.font = `700 ${fontSize}px "Pixelify Sans", sans-serif`;
      ctx.textAlign = "center";
      const textW = ctx.measureText(label).width;
      const boxW = textW + 22;
      const boxH = 28;
      const clampedCx = Math.round(Math.max(boxW / 2 + 8, Math.min(viewW - boxW / 2 - 8, sx)));
      const bx = Math.round(clampedCx - boxW / 2);
      const by = Math.round(py - boxH / 2);

      ctx.fillStyle = "rgba(31, 20, 48, 0.94)";
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, boxW, boxH);

      // Little downward pointer triangle
      const tipX = Math.max(bx + 12, Math.min(bx + boxW - 12, sx));
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(tipX - 4, by + boxH, 8, 4);
      ctx.fillRect(tipX - 2, by + boxH + 4, 4, 3);

      ctx.fillStyle = "#fff5f8";
      ctx.fillText(label, clampedCx, by + 19);
      ctx.restore();
    }
  }

  PW.SectionManager = SectionManager;
})(window.PixelWorld);
