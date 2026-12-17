/**
 * ============================================================================
 *  CHRADELIVERY.JS — Stork Parachute Care-Package Cutscene, Live CHRA Exam
 *                    Countdown Bulletin Board & Lucky Clover Charm Aura
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  function loadImg(src) {
    const img = new Image();
    img.src = src;
    return img;
  }

  function easeOutCubic(t) {
    const u = Math.max(0, Math.min(1, t));
    return 1 - Math.pow(1 - u, 3);
  }

  function easeOutBack(t) {
    const u = Math.max(0, Math.min(1, t));
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
  }

  class ChraDeliverySystem {
    constructor(content, audio, particles) {
      this.content = content || {};
      this.audio = audio;
      this.particles = particles;

      this.triggerX = CONFIG.CHRA_TRIGGER_X || 715;
      this.boxX = CONFIG.CHRA_BOX_X || 822;
      this.boxRange = CONFIG.CHRA_BOX_INTERACT_RANGE || 58;
      this.bulletinX = CONFIG.CHRA_BULLETIN_X || 892;
      this.bulletinRange = CONFIG.CHRA_BULLETIN_INTERACT_RANGE || 58;
      this.bulletinDrawH = 88;
      this.bulletinBeamRatio = 0.0588; // Exact top wooden beam surface of chra_bulletin.png

      // State: "waiting" -> "react" -> "fly_in" -> "parachute" -> "landed_reveal" -> "await_continue" -> "ready"
      this.state = "waiting";
      this.timer = 0;
      this.cutsceneActive = false;
      this.boxOpened = false;
      this.letterOpened = false;
      this.luckyCharmActive = false;
      this.stickyNoteIndex = 0;
      this.breezeTimer = 0;

      // Animated cutscene entity coordinates
      this.storkX = this.boxX - 420;
      this.storkY = 0;
      this.storkFacing = 1;
      this.storkChirpTimer = 0;
      this.storkHopTimer = 0;
      this.storkInteractCooldown = 0;
      this.wasNearBoard = false;
      this.charmStepTimer = 0;
      this.nextChirpIn = 3.2;

      this.boxDrawX = this.boxX;
      this.boxDrawY = 0;
      this.boxSwayAngle = 0;
      this.parachuteScale = 0;
      this.parachuteAlpha = 0;
      this.bulletinScale = 0;
      this.seanBubbleText = "";
      this.seanBubbleTimer = 0;

      // Sliced Nano Banana transparent PNGs
      this.sprites = {
        storkCarry: loadImg("assets/sprites/chra_stork_carry.png?v=1"),
        storkFly: loadImg("assets/sprites/chra_stork_fly.png?v=1"),
        storkPerch: loadImg("assets/sprites/chra_stork_perch.png?v=1"),
        boxParachute: loadImg("assets/sprites/chra_box_parachute.png?v=1"),
        canopy: loadImg("assets/sprites/chra_parachute_canopy.png?v=1"),
        boxClosed: loadImg("assets/sprites/chra_box_closed.png?v=1"),
        boxOpen: loadImg("assets/sprites/chra_box_open.png?v=1"),
        bulletin: loadImg("assets/sprites/chra_bulletin.png?v=1"),
      };
    }

    isReady() {
      return this.state === "ready";
    }

    isCutsceneActive() {
      return this.cutsceneActive;
    }

    shouldTrigger(playerX) {
      return this.state === "waiting" && playerX >= this.triggerX;
    }

    isNearBox(playerX) {
      return this.state === "ready" && Math.abs(playerX - this.boxX) <= this.boxRange;
    }

    isNearBulletin(playerX) {
      return this.state === "ready" && Math.abs(playerX - this.bulletinX) <= this.bulletinRange;
    }

    /** Dynamic calendar countdown in exact format: "3 Days before CHRA EXAM" */
    getCountdownInfo() {
      const cfg = (this.content && this.content.chraExam) || {};
      const dateStr = cfg.examDate || "2026-12-20";
      const parts = dateStr.split("-").map((n) => parseInt(n, 10));
      const examMidnight = new Date(parts[0], (parts[1] || 12) - 1, parts[2] || 20, 0, 0, 0, 0);
      const now = new Date();
      const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      const diffDays = Math.round((examMidnight.getTime() - todayMidnight.getTime()) / 86400000);

      if (diffDays > 1) {
        return {
          days: diffDays,
          topLine: `${diffDays} Days`,
          midLine: "before",
          botLine: "CHRA EXAM",
          fullText: `${diffDays} Days before CHRA EXAM`,
          banner: `${diffDays} Days before CHRA EXAM`,
          mode: "countdown",
        };
      }
      if (diffDays === 1) {
        return {
          days: 1,
          topLine: "1 Day",
          midLine: "before",
          botLine: "CHRA EXAM",
          fullText: "1 Day before CHRA EXAM",
          banner: "1 Day before CHRA EXAM",
          mode: "tomorrow",
        };
      }
      if (diffDays === 0) {
        return {
          days: 0,
          topLine: "TODAY",
          midLine: "is the",
          botLine: "CHRA EXAM",
          fullText: "CHRA EXAM is Today — Good luck!",
          banner: "CHRA EXAM is Today — Good luck!",
          mode: "examday",
        };
      }
      return {
        days: diffDays,
        topLine: "PROUD",
        midLine: "of you",
        botLine: "CHRA",
        fullText: "CHRA EXAM Complete — So proud of you!",
        banner: "CHRA EXAM Complete — So proud of you!",
        mode: "after",
      };
    }

    getNextStickyNote() {
      const cfg = (this.content && this.content.chraExam) || {};
      const notes =
        Array.isArray(cfg.stickyNotes) && cfg.stickyNotes.length
          ? cfg.stickyNotes
          : ["You've got this, Future CHRA! I'm always cheering for you!"];
      const note = notes[this.stickyNoteIndex % notes.length];
      this.stickyNoteIndex += 1;
      return note;
    }

    /** Returns an automatically unlocked Exam-Eve / Exam-Day / Post-Exam note based on current date */
    getSpecialNoteForDate() {
      const cfg = (this.content && this.content.chraExam) || {};
      const specials = cfg.specialNotes || {};
      const cd = this.getCountdownInfo();
      if (cd.mode === "tomorrow" && specials.tomorrow) return specials.tomorrow;
      if (cd.mode === "examday" && specials.examday) return specials.examday;
      if (cd.mode === "after" && specials.after) return specials.after;
      return null;
    }

    markBoxOpened() {
      this.boxOpened = true;
    }

    toggleLuckyCharm() {
      this.luckyCharmActive = !this.luckyCharmActive;
      if (this.luckyCharmActive) {
        this.audio?.playCharmEquip?.();
      } else {
        this.audio?.playOpen?.();
      }
      return this.luckyCharmActive;
    }

    /** Responsive flight altitude so the stork & raised wings never clip behind the top letterbox bar on short phone landscape screens */
    _getSafeFlightY(groundY) {
      return Math.max(92, groundY - Math.min(250, Math.round(groundY * 0.60)));
    }

    startCutscene(groundY, couple, cat, dogs, callbacks = {}) {
      if (this.state !== "waiting") return false;
      this.state = "react";
      this.timer = 0;
      this.cutsceneActive = true;
      this.breezeTimer = 0;
      this.storkX = this.boxX - 440;
      this.storkY = this._getSafeFlightY(groundY);
      this.storkFacing = 1;
      this.boxDrawX = this.storkX + 25;
      this.boxDrawY = this.storkY + 49;
      this.parachuteScale = 0;
      this.parachuteAlpha = 0;
      this.bulletinScale = 0;

      // Pre-arrival beat: Sean & pets notice something magical in the sky!
      const boy = couple?.boy;
      const girl = couple?.girl;
      if (boy) {
        boy.facing = 1;
        boy.catReactTimer = 3.0;
      }
      if (girl) {
        girl.facing = 1;
        this.particles?.spawnFloatingText?.(girl.x, girl.y - 138, "?!", "#ffd166");
      }
      if (cat) {
        this.particles?.spawnFloatingText?.(cat.x, groundY - 56, "!", "#fff5f8");
      }
      if (Array.isArray(dogs)) {
        dogs.forEach((d) => {
          this.particles?.spawnFloatingText?.(d.x, groundY - 62, "?", "#ffd6e5");
        });
      }
      this.audio?.playBirdChirp?.();
      callbacks.onBeat?.(0);
      return true;
    }

    /** Exact world Y of the flat top wooden beam on the Countdown Bulletin Board */
    _getBulletinBeamY(groundY) {
      return groundY + 2 - this.bulletinDrawH + Math.round(this.bulletinDrawH * this.bulletinBeamRatio);
    }

    finishCutscene(groundY) {
      if (!this.cutsceneActive) return;
      this.state = "ready";
      this.timer = 0;
      this.cutsceneActive = false;
      this.boxDrawX = this.boxX;
      this.boxDrawY = groundY;
      this.boxSwayAngle = 0;
      this.parachuteScale = 0;
      this.parachuteAlpha = 0;
      this.bulletinScale = 1;
      this.storkX = this.bulletinX + 14;
      this.storkY = this._getBulletinBeamY(groundY) + 1;
      this.storkFacing = -1;
      this.seanBubbleTimer = 0;
    }

    update(dt, groundY, time, callbacks = {}, couple = null) {
      if (this.seanBubbleTimer > 0) {
        this.seanBubbleTimer = Math.max(0, this.seanBubbleTimer - dt);
      }

      // Lucky Charm Footstep Sparkles whenever Iza walks (or rides piggyback while moving)!
      if (this.luckyCharmActive && couple) {
        const carrying = couple.isCarrying?.();
        const mover = carrying ? couple.boy : couple.girl;
        if (mover && mover.onGround && Math.abs(mover.vx) > 25) {
          this.charmStepTimer -= dt;
          if (this.charmStepTimer <= 0) {
            this.charmStepTimer = 0.26;
            const fx = mover.x - mover.facing * 8 + (Math.random() - 0.5) * 10;
            this.particles?.spawnSparkles?.(fx, groundY - 4, 2, "#ffd166");
          }
        } else {
          this.charmStepTimer = Math.min(this.charmStepTimer, 0.08);
        }
      }

      if (this.state === "waiting") return;

      this.timer += dt;

      // Gentle dramatic golden breeze sparkles throughout the cutscene
      if (this.cutsceneActive) {
        this.breezeTimer += dt;
        if (this.breezeTimer >= 0.42) {
          this.breezeTimer = 0;
          this.particles?.spawnSparkles?.(
            this.boxX + (Math.random() - 0.5) * 260,
            groundY - 70 - Math.random() * 190,
            2,
            "#ffd166"
          );
        }
      }

      if (this.state === "react") {
        // 1.75s dramatic suspense beat while everyone looks up at the sky
        if (this.timer >= 1.75) {
          this.state = "fly_in";
          this.timer = 0;
          this.audio?.playBirdChirp?.();
          callbacks.onBeat?.(1);
        }
        return;
      }

      if (this.state === "fly_in") {
        const dur = 2.35;
        const p = Math.min(1, this.timer / dur);
        const startX = this.boxX - 440;
        const endX = this.boxX - 25;
        const baseFlightY = this._getSafeFlightY(groundY);
        const entryLift = Math.min(26, Math.max(8, baseFlightY - 82));
        this.storkX = startX + (endX - startX) * p;
        this.storkY = baseFlightY + Math.sin(p * Math.PI * 3.5) * 9 - (1 - p) * entryLift;
        this.storkFacing = 1;

        // Exact pixel-matched box offset inside the 104x104 cloth-sling carry sprite
        this.boxSwayAngle = Math.sin(time * 6.5) * 0.04;
        this.boxDrawX = this.storkX + 25;
        this.boxDrawY = this.storkY + 49;

        if (p >= 1) {
          this.state = "parachute";
          this.timer = 0;
          this.dropStartX = this.boxDrawX;
          this.dropStartY = this.boxDrawY;
          // Align free-flying stork center exactly where the stork body was inside storkCarry
          this.storkReleaseX = this.storkX - 11;
          this.storkReleaseY = this.storkY - 14;
          this.audio?.playParachuteChime?.();
          this.particles?.spawnSparkles?.(this.boxDrawX, this.boxDrawY - 34, 12, "#ffd166");
          callbacks.onBeat?.(2);
        }
        return;
      }

      if (this.state === "parachute") {
        const dur = 3.55;
        const p = Math.min(1, this.timer / dur);

        // Parachute canopy pops open smoothly during first 0.38s
        this.parachuteScale = easeOutBack(Math.min(1, this.timer / 0.38));
        this.parachuteAlpha = Math.min(1, this.timer / 0.2);

        // Slow swaying pendulum descent onto groundY
        const descentP = p < 0.08 ? (p / 0.08) * 0.1 : 0.1 + easeOutCubic((p - 0.08) / 0.92) * 0.9;
        const swayAmp = (1 - p * 0.85) * 22;
        const sway = Math.sin(this.timer * 3.0) * swayAmp;
        const baseX = this.dropStartX + (this.boxX - this.dropStartX) * Math.min(1, p * 1.4);
        this.boxDrawX = baseX + sway;
        this.boxDrawY = this.dropStartY + (groundY - this.dropStartY) * descentP;
        this.boxSwayAngle = Math.cos(this.timer * 3.0) * (1 - p * 0.85) * 0.14;

        // Soft twinkling sparkle trail drifting down behind the parachute
        if (Math.random() < dt * 7) {
          this.particles?.spawnSparkles?.(this.boxDrawX + (Math.random() - 0.5) * 34, this.boxDrawY - 64, 1, "#fff3b0");
        }

        // Meanwhile stork circles gently toward the exact flat top beam of the bulletin board
        const storkP = easeOutCubic(Math.min(1, p * 1.05));
        const perchX = this.bulletinX + 14;
        const perchY = this._getBulletinBeamY(groundY) + 1;
        const maxArcLift = Math.min(72, Math.max(24, Math.round(groundY * 0.16)));
        const arcLift = Math.sin(storkP * Math.PI) * maxArcLift;
        this.storkX = this.storkReleaseX + (perchX - this.storkReleaseX) * storkP;
        this.storkY = Math.max(76, this.storkReleaseY + (perchY - this.storkReleaseY) * storkP - arcLift);
        this.storkFacing = storkP > 0.65 ? -1 : 1;

        if (p >= 1) {
          this.state = "landed_reveal";
          this.timer = 0;
          this.boxDrawX = this.boxX;
          this.boxDrawY = groundY;
          this.boxSwayAngle = 0;
          this.storkX = perchX;
          this.storkY = perchY;
          this.storkFacing = -1;
          this.storkChirpTimer = 0.85;
          this.particles?.spawnDust?.(this.boxX, groundY, 9);
          this.particles?.spawnSparkles?.(this.boxX, groundY - 26, 18, "#ffd166");
          this.particles?.spawnHearts?.(this.boxX, groundY - 58, 7, false);
          this.particles?.spawnHearts?.(this.bulletinX + 18, groundY - 115, 4, false);
          this.audio?.playHeart?.();
          this.audio?.playBirdChirp?.();
          callbacks.onBeat?.(3);
        }
        return;
      }

      if (this.state === "landed_reveal") {
        const dur = 1.65;
        const p = Math.min(1, this.timer / dur);

        // Deflate & fade parachute off the box corners
        this.parachuteAlpha = Math.max(0, 1 - p * 1.45);
        this.parachuteScale = Math.max(0.2, 1 - p * 0.65);

        // Pop in wooden Countdown Bulletin Board beside the box
        this.bulletinScale = easeOutBack(Math.min(1, p * 1.45));

        if (this.storkChirpTimer > 0) {
          this.storkChirpTimer = Math.max(0, this.storkChirpTimer - dt);
        }

        if (p >= 1) {
          this.state = "await_continue";
          this.timer = 0;
          this.parachuteAlpha = 0;
          this.bulletinScale = 1;
          callbacks.onBeat?.(4);
        }
        return;
      }

      if (this.state === "await_continue") {
        // Hold dramatic framing until she taps "Check the Delivery ♥" (or Skip / ESC)
        this.boxDrawX = this.boxX;
        this.boxDrawY = groundY;
        this.bulletinScale = 1;
        this.storkX = this.bulletinX + 14;
        this.storkY = this._getBulletinBeamY(groundY) + 1;
        this.storkFacing = -1;
        if (this.storkChirpTimer > 0) {
          this.storkChirpTimer = Math.max(0, this.storkChirpTimer - dt);
        }
        return;
      }

      if (this.state === "ready") {
        this.boxDrawX = this.boxX;
        this.boxDrawY = groundY;
        this.bulletinScale = 1;
        this.storkX = this.bulletinX + 14;
        this.storkY = this._getBulletinBeamY(groundY) + 1;
        this.storkFacing = -1;

        if (this.storkHopTimer > 0) {
          this.storkHopTimer = Math.max(0, this.storkHopTimer - dt);
        }
        if (this.storkInteractCooldown > 0) {
          this.storkInteractCooldown = Math.max(0, this.storkInteractCooldown - dt);
        }

        // Interactive perched stork: chirps & hops happily when Iza walks right up or jumps nearby!
        if (couple) {
          const activeChar = couple.getActiveCharacter?.() || couple.girl;
          if (activeChar) {
            const dist = Math.abs(activeChar.x - this.bulletinX);
            const nearNow = dist <= 64;
            const jumpedNearby = !activeChar.onGround && dist <= 118;
            if (((nearNow && !this.wasNearBoard) || jumpedNearby) && this.storkInteractCooldown <= 0) {
              this.storkInteractCooldown = 2.6;
              this.storkChirpTimer = 0.85;
              this.storkHopTimer = 0.36;
              this.audio?.playBirdChirp?.();
              this.particles?.spawnHearts?.(this.storkX - 8, this.storkY - 38, 2, false);
              this.particles?.spawnSparkles?.(this.storkX + 2, this.storkY - 26, 4, "#fff3b0");
            }
            this.wasNearBoard = nearNow;
          }
        }

        if (this.storkChirpTimer > 0) {
          this.storkChirpTimer = Math.max(0, this.storkChirpTimer - dt);
        } else {
          this.nextChirpIn -= dt;
          if (this.nextChirpIn <= 0) {
            this.storkChirpTimer = 0.65;
            this.nextChirpIn = 4.5 + Math.random() * 4.0;
            this.particles?.spawnHearts?.(this.storkX - 6, this.storkY - 34, 1, false);
          }
        }
      }
    }

    /** Draw bulletin board, cozy night lantern + wildflowers, care box, parachute, and stork */
    draw(ctx, cameraX, viewW, groundY, time, couple, showBoxPrompt, showBulletinPrompt, cleanMode = false, timeOfDay = "sunset") {
      if (this.state === "waiting") return;

      // 1. Sean's speech bubble if any
      if (this.seanBubbleTimer > 0 && couple?.boy) {
        const bx = Math.round(couple.boy.x - cameraX);
        const by = Math.round(couple.boy.y - 146);
        this._drawSpeechBubble(ctx, bx, by, this.seanBubbleText);
      }

      // 2. Cozy wooden lantern post & pixel wildflowers (lights up the CHRA clearing warmly at sunset/night!)
      if (this.bulletinScale > 0.02) {
        this._drawClearingDecor(ctx, cameraX, viewW, groundY, time, timeOfDay);
      }

      // 3. Wooden Countdown Bulletin Board (pops in on landing and stays permanently)
      if (this.bulletinScale > 0.02) {
        this._drawBulletinBoard(ctx, cameraX, viewW, groundY, time, showBulletinPrompt && !cleanMode);
      }

      // 4. Care Package Box (descending with corner-cord parachute or landed)
      if (this.state !== "react") {
        this._drawCarePackage(ctx, cameraX, viewW, groundY, time, showBoxPrompt && !cleanMode);
      }

      // 5. Stork (flying during fly_in/parachute, perched on bulletin top beam afterward)
      if (this.state !== "react") {
        this._drawStork(ctx, cameraX, viewW, groundY, time);
      }
    }

    /** Cozy wooden trail lantern beside the Countdown Board + pixel wildflowers tucked at the grass line */
    _drawClearingDecor(ctx, cameraX, viewW, groundY, time, timeOfDay) {
      // Positioned cleanly to the right of the 88px-wide bulletin board (+44 edge) and taller so the hanging lantern shines clearly above it!
      const lampX = Math.round(this.bulletinX + 70 - cameraX);
      if (lampX < -140 || lampX > viewW + 140) return;

      const scale = this.bulletinScale;
      const isNight = timeOfDay === "evening" || timeOfDay === "night";
      const isSunset = timeOfDay === "sunset";
      const glowStrength = isNight ? 0.44 : isSunset ? 0.30 : 0.14;
      const flicker = 0.92 + Math.sin(time * 5.2) * 0.08;

      ctx.save();
      ctx.translate(lampX, groundY + 2);
      ctx.scale(scale, scale);

      // Soft ground shadow under lantern post
      ctx.fillStyle = "rgba(20, 12, 32, 0.22)";
      ctx.beginPath();
      ctx.ellipse(0, -1, 10, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tall rustic wooden lantern post (114px tall vs 88px bulletin board)
      ctx.fillStyle = "#5c3828";
      ctx.fillRect(-4, -114, 8, 114);
      ctx.fillStyle = "#8a5a3c";
      ctx.fillRect(-3, -113, 5, 112);
      ctx.fillStyle = "#a6714d";
      ctx.fillRect(-3, -113, 2, 112);

      // Horizontal overhanging arm pointing left toward the bulletin board (clears board top cleanly!)
      ctx.fillStyle = "#5c3828";
      ctx.fillRect(-26, -110, 28, 6);
      ctx.fillStyle = "#8a5a3c";
      ctx.fillRect(-25, -109, 26, 4);
      // Small diagonal wooden brace
      ctx.fillStyle = "#6e4430";
      ctx.fillRect(-10, -104, 4, 4);
      ctx.fillRect(-7, -101, 4, 4);

      // Hanging pixel brass lantern (gently swaying at y = -101..-83, completely clear of the board!)
      const sway = Math.sin(time * 2.1) * 1.2;
      const lx = Math.round(-20 + sway);
      const ly = -101;

      // Warm radial light pool illuminating the bulletin board & care box
      const glowR = isNight ? 102 : isSunset ? 82 : 52;
      const grad = ctx.createRadialGradient(lx, ly + 8, 4, lx, ly + 8, glowR);
      grad.addColorStop(0, `rgba(255, 224, 130, ${(glowStrength * flicker).toFixed(2)})`);
      grad.addColorStop(0.45, `rgba(255, 184, 96, ${(glowStrength * 0.45 * flicker).toFixed(2)})`);
      grad.addColorStop(1, "rgba(255, 160, 90, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly + 8, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Lantern chain + cap + glowing amber glass
      ctx.fillStyle = "#4a2e22";
      ctx.fillRect(lx - 1, -105, 2, 4);
      ctx.fillRect(lx - 6, ly, 12, 3);
      ctx.fillRect(lx - 5, ly + 3, 10, 12);
      ctx.fillRect(lx - 6, ly + 15, 12, 3);
      ctx.fillStyle = isNight ? "#ffe899" : "#ffd166";
      ctx.fillRect(lx - 3, ly + 4, 6, 10);
      ctx.fillStyle = "#fff9db";
      ctx.fillRect(lx - 1, ly + 6, 2, 6);

      ctx.restore();

      // Pixel wildflowers & tiny clover tufts tucked naturally around the care box & bulletin posts
      const boxSx = Math.round(this.boxX - cameraX);
      const boardSx = Math.round(this.bulletinX - cameraX);
      const flowers = [
        { x: boxSx - 30, y: groundY + 1, c: "#ff8fab" },
        { x: boxSx - 22, y: groundY + 2, c: "#ffd166" },
        { x: boxSx + 26, y: groundY + 2, c: "#cdb4db" },
        { x: boardSx - 42, y: groundY + 1, c: "#ffd166" },
        { x: boardSx + 40, y: groundY + 2, c: "#ff8fab" },
        { x: lampX + 10, y: groundY + 2, c: "#a8e6cf" },
      ];
      ctx.save();
      for (let i = 0; i < flowers.length; i++) {
        const f = flowers[i];
        const fx = f.x;
        const fy = f.y;
        ctx.fillStyle = "#3f8f5b";
        ctx.fillRect(fx, fy - 5, 2, 5);
        ctx.fillRect(fx - 2, fy - 3, 2, 2);
        ctx.fillRect(fx + 2, fy - 2, 2, 2);
        ctx.fillStyle = f.c;
        ctx.fillRect(fx - 2, fy - 8, 5, 4);
        ctx.fillStyle = "#fff9e6";
        ctx.fillRect(fx, fy - 7, 2, 2);
      }
      ctx.restore();
    }

    _drawBulletinBoard(ctx, cameraX, viewW, groundY, time, showPrompt) {
      const sx = Math.round(this.bulletinX - cameraX);
      if (sx < -140 || sx > viewW + 140) return;

      const drawW = this.bulletinDrawH;
      const drawH = this.bulletinDrawH;
      const scale = this.bulletinScale;

      ctx.save();
      ctx.translate(sx, groundY + 2);
      ctx.scale(scale, scale);

      // Soft ground shadow anchored directly under the two wooden posts
      ctx.fillStyle = "rgba(20, 12, 32, 0.24)";
      ctx.beginPath();
      ctx.ellipse(0, -1, 34, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      const img = this.sprites.bulletin;
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, Math.round(-drawW / 2), -drawH, drawW, drawH);
      } else {
        ctx.fillStyle = "#8d5b3c";
        ctx.fillRect(-38, -80, 76, 58);
        ctx.fillStyle = "#d9a97c";
        ctx.fillRect(-32, -74, 64, 46);
      }

      // Crisp live countdown pinned onto the clean upper-center of the corkboard ("3 Days before CHRA EXAM")
      const cd = this.getCountdownInfo();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.fillStyle = "rgba(255, 249, 236, 0.96)";
      ctx.fillRect(-30, -69, 60, 35);
      ctx.strokeStyle = "#8c5c3e";
      ctx.lineWidth = 1;
      ctx.strokeRect(-30, -69, 60, 35);

      // Red pushpin at top center of the countdown note
      ctx.fillStyle = "#d9324e";
      ctx.fillRect(-2, -71, 4, 4);

      ctx.fillStyle = cd.mode === "examday" ? "#2a9d5c" : "#c92a54";
      ctx.font = 'bold 8px "Press Start 2P", monospace';
      ctx.fillText(cd.topLine, 0, -60);

      ctx.fillStyle = "#6b4735";
      ctx.font = '700 7.5px "Nunito", sans-serif';
      ctx.fillText(cd.midLine, 0, -50);

      ctx.fillStyle = "#5a2b3f";
      ctx.font = 'bold 6px "Press Start 2P", monospace';
      ctx.fillText(cd.botLine, 0, -40);

      ctx.restore();

      if (showPrompt) {
        const bob = Math.sin(time * 4.5) * 3;
        this._drawPromptBadge(ctx, sx, groundY - 126 + bob, "Press E / ♥  Read Board Note", viewW);
      }
    }

    _drawCarePackage(ctx, cameraX, viewW, groundY, time, showPrompt) {
      // During fly_in, the unified Nano Banana cloth-sling stork sprite already renders the carried box!
      if (this.state === "fly_in") return;

      const sx = Math.round(this.boxDrawX - cameraX);
      if (sx < -160 || sx > viewW + 160) return;

      // Mathematically matched 46px box width across fly_in, parachute, closed & open states!
      const boxW = this.boxOpened && this.state === "ready" ? 52 : 46;
      const boxH = this.boxOpened && this.state === "ready" ? 52 : 43;
      const drawBottomY = this.boxDrawY + 2;

      // Growing ground shadow while parachuting or resting flush on grass
      const heightAbove = Math.max(0, groundY - this.boxDrawY);
      const shadowScale = Math.max(0.28, 1 - heightAbove / 320);
      ctx.save();
      ctx.fillStyle = `rgba(20, 12, 32, ${(0.26 * shadowScale).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(sx, groundY + 1, Math.round(20 * shadowScale), Math.round(4.5 * shadowScale), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // During parachute descent, draw the unified Nano Banana corner-cord parachute care box sprite (box = exact 46px wide!)
      if (this.state === "parachute") {
        const paraImg = this.sprites.boxParachute;
        if (paraImg && paraImg.complete && paraImg.naturalWidth > 0) {
          const paraH = 97;
          const paraW = Math.round((paraImg.naturalWidth / paraImg.naturalHeight) * paraH);
          const popScale = Math.max(0.6, Math.min(1.04, this.parachuteScale));
          ctx.save();
          // Pivot gently around the top canopy apex for natural pendulum parachute sway
          ctx.translate(sx, Math.round(drawBottomY - paraH));
          ctx.rotate(this.boxSwayAngle);
          ctx.scale(popScale, popScale);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(paraImg, Math.round(-paraW / 2), 0, paraW, paraH);
          ctx.restore();
          return;
        }
      }

      // During landed_reveal, gently deflate & fade the canopy off the 4 corners of the landed box!
      if (this.state === "landed_reveal" && this.parachuteAlpha > 0.02 && this.parachuteScale > 0.05) {
        const canopyW = Math.round(72 * this.parachuteScale);
        const canopyH = Math.round(39 * this.parachuteScale);
        const dropOffsetY = (1 - this.parachuteAlpha) * 22;

        ctx.save();
        ctx.globalAlpha = this.parachuteAlpha;
        ctx.translate(sx, Math.round(drawBottomY - boxH * 0.5));

        const canopyBottomY = -boxH * 0.5 - 26 + dropOffsetY;
        const canopyTopY = canopyBottomY - canopyH;
        const cordAttachTop = [
          { x: -canopyW * 0.44, y: canopyBottomY - 3 },
          { x: -canopyW * 0.16, y: canopyBottomY - 2 },
          { x: canopyW * 0.16, y: canopyBottomY - 2 },
          { x: canopyW * 0.44, y: canopyBottomY - 3 },
        ];
        const boxCorners = [
          { x: -boxW * 0.44, y: -boxH * 0.5 + 11 },
          { x: -boxW * 0.18, y: -boxH * 0.5 + 5 },
          { x: boxW * 0.18, y: -boxH * 0.5 + 5 },
          { x: boxW * 0.44, y: -boxH * 0.5 + 11 },
        ];

        ctx.strokeStyle = "#6b4438";
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(Math.round(cordAttachTop[i].x), Math.round(cordAttachTop[i].y));
          ctx.lineTo(Math.round(boxCorners[i].x), Math.round(boxCorners[i].y));
          ctx.stroke();
        }

        const canopyImg = this.sprites.canopy;
        if (canopyImg && canopyImg.complete && canopyImg.naturalWidth > 0) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(canopyImg, Math.round(-canopyW / 2), Math.round(canopyTopY), canopyW, canopyH);
        }
        ctx.restore();
      }

      // Draw the Landed Care Package Box flush on the grass
      ctx.save();
      ctx.translate(sx, Math.round(drawBottomY - boxH * 0.5));

      if (this.state === "ready" && !this.boxOpened) {
        const pulse = 0.25 + 0.14 * Math.sin(time * 3.8);
        const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, 32);
        grad.addColorStop(0, `rgba(255, 220, 120, ${pulse.toFixed(2)})`);
        grad.addColorStop(1, "rgba(255, 180, 140, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.fill();
      }

      const boxImg = this.boxOpened && this.state === "ready" ? this.sprites.boxOpen : this.sprites.boxClosed;
      if (boxImg && boxImg.complete && boxImg.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(boxImg, Math.round(-boxW / 2), Math.round(-boxH / 2), boxW, boxH);
      }
      ctx.restore();

      if (showPrompt) {
        const bob = Math.sin(time * 4.5) * 3;
        const label = this.boxOpened
          ? "Press E / ♥  Read Letter Again"
          : "Press E / ♥  Open Box";
        this._drawPromptBadge(ctx, sx, groundY - 68 + bob, label, viewW);
      }
    }

    _drawStork(ctx, cameraX, viewW, groundY, time) {
      const sx = Math.round(this.storkX - cameraX);
      if (sx < -140 || sx > viewW + 140) return;

      // During fly_in, draw the unified Nano Banana cloth-sling carrying stork (exact 104x104 -> 46px box + 73px stork!)
      if (this.state === "fly_in") {
        const carrySheet = this.sprites.storkCarry;
        if (carrySheet && carrySheet.complete && carrySheet.naturalWidth > 0) {
          const frameW = Math.floor(carrySheet.naturalWidth / 2);
          const frameH = carrySheet.naturalHeight;
          const frameIdx = Math.floor(time * 6.5) % 2;
          const drawH = 104;
          const drawW = Math.round((frameW / frameH) * drawH);
          ctx.save();
          ctx.translate(sx, Math.round(this.storkY));
          ctx.rotate(this.boxSwayAngle * 0.5);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            carrySheet,
            frameIdx * frameW,
            0,
            frameW,
            frameH,
            Math.round(-drawW / 2),
            Math.round(-drawH / 2),
            drawW,
            drawH
          );
          ctx.restore();
          return;
        }
      }

      const flying = this.state === "fly_in" || this.state === "parachute";
      const sheet = flying ? this.sprites.storkFly : this.sprites.storkPerch;
      if (!sheet || !sheet.complete || sheet.naturalWidth === 0) return;

      const frameW = Math.floor(sheet.naturalWidth / 2);
      const frameH = sheet.naturalHeight;
      const frameIdx = flying
        ? Math.floor(time * 6.5) % 2
        : this.storkChirpTimer > 0
        ? 1
        : 0;

      // Mathematically matched bird size across carry (73px), free flight (74px), and upright perch (56px)!
      const drawH = flying ? 74 : 56;
      const drawW = Math.round((frameW / frameH) * drawH);

      ctx.save();
      const hopArc = !flying && this.storkHopTimer > 0
        ? Math.sin((this.storkHopTimer / 0.36) * Math.PI) * 9
        : 0;
      ctx.translate(sx, Math.round(this.storkY - hopArc));
      if (flying && this.storkFacing < 0) {
        ctx.scale(-1, 1);
      }
      ctx.imageSmoothingEnabled = false;
      // When perched, align feet (97% down sprite height) flush onto the wooden top beam!
      const drawY = flying ? Math.round(-drawH / 2) : Math.round(-drawH * 0.97);
      ctx.drawImage(
        sheet,
        frameIdx * frameW,
        0,
        frameW,
        frameH,
        Math.round(-drawW / 2),
        drawY,
        drawW,
        drawH
      );
      ctx.restore();
    }

    /** Draw orbiting Golden 4-Leaf Clover & sparkle aura around Iza when Lucky Charm is equipped! */
    drawLuckyCharmAura(ctx, girl, cameraX, time) {
      if (!this.luckyCharmActive || !girl) return;
      const cx = girl.x - cameraX;
      const cy = girl.y - girl.hitboxH * 0.58;
      const angle = time * 2.1;
      const ox = Math.cos(angle) * 34;
      const oy = Math.sin(angle * 1.5) * 14 - 16;
      const px = Math.round(cx + ox);
      const py = Math.round(cy + oy);

      ctx.save();
      // Soft golden halo
      const glow = ctx.createRadialGradient(px, py, 2, px, py, 16);
      glow.addColorStop(0, "rgba(255, 232, 128, 0.55)");
      glow.addColorStop(1, "rgba(255, 209, 102, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, 16, 0, Math.PI * 2);
      ctx.fill();

      // Crisp pixel 4-leaf golden clover
      ctx.fillStyle = "#52b788";
      ctx.fillRect(px, py + 3, 2, 5);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(px - 4, py - 4, 4, 4);
      ctx.fillRect(px + 1, py - 4, 4, 4);
      ctx.fillRect(px - 4, py + 1, 4, 4);
      ctx.fillRect(px + 1, py + 1, 4, 4);
      ctx.fillStyle = "#fff8d6";
      ctx.fillRect(px - 2, py - 2, 2, 2);
      ctx.fillRect(px + 2, py - 2, 2, 2);

      // Tiny twinkling companion sparkle on the opposite side
      const spX = Math.round(cx - ox * 0.85);
      const spY = Math.round(cy - oy * 0.65 - 12);
      if (Math.sin(time * 6) > 0) {
        ctx.fillStyle = "#fff3b0";
        ctx.fillRect(spX - 2, spY, 5, 1);
        ctx.fillRect(spX, spY - 2, 1, 5);
      }
      ctx.restore();
    }

    _drawSpeechBubble(ctx, cx, cy, text) {
      ctx.save();
      ctx.font = '700 12px "Nunito", sans-serif';
      const w = Math.max(110, ctx.measureText(text).width + 24);
      const h = 30;
      const x = Math.round(cx - w / 2);
      const y = Math.round(cy - h);

      ctx.fillStyle = "rgba(255, 248, 252, 0.96)";
      ctx.strokeStyle = "#ff7597";
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, 8);
      else ctx.rect(x, y, w, h);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#4a2545";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, cx, y + h / 2);
      ctx.restore();
    }

    _drawPromptBadge(ctx, cx, y, label, viewW) {
      ctx.save();
      ctx.font = '700 11px "Nunito", sans-serif';
      const padX = 12;
      const bw = Math.ceil(ctx.measureText(label).width + padX * 2);
      const bh = 26;
      const clampedCx = Math.max(bw / 2 + 12, Math.min(viewW - bw / 2 - 12, cx));
      const bx = Math.round(clampedCx - bw / 2);
      const by = Math.round(y);

      ctx.fillStyle = "rgba(38, 20, 52, 0.92)";
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 8);
      else ctx.rect(bx, by, bw, bh);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fff8e8";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, clampedCx, by + bh / 2);
      ctx.restore();
    }
  }

  PW.ChraDeliverySystem = ChraDeliverySystem;
})(window.PixelWorld);
