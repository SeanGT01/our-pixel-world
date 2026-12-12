/**
 * ============================================================================
 *  SPRITES.JS — Pixel-Art Sprite & Sprite-Sheet Animation Manager
 * ============================================================================
 *  Supports both individual character sprite strips (idle, walk, jump) and
 *  unified couple animation strips (hug/kiss embrace, piggyback mount,
 *  piggyback idle, and 10-frame piggyback walk cycle), with automatic
 *  fallback to single-image procedural animation if any sheet is null.
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { STATES } = PW;

  // All HD strips share a 264px height scaled cleanly to 158px world height
  // (2x HiDPI source density so characters stay razor-sharp on Retina phones & laptops!)
  const STRIP_DRAW_H = 158;
  const SINGLE_DRAW_W = Math.round((128 / 264) * STRIP_DRAW_H); // 77px
  const COUPLE_DRAW_W = Math.round((256 / 264) * STRIP_DRAW_H); // 153px

  /**
   * Individual character sprite-sheet manifest (2x HD 128x264 frames).
   * Any entry left as `null` falls back to the base image + procedural motion.
   */
  const SPRITE_SHEETS = {
    boy: {
      idle: {
        src: "assets/sprites/boy_idle.png?v=22",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 3.8,
      },
      walk: {
        src: "assets/sprites/boy_walk.png?v=22",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 8,
        fps: 10,
        defaultFacing: 1,
      },
      walkBlink: {
        src: "assets/sprites/boy_walk_blink.png?v=33",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 8,
        fps: 10,
        defaultFacing: 1,
      },
      sit: {
        src: "assets/sprites/boy_sit.png?v=22",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 2,
        noFlip: true,
      },
      swing: {
        src: "assets/sprites/boy_swing.png?v=5",
        frameWidth: 144,
        frameHeight: 264,
        drawWidth: Math.round((SINGLE_DRAW_W * 144) / 128),
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 4,
        noFlip: true,
      },
      happy: {
        src: "assets/sprites/boy_happy.png?v=34",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 1,
        fps: 1,
      },
      blink: {
        src: "assets/sprites/boy_blink.png?v=30",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 1,
        fps: 1,
      },
      eat: {
        src: "assets/sprites/boy_eat.png?v=1",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 2,
      },
      allergy: {
        src: "assets/sprites/boy_allergy.png?v=1",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 2.5,
      },
      medicine: {
        src: "assets/sprites/boy_medicine.png?v=1",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 2,
      },
      throw: {
        src: "assets/sprites/boy_throw.png?v=3",
        frameWidth: 144,
        frameHeight: 264,
        drawWidth: Math.round((SINGLE_DRAW_W * 144) / 128),
        drawHeight: STRIP_DRAW_H,
        frames: 8,
        fps: 11,
        defaultFacing: 1,
      },
      throwFish: {
        src: "assets/sprites/boy_throw_fish.png?v=1",
        frameWidth: 144,
        frameHeight: 264,
        drawWidth: Math.round((SINGLE_DRAW_W * 144) / 128),
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 7,
        defaultFacing: 1,
      },
      throwBone: {
        src: "assets/sprites/boy_throw_bone.png?v=1",
        frameWidth: 144,
        frameHeight: 264,
        drawWidth: Math.round((SINGLE_DRAW_W * 144) / 128),
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 7,
        defaultFacing: 1,
      },
      fetchCheer: {
        src: "assets/sprites/boy_fetch_cheer.png?v=2",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 3,
      },
      jump: null,
    },
    girl: {
      idle: {
        src: "assets/sprites/girl_idle.png?v=22",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 3.8,
      },
      walk: {
        src: "assets/sprites/girl_walk.png?v=22",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 8,
        fps: 10,
        defaultFacing: 1,
      },
      walkBlink: {
        src: "assets/sprites/girl_walk_blink.png?v=31",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 8,
        fps: 10,
        defaultFacing: 1,
      },
      scissorsIdle: {
        src: "assets/sprites/girl_scissors_idle.png?v=2",
        frameWidth: 144,
        frameHeight: 264,
        drawWidth: Math.round((SINGLE_DRAW_W * 144) / 128),
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 3.4,
        defaultFacing: 1,
      },
      scissorsWalk: {
        src: "assets/sprites/girl_scissors_walk.png?v=3",
        frameWidth: 144,
        frameHeight: 264,
        drawWidth: Math.round((SINGLE_DRAW_W * 144) / 128),
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 7.2,
        defaultFacing: 1,
      },
      sit: {
        src: "assets/sprites/girl_sit.png?v=22",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 2,
        noFlip: true,
      },
      swing: {
        src: "assets/sprites/girl_swing.png?v=5",
        frameWidth: 144,
        frameHeight: 264,
        drawWidth: Math.round((SINGLE_DRAW_W * 144) / 128),
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 4,
        noFlip: true,
      },
      happy: {
        src: "assets/sprites/girl_happy.png?v=34",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 1,
        fps: 1,
      },
      blink: {
        src: "assets/sprites/girl_blink.png?v=31",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 1,
        fps: 1,
      },
      eat: {
        src: "assets/sprites/girl_eat.png?v=1",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 2,
      },
      worried: {
        src: "assets/sprites/girl_worried.png?v=1",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 2.2,
      },
      relief: {
        src: "assets/sprites/girl_relief.png?v=1",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 2,
      },
      throw: {
        src: "assets/sprites/girl_throw.png?v=5",
        frameWidth: 144,
        frameHeight: 264,
        drawWidth: Math.round((SINGLE_DRAW_W * 144) / 128),
        drawHeight: STRIP_DRAW_H,
        frames: 8,
        fps: 11,
        defaultFacing: 1,
      },
      throwFish: {
        src: "assets/sprites/girl_throw_fish.png?v=3",
        frameWidth: 144,
        frameHeight: 264,
        drawWidth: Math.round((SINGLE_DRAW_W * 144) / 128),
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 7,
        defaultFacing: 1,
      },
      throwBone: {
        src: "assets/sprites/girl_throw_bone.png?v=3",
        frameWidth: 144,
        frameHeight: 264,
        drawWidth: Math.round((SINGLE_DRAW_W * 144) / 128),
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 7,
        defaultFacing: 1,
      },
      fetchCheer: {
        src: "assets/sprites/girl_fetch_cheer.png?v=2",
        frameWidth: 128,
        frameHeight: 264,
        drawWidth: SINGLE_DRAW_W,
        drawHeight: STRIP_DRAW_H,
        frames: 4,
        fps: 3,
      },
      jump: null,
    },
  };

  /**
   * Unified couple animation strips (2x HD 256x264 frames).
   */
  const COUPLE_SHEETS = {
    hug: {
      src: "assets/sprites/couple_hug.png?v=23",
      frameWidth: 256,
      frameHeight: 264,
      drawWidth: COUPLE_DRAW_W,
      drawHeight: STRIP_DRAW_H,
      frames: 4,
      fps: 5,
    },
    kiss: {
      src: "assets/sprites/couple_kiss.png?v=23",
      frameWidth: 256,
      frameHeight: 264,
      drawWidth: COUPLE_DRAW_W,
      drawHeight: STRIP_DRAW_H,
      frames: 4,
      fps: 5,
    },
    carryMount: {
      src: "assets/sprites/couple_carry_mount.png?v=23",
      frameWidth: 256,
      frameHeight: 264,
      drawWidth: COUPLE_DRAW_W,
      drawHeight: STRIP_DRAW_H,
      frames: 2,
      fps: 6.5,
    },
    carryIdle: {
      src: "assets/sprites/couple_carry_idle.png?v=24",
      frameWidth: 256,
      frameHeight: 264,
      drawWidth: COUPLE_DRAW_W,
      drawHeight: STRIP_DRAW_H,
      frames: 2,
      fps: 2.2,
    },
    carryWalk: {
      src: "assets/sprites/couple_carry_walk.png?v=23",
      frameWidth: 256,
      frameHeight: 264,
      drawWidth: COUPLE_DRAW_W,
      drawHeight: STRIP_DRAW_H,
      frames: 4,
      fps: 7.5,
    },
    holdWalk: {
      src: "assets/sprites/couple_hold_walk.png?v=1",
      frameWidth: 256,
      frameHeight: 264,
      drawWidth: COUPLE_DRAW_W,
      drawHeight: STRIP_DRAW_H,
      frames: 4,
      fps: 7.5,
    },
    holdWalkBoy: {
      src: "assets/sprites/couple_hold_walk_boy.png?v=1",
      frameWidth: 256,
      frameHeight: 264,
      drawWidth: COUPLE_DRAW_W,
      drawHeight: STRIP_DRAW_H,
      frames: 4,
      fps: 7.5,
    },
    swing: {
      src: "assets/sprites/couple_swing.png?v=1",
      frameWidth: 256,
      frameHeight: 264,
      drawWidth: COUPLE_DRAW_W,
      drawHeight: STRIP_DRAW_H,
      frames: 4,
      fps: 4,
    },
    backFireworks: {
      src: "assets/sprites/couple_back_fireworks.png?v=1",
      frameWidth: 256,
      frameHeight: 264,
      drawWidth: COUPLE_DRAW_W,
      drawHeight: STRIP_DRAW_H,
      frames: 2,
      fps: 2,
    },
  };

  class SpriteManager {
    constructor() {
      this.baseImages = {
        boy: this._loadImage("assets/boy.png"),
        girl: this._loadImage("assets/girl.png"),
      };
      this.magicScissorsImg = this._loadImage("assets/sprites/magic_scissors.png?v=1");

      // Preload individual character sheets
      this.sheets = { boy: {}, girl: {} };
      for (const charKey of ["boy", "girl"]) {
        const defs = SPRITE_SHEETS[charKey];
        for (const [animName, spec] of Object.entries(defs)) {
          if (spec && spec.src) {
            this.sheets[charKey][animName] = {
              ...spec,
              img: this._loadImage(spec.src),
            };
          }
        }
      }

      // Preload unified couple animation sheets
      this.coupleSheets = {};
      for (const [key, spec] of Object.entries(COUPLE_SHEETS)) {
        if (spec && spec.src) {
          this.coupleSheets[key] = {
            ...spec,
            img: this._loadImage(spec.src),
          };
        }
      }
    }

    _loadImage(src) {
      const img = new Image();
      img.decoding = "async";
      img.src = src;
      // Pre-decode silently during intro so first-frame world entry has zero GPU upload stutter
      if (typeof img.decode === "function") {
        img.decode().catch(() => {});
      }
      return img;
    }

    _isReady(sheet) {
      return Boolean(sheet && sheet.img && sheet.img.complete && sheet.img.naturalWidth > 0);
    }

    hasCoupleSheet(key) {
      return this._isReady(this.coupleSheets[key]);
    }

    /** Pick best available sheet for an individual character */
    _resolveCharSheet(char) {
      const charSheets = this.sheets[char.id] || {};
      if (char.state === STATES.MEDICINE && this._isReady(charSheets.medicine)) {
        return { sheet: charSheets.medicine, anim: "medicine" };
      }
      if (char.state === STATES.EATING && this._isReady(charSheets.eat)) {
        return { sheet: charSheets.eat, anim: "eat" };
      }
      if (char.state === STATES.SWINGING && this._isReady(charSheets.swing)) {
        return { sheet: charSheets.swing, anim: "swing" };
      }
      if (
        (char.state === STATES.SITTING || char.state === STATES.SWINGING) &&
        this._isReady(charSheets.sit)
      ) {
        return { sheet: charSheets.sit, anim: "sit" };
      }
      if (char.throwTimer > 0) {
        if (char.throwKind === "fish" && this._isReady(charSheets.throwFish)) {
          return { sheet: charSheets.throwFish, anim: "throwTreat" };
        }
        if (char.throwKind === "bone" && this._isReady(charSheets.throwBone)) {
          return { sheet: charSheets.throwBone, anim: "throwTreat" };
        }
        if (this._isReady(charSheets.throw)) {
          return { sheet: charSheets.throw, anim: "throw" };
        }
      }
      if (char.hasAllergy && char.state === STATES.IDLE && this._isReady(charSheets.allergy)) {
        return { sheet: charSheets.allergy, anim: "allergy" };
      }
      if (char.reliefTimer > 0 && char.state === STATES.IDLE && this._isReady(charSheets.relief)) {
        return { sheet: charSheets.relief, anim: "relief" };
      }
      if (char.worriedAboutPartner && char.state === STATES.IDLE && this._isReady(charSheets.worried)) {
        return { sheet: charSheets.worried, anim: "worried" };
      }
      if (char.fetchCheerTimer > 0 && char.state === STATES.IDLE && this._isReady(charSheets.fetchCheer)) {
        return { sheet: charSheets.fetchCheer, anim: "fetchCheer" };
      }
      if (char.catReactTimer > 0 && char.state === STATES.IDLE && this._isReady(charSheets.happy)) {
        return { sheet: charSheets.happy, anim: "happy" };
      }
      if (char.id === "girl" && char.scissorsEquipped) {
        if (char.state === STATES.WALKING && this._isReady(charSheets.scissorsWalk)) {
          return { sheet: charSheets.scissorsWalk, anim: "walk" };
        }
        if (char.state === STATES.JUMPING && this._isReady(charSheets.scissorsWalk)) {
          return { sheet: charSheets.scissorsWalk, anim: "jump_stride" };
        }
        if (char.state === STATES.IDLE && !char.worriedAboutPartner && this._isReady(charSheets.scissorsIdle)) {
          return { sheet: charSheets.scissorsIdle, anim: "idle" };
        }
      }
      if (char.state === STATES.IDLE && char.isBlinking && this._isReady(charSheets.blink)) {
        return { sheet: charSheets.blink, anim: "blink" };
      }
      if (char.state === STATES.WALKING) {
        if (char.isBlinking && this._isReady(charSheets.walkBlink)) {
          return { sheet: charSheets.walkBlink, anim: "walk" };
        }
        if (this._isReady(charSheets.walk)) {
          return { sheet: charSheets.walk, anim: "walk" };
        }
      }
      if (char.state === STATES.JUMPING) {
        if (this._isReady(charSheets.jump)) return { sheet: charSheets.jump, anim: "jump" };
        // Use stride frame for girl jump so her pose looks dynamic in mid-air
        if (this._isReady(charSheets.walk)) return { sheet: charSheets.walk, anim: "jump_stride" };
      }
      if (this._isReady(charSheets.idle)) {
        return { sheet: charSheets.idle, anim: "idle" };
      }
      return { sheet: null, anim: "base" };
    }

    /**
     * Draw an individual character with crisp pixel rendering.
     */
    drawCharacter(ctx, char, screenX, screenGroundY, time) {
      const { sheet, anim } = this._resolveCharSheet(char);
      const img = sheet ? sheet.img : this.baseImages[char.id];
      if (!img || !img.complete || img.naturalWidth === 0) return;

      // Ground shadow (skip when carried high, seated on bench, or swinging)
      if (
        char.state !== STATES.CARRIED &&
        char.state !== STATES.SITTING &&
        char.state !== STATES.SWINGING
      ) {
        const jumpLift = Math.max(0, char.groundY - char.y);
        const shadowScale = Math.max(0.45, 1 - jumpLift / 220);
        ctx.save();
        ctx.fillStyle = "rgba(18, 10, 32, 0.34)";
        ctx.beginPath();
        ctx.ellipse(
          Math.round(screenX),
          Math.round(screenGroundY + 2),
          22 * shadowScale,
          6 * shadowScale,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
      }

      let scaleX = 1;
      let scaleY = 1;
      let offsetY = 0;
      let offsetX = 0;
      let tilt = 0;
      const phase = char.animTime;

      if (char.state === STATES.IDLE) {
        if (!sheet) {
          const breath = Math.sin(time * 2.6 + (char.id === "boy" ? 0 : 1.3));
          scaleY = 1 + breath * 0.018;
          scaleX = 1 - breath * 0.01;
        }
      } else if (char.state === STATES.WALKING) {
        const stride = Math.sin(phase * 11);
        // Lighter bounce when real walk frames are present, full procedural bounce otherwise
        const bobAmp = anim === "walk" ? 3.5 : 6.5;
        const tiltAmp = anim === "walk" ? 0.025 : 0.045;
        offsetY = -Math.abs(stride) * bobAmp;
        tilt = stride * tiltAmp;
        if (anim !== "walk") {
          scaleY = 1 + Math.abs(stride) * 0.025 - 0.012;
          scaleX = 1 - Math.abs(stride) * 0.018 + 0.01;
        }
      } else if (char.state === STATES.JUMPING) {
        const vyRatio = Math.max(-1, Math.min(1, char.vy / 680));
        scaleY = 1 - vyRatio * 0.085;
        scaleX = 1 + vyRatio * 0.065;
        tilt = char.facing * 0.04;
      } else if (char.state === STATES.INTERACTING) {
        const pulse = Math.sin(phase * 5.5);
        scaleX = 1.04 + pulse * 0.02;
        scaleY = 0.96 - pulse * 0.02;
        tilt = char.facing * 0.07;
      } else if (char.state === STATES.SITTING) {
        // Gentle cozy breathing while seated on the front-facing bench
        const sitT = char.sitTime || 0;
        const breath = Math.sin(time * 2.4 + (char.id === "boy" ? 0 : 0.8));
        scaleY = 1 + breath * 0.012;
        offsetY = sitT < 0.2 ? -4 * (1 - sitT / 0.2) : -2;
      } else if (char.state === STATES.SWINGING) {
        // Front-and-back 3D perspective depth scaling (grows coming forward, shrinks receding back!)
        const sc = char.swingScale || 1;
        const z = char.swingZ || 0;
        scaleX = sc;
        scaleY = sc * (1 + Math.max(0, z) * 0.025);
        tilt = 0;
        offsetY = -2 * sc;
      } else if (char.state === STATES.MEDICINE) {
        // Gentle relieved lift once Cetirizine kicks in (Frame 3 thumbs-up!)
        const mt = char.medicineElapsed || 0;
        if (mt >= 2.5) {
          const hop = Math.abs(Math.sin((mt - 2.5) * 7.5)) * 3.5;
          offsetY = -hop;
          scaleY = 1 + Math.sin((mt - 2.5) * 7.5) * 0.015;
        }
      } else if (char.state === STATES.EATING) {
        // Cozy happy bounce while chewing & savoring takoyaki
        const et = char.eatElapsed || 0;
        const chewBounce = Math.abs(Math.sin(et * 6.5)) * 2.2;
        scaleY = 1 + Math.sin(et * 6.5) * 0.015;
        scaleX = 1 - Math.sin(et * 6.5) * 0.01;
        offsetY = -chewBounce;
      } else if (char.state === STATES.CARRIED) {
        tilt = char.facing * 0.08;
        scaleX = 0.96;
        scaleY = 0.96;
      }

      // Landing squash punch
      if (char.landingSquash > 0) {
        const sq = char.landingSquash / 0.14;
        scaleY *= 1 - sq * 0.12;
        scaleX *= 1 + sq * 0.1;
      }

      // Cute happy bounce when reacting to petting Cloud
      if (char.catReactTimer > 0 && char.state !== STATES.JUMPING) {
        const reactBounce = Math.abs(Math.sin(char.catReactTimer * 9)) * 4.5 * Math.min(1, char.catReactTimer);
        offsetY -= reactBounce;
      }

      // Nervous itchy shiver right when Sean's allergy starts!
      if (anim === "allergy" && (char.allergyElapsed || 0) < 1.0) {
        offsetX += Math.sin((char.allergyElapsed || 0) * 34) * 1.4;
      } else if (anim === "worried" && (char.worriedElapsed || 0) < 0.85) {
        // Tiny worried gasp hop when Iza sees Sean's allergy
        offsetY -= Math.sin(((char.worriedElapsed || 0) / 0.85) * Math.PI) * 3.0;
      } else if (anim === "relief") {
        // Gentle anime exhale shoulder drop on "phew~", then cheerful relieved bounce
        const rt = char.reliefElapsed || 0;
        if (rt >= 0.55 && rt < 1.35) {
          scaleY *= 0.982;
          offsetY += 1.2;
        } else if (rt >= 2.05) {
          offsetY -= Math.abs(Math.sin((rt - 2.05) * 7.0)) * 3.2;
        }
      } else if (anim === "throw" || anim === "throwTreat") {
        // Subtle hop accent right on the release beat (poses already have full athletic lean!)
        const tt = char.throwElapsed || 0;
        if (tt >= 0.28 && tt < 0.41) {
          offsetY -= 1.8;
        }
      } else if (anim === "fetchCheer") {
        // Joyful celebratory bounce when Chope or Panda brings the ball back!
        const ft = char.fetchCheerElapsed || 0;
        const bounce = Math.abs(Math.sin(ft * 7.8)) * 3.4 * Math.min(1, char.fetchCheerTimer);
        offsetY -= bounce;
        scaleY *= 1 + Math.sin(ft * 7.8) * 0.015;
      }

      const sheetFacing = (sheet && sheet.defaultFacing) || char.defaultFacing;
      const flipH = sheet && sheet.noFlip ? 1 : char.facing !== sheetFacing ? -1 : 1;
      const drawW = sheet ? sheet.drawWidth : char.drawWidth;
      const drawH = sheet ? sheet.drawHeight : char.drawHeight;
      const feetY = screenGroundY - (char.groundY - char.y) + offsetY;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(screenX + offsetX), Math.round(feetY));
      ctx.rotate(tilt);
      ctx.scale(flipH * scaleX, scaleY);

      let frameIdx = 0;
      if (sheet) {
        if (anim === "medicine") {
          // Choreographed Cetirizine cure: Hold pill -> Drink water -> Healing sparkles -> Cured thumbs-up!
          const mt = char.medicineElapsed || 0;
          if (mt < 0.85) frameIdx = 0;
          else if (mt < 1.70) frameIdx = 1;
          else if (mt < 2.50) frameIdx = 2;
          else frameIdx = 3;
        } else if (anim === "allergy") {
          // Shocked "Oh no!" first second, then itchy cheek-scratching & dizzy loop
          const at = char.allergyElapsed || 0;
          if (at < 1.0) {
            frameIdx = 0;
          } else {
            const seq = [1, 2, 1, 3];
            frameIdx = seq[Math.floor((at - 1.0) * 1.9) % seq.length];
          }
        } else if (anim === "worried") {
          // Concerned gasp first second, then fretting/fidgeting loop
          const wt = char.worriedElapsed || 0;
          if (wt < 1.0) {
            frameIdx = 0;
          } else {
            const seq = [1, 2, 3, 2];
            frameIdx = seq[Math.floor((wt - 1.0) * 1.6) % seq.length];
          }
        } else if (anim === "relief") {
          // Choreographed anime "phew~" relief: hand on heart -> air puff -> dissipating -> ^ ^ happy!
          const rt = char.reliefElapsed || 0;
          if (rt < 0.55) frameIdx = 0;
          else if (rt < 1.35) frameIdx = 1;
          else if (rt < 2.05) frameIdx = 2;
          else frameIdx = 3;
        } else if (anim === "throwTreat") {
          // Crisp 4-frame pet-treat throw (fish or bone): Raise (0) -> Wind-up (1) -> Release! (2 @ 0.28s) -> Follow-through smile (3)
          const tt = char.throwElapsed || 0;
          if (tt < 0.14) frameIdx = 0;
          else if (tt < 0.28) frameIdx = 1;
          else if (tt < 0.46) frameIdx = 2;
          else frameIdx = 3;
        } else if (anim === "throw") {
          const tt = char.throwElapsed || 0;
          if (sheet.frames <= 4) {
            // Crisp 4-frame ball throw (Iza): Raise (0) -> Wind-up (1) -> Release! (2 @ 0.28s) -> Follow-through (3)
            if (tt < 0.14) frameIdx = 0;
            else if (tt < 0.28) frameIdx = 1;
            else if (tt < 0.46) frameIdx = 2;
            else frameIdx = 3;
          } else {
            // Smooth 7-step throw from the 8-frame HD sheet (Sean): Hold (0) -> Wind-up (2) -> Swing (3) -> Release! (4) -> Follow-through (5, 6) -> Recover (7)
            if (tt < 0.10) frameIdx = 0;
            else if (tt < 0.21) frameIdx = 2;
            else if (tt < 0.29) frameIdx = 3;
            else if (tt < 0.40) frameIdx = 4;
            else if (tt < 0.49) frameIdx = 5;
            else if (tt < 0.58) frameIdx = 6;
            else frameIdx = 7;
          }
        } else if (anim === "fetchCheer") {
          // Joyful "Good girl!!" celebration: Excited grin -> Happy hop -> Proud cheer -> Heart bounce!
          const ft = char.fetchCheerElapsed || 0;
          if (ft < 0.36) frameIdx = 0;
          else if (ft < 0.78) frameIdx = 1;
          else if (ft < 1.28) frameIdx = 2;
          else if (ft < 1.78) frameIdx = 3;
          else frameIdx = Math.floor((ft - 1.78) * 3.0) % 2 === 0 ? 2 : 3;
        } else if (anim === "eat") {
          // Choreographed 2-bite eating takoyaki cycle: Hold -> Bite -> Chew -> Blissful ^ ^ (x2)
          const et = char.eatElapsed || 0;
          if (et < 0.65) frameIdx = 0;
          else if (et < 1.25) frameIdx = 1;
          else if (et < 1.85) frameIdx = 2;
          else if (et < 2.40) frameIdx = 3;
          else if (et < 2.85) frameIdx = 0;
          else if (et < 3.35) frameIdx = 1;
          else if (et < 3.80) frameIdx = 2;
          else frameIdx = 3;
        } else if (anim === "swing") {
          // Seamless unified Nano Banana solo swing frames driven by 3D Z depth + spring-damper follow-through!
          const z = char.swingZ || 0;
          const hf = char.hairFlow || 0;
          const flutter = char.hairFlutter || 0;
          const drive = z * 0.68 + hf * 0.24;
          if (drive < -0.14) frameIdx = 0;
          else if (drive <= 0.14) frameIdx = 1;
          else if (drive <= 0.36) frameIdx = 2;
          else frameIdx = 3;

          ctx.drawImage(
            img,
            frameIdx * sheet.frameWidth,
            0,
            sheet.frameWidth,
            sheet.frameHeight,
            -drawW / 2,
            -drawH,
            drawW,
            drawH
          );

          // Real-time 60 FPS fluttering stray hair wisps at Iza's bob ends / Sean's side curls
          if (hf > 0.24) {
            const windMag = Math.min(1, (hf - 0.24) / 1.1);
            const wispWave1 = Math.sin(flutter * 1.15) * 2.1 * windMag;
            const wispWave2 = Math.cos(flutter * 1.45 + 0.8) * 1.8 * windMag;
            if (char.id === "girl") {
              const tipY = -drawH * 0.56 - windMag * 3.2;
              const spread = 28 + windMag * 6.5;
              for (const side of [-1, 1]) {
                const wx = Math.round(side * spread + side * wispWave1 * 0.45);
                const wy = Math.round(tipY + (side === -1 ? wispWave1 : wispWave2));
                ctx.fillStyle = "#2e1417";
                ctx.fillRect(wx - 2, wy - 1, 5, 4);
                ctx.fillStyle = "#562d25";
                ctx.fillRect(wx - 1, wy, 3, 2);
                ctx.fillStyle = "#764234";
                ctx.fillRect(wx, wy, 1, 1);
              }
            } else {
              const tipY = -drawH * 0.72 - windMag * 2.2;
              const spread = 24 + windMag * 3.5;
              for (const side of [-1, 1]) {
                const wx = Math.round(side * spread + side * wispWave1 * 0.4);
                const wy = Math.round(tipY + (side === -1 ? wispWave1 : wispWave2) * 0.7);
                ctx.fillStyle = "#1d1216";
                ctx.fillRect(wx - 1, wy - 1, 4, 3);
                ctx.fillStyle = "#3c2b2c";
                ctx.fillRect(wx, wy, 2, 1);
              }
            }
          }
          frameIdx = -1; // Already drawn above
        } else if (anim === "sit") {
          const st = char.sitTime || 0;
          if (st < 0.22) {
            frameIdx = 0; // Bending knees sit-down transition
          } else if (st < 0.55) {
            frameIdx = 1; // Settling into seat
          } else if (char.catReactTimer > 0) {
            frameIdx = 2; // Happy beaming closed-eye smile reacting to Cloud!
          } else if (char.sittingTogether) {
            // Cozy cuddling lean when both Sean & Iza sit together!
            frameIdx = Math.sin(time * 1.1) > -0.45 ? 3 : 2;
          } else {
            // Solo sitting: relaxed seated with occasional warm smile
            frameIdx = Math.sin(time * 1.2) > 0.45 ? 2 : 1;
          }
        } else if (anim === "jump_stride") {
          frameIdx = 1; // Mid-stride airborne frame
        } else {
          frameIdx = Math.floor(phase * (sheet.fps || 6)) % (sheet.frames || 1);
        }
        if (frameIdx >= 0) {
          ctx.drawImage(
            img,
            frameIdx * sheet.frameWidth,
            0,
            sheet.frameWidth,
            sheet.frameHeight,
            -drawW / 2,
            -drawH,
            drawW,
            drawH
          );
        }
      } else {
        ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);
      }

      // Keep subtle visible allergy spots on Sean's face even while walking/jumping before he takes Cetirizine
      if (char.hasAllergy && anim !== "allergy" && anim !== "medicine" && anim !== "eat") {
        ctx.fillStyle = "rgba(255, 72, 98, 0.78)";
        ctx.fillRect(-10, -drawH * 0.65, 3, 3);
        ctx.fillRect(-4, -drawH * 0.63, 3, 2);
        ctx.fillRect(5, -drawH * 0.65, 3, 3);
        ctx.fillRect(10, -drawH * 0.62, 2, 2);
      }

      // Fallback icon overlay ONLY if the dedicated Nano Banana scissors sprite sheets aren't loaded yet
      if (
        char.id === "girl" &&
        char.scissorsEquipped &&
        !char.worriedAboutPartner &&
        !this._isReady(this.sheets.girl?.scissorsIdle) &&
        (char.state === STATES.IDLE || char.state === STATES.WALKING || char.state === STATES.JUMPING) &&
        this.magicScissorsImg &&
        this.magicScissorsImg.complete &&
        this.magicScissorsImg.naturalWidth > 0
      ) {
        let handX = 15.5;
        let handY = -49.5;
        let handRot = 0.06;

        if (anim === "walk" || anim === "jump_stride") {
          // Exact per-frame measured hand sockets for girl_walk.png (8 frames) so scissors swing naturally with her arm
          const walkSockets = [
            { x: 21.0, y: -54.5, r: 0.18 },
            { x: 16.0, y: -54.5, r: 0.11 },
            { x: 15.5, y: -54.5, r: 0.09 },
            { x: 13.0, y: -54.5, r: 0.03 },
            { x: 0.5,  y: -54.0, r: -0.14 },
            { x: 3.0,  y: -53.5, r: -0.09 },
            { x: 1.5,  y: -53.5, r: -0.12 },
            { x: -4.5, y: -53.5, r: -0.22 },
          ];
          const wIdx = Math.max(0, frameIdx) % walkSockets.length;
          const sock = walkSockets[wIdx];
          handX = sock.x;
          handY = sock.y;
          handRot = sock.r;
        } else if (char.state === STATES.JUMPING) {
          handX = 17.5;
          handY = -54.0;
          handRot = -0.12;
        } else {
          // Subtle natural hand breathing micro-motion (staying solidly attached to her hand!)
          handY = -49.5 + Math.sin(time * 2.6 + 1.3) * 0.6;
          handRot = 0.08 + Math.sin(time * 2.6 + 1.3) * 0.025;
        }

        const scSize = 27;
        ctx.save();
        ctx.translate(handX, handY);
        ctx.rotate(handRot);
        // Anchor the scissors' pink finger-ring handle directly inside her palm
        ctx.drawImage(this.magicScissorsImg, -scSize * 0.27, -scSize * 0.73, scSize, scSize);

        // Crisp pixel-art fingers wrapped over the scissors handle in Iza's exact skin tone (#f9c4aa)
        ctx.fillStyle = "#3a1e1a";
        ctx.fillRect(-3, -2, 7, 5);
        ctx.fillStyle = "#f9c4aa";
        ctx.fillRect(-2, -1, 5, 3);
        ctx.fillStyle = "#d99b82";
        ctx.fillRect(-2, 1, 5, 1);

        // Subtle enchanted glint near the golden blade tips
        if (Math.sin(time * 7.5) > 0.45) {
          ctx.fillStyle = "#fff8d6";
          ctx.fillRect(12, -16, 4, 2);
          ctx.fillRect(13, -17, 2, 4);
        }
        ctx.restore();
      }

      ctx.restore();
    }

    /**
     * Draw a unified couple sprite-sheet frame (Hug/Kiss embrace, Piggyback mount,
     * Piggyback idle, or 10-frame Piggyback walk cycle).
     *
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} opts - { sheetKey, screenX, groundY, facing, frameIdx, scaleX, scaleY, offsetY, showBlush }
     */
    drawCoupleSheet(ctx, opts) {
      const sheet = this.coupleSheets[opts.sheetKey];
      if (!this._isReady(sheet)) return false;

      const frameIdx = Math.max(0, Math.min(sheet.frames - 1, opts.frameIdx || 0));
      const drawW = sheet.drawWidth;
      const drawH = sheet.drawHeight;
      const flipH = opts.facing === -1 ? -1 : 1;
      const scaleX = opts.scaleX || 1;
      const scaleY = opts.scaleY || 1;
      const offsetY = opts.offsetY || 0;
      const jumpLift = Math.max(0, opts.jumpLift || 0);
      const tilt = opts.tilt || 0;
      const shadowScale = Math.max(0.45, 1 - jumpLift / 220);

      // Ground shadow beneath couple (shrinks naturally when jumping together!)
      ctx.save();
      ctx.fillStyle = "rgba(18, 10, 32, 0.36)";
      ctx.beginPath();
      ctx.ellipse(
        Math.round(opts.screenX),
        Math.round(opts.groundY + 2),
        (opts.sheetKey === "hug" ? 32 : 28) * shadowScale,
        6.5 * shadowScale,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(opts.screenX), Math.round(opts.groundY - jumpLift + offsetY));
      if (tilt) ctx.rotate(tilt);
      ctx.scale(flipH * scaleX, scaleY);

      ctx.drawImage(
        sheet.img,
        frameIdx * sheet.frameWidth,
        0,
        sheet.frameWidth,
        sheet.frameHeight,
        -drawW / 2,
        -drawH,
        drawW,
        drawH
      );

      // Extra rosy glow cheeks during Kiss
      if (opts.showBlush) {
        ctx.fillStyle = "rgba(255, 86, 138, 0.45)";
        ctx.fillRect(-10, -drawH * 0.65, 8, 4);
        ctx.fillRect(6, -drawH * 0.63, 8, 4);
      }

      ctx.restore();
      return true;
    }

    /**
     * Draw the dedicated unified Couple Swinging Together sprite sheet (couple_swing.png)
     * in 3D front-and-back perspective with spring-driven follow-through & breeze hair wisps!
     */
    drawCoupleSwing(ctx, opts) {
      const sheet = this.coupleSheets.swing;
      if (!this._isReady(sheet)) return false;

      const drawW = sheet.drawWidth;
      const drawH = sheet.drawHeight;
      const sc = opts.scale || 1;
      const z = opts.z || 0;
      const hf = opts.hairFlow || 0;
      const flutter = opts.hairFlutter || 0;

      // Blend instantaneous Z depth with spring-damper hair/body follow-through for apex hang-time
      const drive = z * 0.68 + hf * 0.24;
      let frameIdx = 1;
      if (drive < -0.14) frameIdx = 0;
      else if (drive <= 0.14) frameIdx = 1;
      else if (drive <= 0.36) frameIdx = 2;
      else frameIdx = 3;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(opts.screenX), Math.round(opts.feetY - 2 * sc));
      ctx.scale(sc, sc * (1 + Math.max(0, z) * 0.025));

      ctx.drawImage(
        sheet.img,
        frameIdx * sheet.frameWidth,
        0,
        sheet.frameWidth,
        sheet.frameHeight,
        -drawW / 2,
        -drawH,
        drawW,
        drawH
      );

      // Subtle 60 FPS fluttering stray hair wisps on outer wind edges when swinging fast
      if (hf > 0.25) {
        const windMag = Math.min(1, (hf - 0.25) / 1.1);
        const w1 = Math.sin(flutter * 1.15) * 2.0 * windMag;
        const w2 = Math.cos(flutter * 1.45 + 0.7) * 1.7 * windMag;

        // Iza's outer right wavy hair tip flutter
        const gx = Math.round(48 + windMag * 5.5 + w1 * 0.4);
        const gy = Math.round(-drawH * 0.56 - windMag * 3.0 + w1);
        ctx.fillStyle = "#2e1417";
        ctx.fillRect(gx - 2, gy - 1, 5, 4);
        ctx.fillStyle = "#562d25";
        ctx.fillRect(gx - 1, gy, 3, 2);
        ctx.fillStyle = "#764234";
        ctx.fillRect(gx, gy, 1, 1);

        // Sean's outer left fluffy curl flutter
        const bx = Math.round(-44 - windMag * 3.2 - w2 * 0.35);
        const by = Math.round(-drawH * 0.72 - windMag * 2.0 + w2 * 0.7);
        ctx.fillStyle = "#1d1216";
        ctx.fillRect(bx - 1, by - 1, 4, 3);
        ctx.fillStyle = "#3c2b2c";
        ctx.fillRect(bx, by, 2, 1);
      }

      // Preserve Sean's allergy indicator dots if he swings before taking Cetirizine
      if (opts.seanHasAllergy) {
        ctx.fillStyle = "rgba(255, 72, 98, 0.78)";
        ctx.fillRect(-26, -drawH * 0.65, 3, 3);
        ctx.fillRect(-16, -drawH * 0.63, 3, 2);
      }

      ctx.restore();
      return true;
    }

    /**
     * Draw a crisp white pixel name tag floating cleanly above or below a character.
     */
    drawNameTag(ctx, name, screenX, posY, opts = {}) {
      if (!name) return;
      const fontSize = opts.fontSize || 14;
      const baseline = opts.baseline || "bottom";
      ctx.save();
      ctx.font = `700 ${fontSize}px "Pixelify Sans", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = baseline;

      const x = Math.round(screenX);
      const y = Math.round(posY);

      // Subtle dark outline so crisp white text stays readable against any sky or ground
      ctx.lineWidth = fontSize <= 11 ? 2.5 : 3.5;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(22, 12, 34, 0.9)";
      ctx.strokeText(name, x, y);

      ctx.fillStyle = "#ffffff";
      ctx.fillText(name, x, y);
      ctx.restore();
    }
  }

  PW.SpriteManager = SpriteManager;
  PW.SPRITE_SHEETS = SPRITE_SHEETS;
  PW.COUPLE_SHEETS = COUPLE_SHEETS;
})(window.PixelWorld);
