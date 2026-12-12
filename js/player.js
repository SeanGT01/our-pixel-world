/**
 * ============================================================================
 *  PLAYER.JS — Character Entities, Clean State Machine, Hug/Kiss & Piggyback
 * ============================================================================
 *  States: IDLE, WALKING, JUMPING, INTERACTING, CARRIED, CARRYING
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG, STATES } = PW;

  class Character {
    constructor({ id, name, x, groundY, defaultFacing, hitboxW, hitboxH }) {
      this.id = id;
      this.name = name;
      this.x = x;
      this.y = groundY; // Feet Y coordinate in screen/world space
      this.prevY = groundY;
      this.groundY = groundY;
      this.vx = 0;
      this.vy = 0;

      this.facing = defaultFacing; // 1 = right, -1 = left
      this.defaultFacing = defaultFacing;

      this.drawWidth = CONFIG.CHAR_DRAW_WIDTH;
      this.drawHeight = CONFIG.CHAR_DRAW_HEIGHT;
      this.hitboxW = hitboxW;
      this.hitboxH = hitboxH;

      this.onGround = true;
      this.state = STATES.IDLE;
      this.interactionType = null; // "hug" | "kiss" | null

      this.animTime = 0;
      this.landingSquash = 0;
      this.sitTime = 0;
      this.sittingTogether = false;
      this.swingAngle = 0;
      this.swingZ = 0;
      this.swingScale = 1;
      this.hairFlow = 0;
      this.hairFlowVel = 0;
      this.hairFlutter = 0;
      this.catReactTimer = 0;
      this.eatTimer = 0;
      this.eatElapsed = 0;
      this.eatStage = 0;
      this.hasAllergy = false;
      this.allergyElapsed = 0;
      this.allergyBubbleTimer = 0;
      this.medicineTimer = 0;
      this.medicineElapsed = 0;
      this.medicineStage = 0;
      this.worriedAboutPartner = false;
      this.worriedElapsed = 0;
      this.reliefTimer = 0;
      this.reliefElapsed = 0;
      this.reliefStage = 0;
      this.throwTimer = 0;
      this.throwElapsed = 0;
      this.throwKind = "ball"; // "ball" | "fish" | "bone"
      this.throwReleased = false;
      this.throwPendingCallback = null;
      this.fetchCheerTimer = 0;
      this.fetchCheerElapsed = 0;

      // Natural independent idle blinking (staggered so Sean & Iza blink separately)
      this.blinkTimer = (id === "boy" ? 1.8 : 2.9) + Math.random() * 2.2;
      this.blinkDuration = 0;
      this.pendingDoubleBlink = false;
    }

    get isBlinking() {
      return this.blinkDuration > 0;
    }

    get left() {
      return this.x - this.hitboxW / 2;
    }
    get right() {
      return this.x + this.hitboxW / 2;
    }
    get top() {
      return this.y - this.hitboxH;
    }
    get bottom() {
      return this.y;
    }

    setGroundY(newGroundY) {
      const lift = this.groundY - this.y;
      this.groundY = newGroundY;
      this.y = newGroundY - Math.max(0, lift);
      this.prevY = this.y;
    }

    updateTimers(dt) {
      this.animTime += dt;
      if (this.landingSquash > 0) {
        this.landingSquash = Math.max(0, this.landingSquash - dt);
      }
      if (this.catReactTimer > 0) {
        this.catReactTimer = Math.max(0, this.catReactTimer - dt);
      }
      if (this.throwTimer > 0) {
        this.throwElapsed += dt;
        if (!this.throwReleased && this.throwElapsed >= 0.29) {
          this.throwReleased = true;
          const cb = this.throwPendingCallback;
          this.throwPendingCallback = null;
          if (cb) cb();
        }
        this.throwTimer = Math.max(0, this.throwTimer - dt);
        if (this.throwTimer === 0) {
          this.throwElapsed = 0;
          this.throwKind = "ball";
          if (!this.throwReleased) {
            this.throwReleased = true;
            const cb = this.throwPendingCallback;
            this.throwPendingCallback = null;
            if (cb) cb();
          }
        }
      }
      if (this.fetchCheerTimer > 0) {
        this.fetchCheerElapsed += dt;
        this.fetchCheerTimer = Math.max(0, this.fetchCheerTimer - dt);
        if (this.fetchCheerTimer === 0) {
          this.fetchCheerElapsed = 0;
        }
      }

      // Natural human blinking while standing still or walking (paused during expressive reactions)
      const canBlink =
        (this.state === STATES.IDLE || this.state === STATES.WALKING) &&
        this.catReactTimer <= 0 &&
        this.throwTimer <= 0 &&
        this.fetchCheerTimer <= 0 &&
        !this.hasAllergy &&
        !this.worriedAboutPartner &&
        this.reliefTimer <= 0;
      if (canBlink) {
        if (this.blinkDuration > 0) {
          this.blinkDuration = Math.max(0, this.blinkDuration - dt);
          if (this.blinkDuration === 0) {
            if (this.pendingDoubleBlink) {
              this.pendingDoubleBlink = false;
              this.blinkTimer = 0.16; // Quick natural beat before occasional double-blink
            } else {
              this.blinkTimer = 2.6 + Math.random() * 3.2; // Natural ~2.6-5.8s interval
            }
          }
        } else {
          this.blinkTimer -= dt;
          if (this.blinkTimer <= 0) {
            this.blinkDuration = 0.13 + Math.random() * 0.04; // ~130-170ms blink
            this.pendingDoubleBlink = Math.random() < 0.18;
          }
        }
      } else {
        this.blinkDuration = 0;
        this.pendingDoubleBlink = false;
        if (this.blinkTimer < 0.8) {
          this.blinkTimer = 0.8 + Math.random() * 1.8;
        }
      }
    }

    /** Standard side-scrolling physics for a controllable character */
    applyMovement(dt, moveDir, speedMultiplier = 1.0) {
      const maxSpeed = CONFIG.MOVE_SPEED * speedMultiplier;
      const accel = CONFIG.ACCELERATION * (this.onGround ? 1 : CONFIG.AIR_CONTROL);

      if (moveDir !== 0) {
        this.vx += moveDir * accel * dt;
        if (Math.abs(this.vx) > maxSpeed) {
          this.vx = Math.sign(this.vx) * maxSpeed;
        }
        this.facing = moveDir;
      } else {
        const decel = CONFIG.FRICTION * (this.onGround ? 1 : 0.45) * dt;
        if (Math.abs(this.vx) <= decel) {
          this.vx = 0;
        } else {
          this.vx -= Math.sign(this.vx) * decel;
        }
      }

      this.applyPhysics(dt);
    }

    applyPhysics(dt) {
      this.prevY = this.y;
      this.vy += CONFIG.GRAVITY * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Clamp to world edges (cannot walk off screen bounds)
      const minX = CONFIG.WORLD_PADDING_LEFT;
      const maxX = CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT;
      if (this.x < minX) {
        this.x = minX;
        this.vx = 0;
      } else if (this.x > maxX) {
        this.x = maxX;
        this.vx = 0;
      }

      // Ground collision
      if (this.y >= this.groundY) {
        const wasAirborne = !this.onGround;
        this.y = this.groundY;
        this.vy = 0;
        this.onGround = true;
        if (wasAirborne) {
          this.landingSquash = 0.14;
        }
      } else {
        this.onGround = false;
      }
    }

    jump(force = CONFIG.JUMP_FORCE) {
      if (!this.onGround) return false;
      this.vy = -force;
      this.onGround = false;
      this.state = STATES.JUMPING;
      return true;
    }
  }

  /**
   * Coordinates both Boy and Girl, their proximity interactions (Hug / Kiss),
   * piggyback carry mechanic, and optional character control switching.
   */
  class CoupleController {
    constructor(groundY, audio, particles, content) {
      this.audio = audio;
      this.particles = particles;
      this.content = content;

      this.boy = new Character({
        id: "boy",
        name: content.hisName || "Boy",
        x: CONFIG.BOY_START_X,
        groundY,
        defaultFacing: 1,
        hitboxW: CONFIG.BOY_HITBOX_WIDTH,
        hitboxH: CONFIG.BOY_HITBOX_HEIGHT,
      });

      this.girl = new Character({
        id: "girl",
        name: content.herName || "Girl",
        x: CONFIG.GIRL_START_X,
        groundY,
        defaultFacing: -1,
        hitboxW: CONFIG.GIRL_HITBOX_WIDTH,
        hitboxH: CONFIG.GIRL_HITBOX_HEIGHT,
      });

      // By default, she controls the girl (can optionally toggle via HUD / C key)
      this.preferredControl = "girl";

      // Active couple interaction state (Hug / Kiss)
      this.interactionTimer = 0;
      this.interactionHeartTimer = 0;
      this.interactionKind = null;
      this.interactionCenterX = 0;

      // Cooldown preventing instant re-attach right after hopping off piggyback
      this.carryCooldown = 0;
      this.carryMountTimer = 0;
      this.carryWalkTime = 0;
      this.interactionElapsed = 0;
      this.interactionBoyOnLeft = true;
      this.stepDustTimer = 0;

      // Bench sitting & couple pop-up conversation state
      this.partnerWalkToBench = false;
      this.benchTargetX = CONFIG.BENCH_X;
      this.partnerWalkToSwing = false;
      this.swingTargetX = CONFIG.SWING_X || 3520;
      this.swingHeartTimer = 2.0;
      this.benchChatTimer = 0;
      this.benchHeartTimer = 0;
      this.benchChatIdx = 0;
      this.izaWorriedDelay = 0;

      // "Explore Together / Follow Me" couple walking mode
      this.followMode = false;
      this.followHeartTimer = 3.2;
      this.holdWalkTime = 0;
      this.lastHoldFacing = 1;
      this.hasWalkedHolding = false;
    }

    toggleFollowMode() {
      this.followMode = !this.followMode;
      if (!this.followMode) {
        this.hasWalkedHolding = false;
      }
      return this.followMode;
    }

    /** Start a crisp throw animation (ball, fish, or bone); launches right on the release beat! */
    startThrowBall(char, onRelease, kind = "ball") {
      if (!char || char.throwTimer > 0) return false;
      if (this.isInteracting() || this.isActiveEating() || this.isActiveTakingMedicine()) return false;
      if (this.isCarrying()) {
        // While piggybacking, toss immediately without dismounting
        onRelease?.();
        return true;
      }
      if (char.state === STATES.SITTING) {
        this.standUpFromBench(char, false);
      }
      char.fetchCheerTimer = 0;
      char.fetchCheerElapsed = 0;
      char.throwKind = kind || "ball";
      char.throwTimer = kind === "ball" ? 0.66 : 0.64;
      char.throwElapsed = 0;
      char.throwReleased = false;
      char.throwPendingCallback = onRelease || null;
      return true;
    }

    /** Expressive joyful praise animation when Chope or Panda brings the ball back! */
    celebrateFetchReturn(throwerChar, dog) {
      if (!throwerChar || !dog) return;
      const dogName = dog.name || "Good girl";
      const boyLines = [
        `Good girl, ${dogName}!! 👍♥`,
        `Nice catch, ${dogName}!! 🎾✨`,
        `Best girl ever, ${dogName}!! ♥`,
      ];
      const girlLines = [
        `Aww good girl, ${dogName}!! ♥✨`,
        `Yay!! You got it, ${dogName}!! 🎾♥`,
        `Such a smart girl, ${dogName}!! ♥`,
      ];

      const canExpress = (ch) =>
        ch &&
        !this.isInteracting() &&
        !this.isCarrying() &&
        !ch.hasAllergy &&
        !ch.worriedAboutPartner &&
        ch.state !== STATES.EATING &&
        ch.state !== STATES.MEDICINE &&
        ch.reliefTimer <= 0 &&
        ch.throwTimer <= 0;

      if (canExpress(throwerChar)) {
        throwerChar.facing = dog.x >= throwerChar.x ? 1 : -1;
        throwerChar.fetchCheerTimer = 2.4;
        throwerChar.fetchCheerElapsed = 0;
        const pool = throwerChar.id === "boy" ? boyLines : girlLines;
        const line = pool[Math.floor(Math.random() * pool.length)];
        this.particles.spawnHearts(throwerChar.x, throwerChar.y - 148, 5, false);
        this.particles.spawnSparkles(throwerChar.x, throwerChar.y - 134, 8, "#ffd166");
        this.particles.spawnFloatingText(throwerChar.x, throwerChar.y - 168, line, "#fff3b0");
      }

      // If partner is standing nearby, they also cheer along happily!
      const partner = throwerChar === this.boy ? this.girl : this.boy;
      if (canExpress(partner) && Math.abs(partner.x - dog.x) <= 220 && partner.state === STATES.IDLE) {
        partner.facing = dog.x >= partner.x ? 1 : -1;
        partner.fetchCheerTimer = 1.85;
        partner.fetchCheerElapsed = 0;
        this.particles.spawnHearts(partner.x, partner.y - 144, 3, false);
      }
    }

    setGroundY(newGroundY) {
      this.boy.setGroundY(newGroundY);
      if (this.girl.state === STATES.CARRIED) {
        this.girl.groundY = newGroundY;
        this._syncCarriedGirl();
      } else {
        this.girl.setGroundY(newGroundY);
      }
    }

    isInteracting() {
      return this.boy.state === STATES.INTERACTING || this.girl.state === STATES.INTERACTING;
    }

    isCarrying() {
      return this.boy.state === STATES.CARRYING && this.girl.state === STATES.CARRIED;
    }

    isBothSitting() {
      return this.boy.state === STATES.SITTING && this.girl.state === STATES.SITTING;
    }

    isActiveSitting() {
      return this.getActiveCharacter().state === STATES.SITTING;
    }

    isBothSwinging() {
      return this.boy.state === STATES.SWINGING && this.girl.state === STATES.SWINGING;
    }

    isActiveSwinging() {
      return this.getActiveCharacter().state === STATES.SWINGING;
    }

    hasAnySwinging() {
      return this.boy.state === STATES.SWINGING || this.girl.state === STATES.SWINGING;
    }

    getSwingRiderCount() {
      return (this.boy.state === STATES.SWINGING ? 1 : 0) + (this.girl.state === STATES.SWINGING ? 1 : 0);
    }

    isEating() {
      return this.boy.state === STATES.EATING || this.girl.state === STATES.EATING;
    }

    isActiveEating() {
      return this.getActiveCharacter().state === STATES.EATING;
    }

    isTakingMedicine() {
      return this.boy.state === STATES.MEDICINE || this.girl.state === STATES.MEDICINE;
    }

    isActiveTakingMedicine() {
      return this.getActiveCharacter().state === STATES.MEDICINE;
    }

    /** Trigger Sean's Cetirizine cure animation to remove his takoyaki allergy */
    startTakeCetirizine() {
      const sean = this.boy;
      if (!sean.hasAllergy || this.isInteracting() || this.isCarrying() || this.isTakingMedicine()) {
        return false;
      }
      if (sean.state === STATES.EATING) return false;
      if (sean.state === STATES.SITTING) {
        this.standUpFromBench(sean, false);
      } else if (sean.state === STATES.SWINGING) {
        this.dismountSwing(sean, false);
      }

      sean.vx = 0;
      sean.vy = 0;
      sean.y = sean.groundY;
      sean.prevY = sean.groundY;
      sean.onGround = true;
      sean.state = STATES.MEDICINE;
      sean.medicineTimer = CONFIG.MEDICINE_DURATION || 3.4;
      sean.medicineElapsed = 0;
      sean.medicineStage = 0;
      sean.animTime = 0;

      const takingMsg = this.content.allergyMessages?.taking || "Taking Cetirizine... 💊";
      this.particles.spawnFloatingText(sean.x, sean.y - 172, takingMsg, "#9bf6ff");
      this.audio.playOpen?.();
      return true;
    }

    _updateMedicineChar(c, dt) {
      c.vx = 0;
      c.vy = 0;
      c.medicineElapsed += dt;
      c.medicineTimer -= dt;

      if (c.medicineStage === 0 && c.medicineElapsed >= 0.85) {
        c.medicineStage = 1;
        this.audio.playNom?.();
      } else if (c.medicineStage === 1 && c.medicineElapsed >= 1.72) {
        c.medicineStage = 2;
        this.particles.spawnSparkles(c.x, c.y - 135, 10, "#9bf6ff");
      } else if (c.medicineStage === 2 && c.medicineElapsed >= 2.5) {
        c.medicineStage = 3;
        c.hasAllergy = false;
        c.allergyElapsed = 0;
        c.allergyBubbleTimer = 0;
        this.audio.playCure?.();
        this.particles.spawnSparkles(c.x, c.y - 138, 16, "#ffd166");
        this.particles.spawnHearts(c.x, c.y - 150, 6, false);
        const curedPool = this.content.allergyMessages?.cured || [
          "Phew!! All better now! Thanks Cetirizine ✨♥",
        ];
        const msg = curedPool[Math.floor(Math.random() * curedPool.length)];
        this.particles.spawnFloatingText(c.x, c.y - 174, msg, "#caffbf");
      }

      if (c.medicineTimer <= 0) {
        c.medicineTimer = 0;
        c.medicineElapsed = 0;
        c.medicineStage = 0;
        c.hasAllergy = false;
        c.state = STATES.IDLE;

        // Once Sean finishes taking Cetirizine, Iza lets out an anime "phew~" sigh of relief!
        this.izaWorriedDelay = 0;
        this.girl.worriedAboutPartner = false;
        this.girl.worriedElapsed = 0;
        this.girl.reliefTimer = 2.9;
        this.girl.reliefElapsed = 0;
        this.girl.reliefStage = 0;
      }
    }

    /** Start the eating takoyaki sprite animation on whichever character interacted with the stall */
    startEatingTakoyaki(char) {
      if (!char || this.isInteracting() || this.isCarrying()) return false;
      if (char.state === STATES.SITTING || char.state === STATES.SWINGING || char.state === STATES.EATING) return false;
      char.vx = 0;
      char.vy = 0;
      char.y = char.groundY;
      char.prevY = char.groundY;
      char.onGround = true;
      char.state = STATES.EATING;
      char.eatTimer = CONFIG.TAKOYAKI_EAT_DURATION || 4.4;
      char.eatElapsed = 0;
      char.eatStage = 0;
      char.animTime = 0;
      char.landingSquash = 0.1;

      const pools = this.content.takoyakiReactions || {};
      const lines =
        (char.id === "girl" ? pools.girl : pools.boy) || [
          "OMG takoyaki!! So yummy!! 🐙♥",
          "Mmm delicious takoyaki!! ♥",
        ];
      const line = lines[Math.floor(Math.random() * lines.length)];
      this.particles.spawnFloatingText(char.x, char.y - 172, line, "#fff3b0");
      this.particles.spawnHearts(char.x, char.y - 146, 5, false);
      this.audio.playOpen?.();
      return true;
    }

    _updateEatingChar(c, dt) {
      c.vx = 0;
      c.vy = 0;
      c.eatElapsed += dt;
      c.eatTimer -= dt;

      if (c.eatStage === 0 && c.eatElapsed >= 0.65) {
        c.eatStage = 1;
        this.audio.playNom?.();
      } else if (c.eatStage === 1 && c.eatElapsed >= 1.85) {
        c.eatStage = 2;
        this.particles.spawnHearts(c.x, c.y - 148, 4, false);
      } else if (c.eatStage === 2 && c.eatElapsed >= 2.85) {
        c.eatStage = 3;
        this.audio.playNom?.();
      } else if (c.eatStage === 3 && c.eatElapsed >= 3.8) {
        c.eatStage = 4;
        this.particles.spawnHearts(c.x, c.y - 150, 5, true);
        this.audio.playHeart?.();
      }

      if (c.eatTimer <= 0) {
        c.eatTimer = 0;
        c.eatElapsed = 0;
        c.eatStage = 0;
        c.state = STATES.IDLE;

        // Sean develops a cute takoyaki allergy right after eating! (Iza has no allergy)
        if (c.id === "boy") {
          c.hasAllergy = true;
          c.allergyElapsed = 0;
          c.allergyBubbleTimer = 6.2;
          this.girl.worriedAboutPartner = true;
          this.girl.worriedElapsed = 0;
          this.girl.reliefTimer = 0;
          this.izaWorriedDelay = 0.7;
          this.audio.playAllergy?.();
          this.particles.spawnSparkles(c.x, c.y - 136, 10, "#ff7597");
          const onsetPool = this.content.allergyMessages?.onset || [
            "Oh no!! I got an allergy!! 😖",
          ];
          const msg = onsetPool[Math.floor(Math.random() * onsetPool.length)];
          this.particles.spawnFloatingText(c.x, c.y - 174, msg, "#ff9ebb");
        }
      }
    }

    /** Sit a specific character cleanly onto their seat on the front-facing bench */
    sitCharacterOnBench(char, bench) {
      if (!char || !bench || this.isInteracting() || this.isCarrying()) return false;
      char.x = bench.getSeatX(char.id);
      char.y = char.groundY;
      char.prevY = char.groundY;
      char.vx = 0;
      char.vy = 0;
      char.onGround = true;
      char.state = STATES.SITTING;
      char.sitTime = 0;
      this.audio.playOpen();

      // If both are now sitting together, immediately kick off their cozy couple interaction!
      if (this.isBothSitting()) {
        this.boy.sittingTogether = true;
        this.girl.sittingTogether = true;
        this.benchChatTimer = 0.45;
        this.benchHeartTimer = 0.6;
        this.particles.spawnHearts(bench.worldX, char.groundY - 145, 10, false);
      }
      return true;
    }

    /** Call the non-active partner to walk smoothly over and sit beside the active character */
    callPartnerToBench(bench) {
      if (!bench || this.isInteracting() || this.isCarrying()) return false;
      const partner = this.getPartnerCharacter();
      if (partner.state === STATES.SITTING) return false;
      this.partnerWalkToBench = true;
      this.benchTargetX = bench.getSeatX(partner.id);
      this.audio.playOpen();
      return true;
    }

    /** Stand up a character (or both if standBoth=true) from the bench with a cute little hop */
    standUpFromBench(char, standBoth = false) {
      const list = standBoth ? [this.boy, this.girl] : [char];
      let stood = false;
      list.forEach((c) => {
        if (c.state === STATES.SITTING) {
          c.state = STATES.JUMPING;
          c.vy = -215;
          c.onGround = false;
          c.sitTime = 0;
          c.sittingTogether = false;
          stood = true;
        }
      });
      if (stood) {
        this.partnerWalkToBench = false;
        this.boy.sittingTogether = false;
        this.girl.sittingTogether = false;
        this.audio.playJump();
      }
      return stood;
    }

    /** Hop a character onto the Fairy-Light Couple Swing! */
    mountSwing(char, swing) {
      if (!char || !swing || this.isInteracting() || this.isCarrying()) return false;
      if (char.state === STATES.SWINGING || char.state === STATES.EATING || char.state === STATES.MEDICINE) {
        return false;
      }
      if (char.state === STATES.SITTING) {
        this.standUpFromBench(char, false);
      }
      char.state = STATES.SWINGING;
      char.vx = 0;
      char.vy = 0;
      char.onGround = false;
      char.sitTime = 0.6; // Already settled seated frame
      char.throwTimer = 0;
      char.fetchCheerTimer = 0;
      const both = this.isBothSwinging();
      const pt = swing.getSeatPointFor(char.id, char.groundY, both);
      char.x = pt.x;
      char.y = pt.y;
      char.swingAngle = pt.angle;
      char.swingZ = pt.z;
      char.swingScale = pt.scale;
      char.hairFlow = 0;
      char.hairFlowVel = 0.6;
      char.hairFlutter = 0;
      swing.push(1, 1.05);
      this.audio.playJump?.();
      this.particles.spawnSparkles(char.x, char.y - 110, 8, "#ffd166");
      if (both) {
        this.boy.sittingTogether = true;
        this.girl.sittingTogether = true;
        this.particles.spawnHearts(swing.worldX, char.groundY - 155, 8, false);
        this.particles.spawnFloatingText(
          swing.worldX,
          char.groundY - 196,
          "Swinging under the fairy lights together ♥✨",
          "#ffe3ec"
        );
      }
      return true;
    }

    /** Call partner to walk over and hop onto the Fairy-Light Swing beside you! */
    callPartnerToSwing(swing) {
      if (!swing || this.isInteracting() || this.isCarrying()) return false;
      const partner = this.getPartnerCharacter();
      if (partner.state === STATES.SWINGING) return false;
      if (partner.state === STATES.SITTING) {
        this.standUpFromBench(partner, false);
      }
      this.partnerWalkToSwing = true;
      this.swingTargetX = swing.worldX + (partner.id === "boy" ? -26 : 26);
      this.audio.playOpen?.();
      return true;
    }

    /** Pump the Fairy-Light Swing higher with joyful sparkles & hearts! */
    pushSwing(swing, dir = 0) {
      if (!swing || !this.hasAnySwinging()) return false;
      swing.push(dir, 1.05);
      this.audio.playJump?.();
      const tf = swing.getSeatTransform(this.boy.groundY);
      this.particles.spawnSparkles(tf.seatX, tf.seatY - 40, 8, "#ffd166");
      this.particles.spawnHearts(tf.seatX, tf.seatY - 82, 4, false);
      return true;
    }

    /** Hop off the Fairy-Light Swing back onto the path */
    dismountSwing(char, dismountBoth = false) {
      const list = dismountBoth ? [this.boy, this.girl] : [char];
      let hopped = false;
      list.forEach((c) => {
        if (c.state === STATES.SWINGING) {
          c.state = STATES.JUMPING;
          c.vy = -240;
          c.vx = (c.id === "boy" ? -1 : 1) * 55;
          c.onGround = false;
          c.swingAngle = 0;
          c.swingZ = 0;
          c.swingScale = 1;
          c.hairFlow = 0;
          c.hairFlowVel = 0;
          c.sittingTogether = false;
          hopped = true;
        }
      });
      if (hopped) {
        this.partnerWalkToSwing = false;
        this.boy.sittingTogether = false;
        this.girl.sittingTogether = false;
        this.audio.playJump?.();
      }
      return hopped;
    }

    /** Trigger adorable reaction ONLY on the character currently controlled who petted Cloud */
    reactToCat(cat) {
      if (!cat) return;
      const active = this.getActiveCharacter();

      // Turn toward Cloud if standing freely nearby
      if (active.state === STATES.IDLE || active.state === STATES.WALKING) {
        const dx = cat.x - active.x;
        if (Math.abs(dx) > 10 && Math.abs(dx) < 420) {
          active.facing = dx > 0 ? 1 : -1;
        }
        active.landingSquash = 0.12;
      }
      active.catReactTimer = 1.6;

      const pools = this.content.catReactions || {};
      const lines =
        (active.id === "girl" ? pools.girl : pools.boy) ||
        ["Aww Cloud!! ♥", "Good kitty, Cloud 🐾"];
      const line = lines[Math.floor(Math.random() * lines.length)];

      // Offset bubble height cleanly above the active character so it never overlaps Cloud's bubble
      const bubbleY = active.y - (active.state === STATES.SITTING ? 164 : 176);
      this.particles.spawnFloatingText(active.x, bubbleY, line, "#ffe3ec");
      this.particles.spawnHearts(active.x, active.y - 142, 4, false);
    }

    /** Trigger adorable reaction on active character when petting Chope or Panda */
    reactToDog(dog) {
      if (!dog) return;
      const active = this.getActiveCharacter();

      if (active.state === STATES.IDLE || active.state === STATES.WALKING) {
        const dx = dog.x - active.x;
        if (Math.abs(dx) > 10 && Math.abs(dx) < 420) {
          active.facing = dx > 0 ? 1 : -1;
        }
        active.landingSquash = 0.12;
      }
      active.catReactTimer = 1.6;

      const pools = this.content.dogReactions || {};
      const lines =
        (active.id === "girl" ? pools.girl : pools.boy) ||
        ["Aww {dog}!! ♥", "Good pup, {dog}! 🐾"];
      const raw = lines[Math.floor(Math.random() * lines.length)];
      const line = raw.replace(/\{dog\}/g, dog.name || "pup");

      const bubbleY = active.y - (active.state === STATES.SITTING ? 164 : 176);
      this.particles.spawnFloatingText(active.x, bubbleY, line, "#ffe3ec");
      this.particles.spawnHearts(active.x, active.y - 142, 4, false);
    }

    /** Trigger the next sweet couple bench conversation pop-up */
    triggerBenchChat() {
      if (!this.isBothSitting()) return false;
      const lines = this.content.benchDialogue || [
        { speaker: "boy", text: "Best seat in the whole world ♥" },
        { speaker: "girl", text: "Comfiest shoulder ever, Bebi ♥" },
      ];
      const line = lines[this.benchChatIdx % lines.length];
      this.benchChatIdx += 1;

      const speakerChar = line.speaker === "girl" ? this.girl : this.boy;
      const bubbleY = speakerChar.groundY - (line.speaker === "girl" ? 162 : 172);
      this.particles.spawnFloatingText(speakerChar.x, bubbleY, line.text, "#fff5f8");
      this.particles.spawnHearts((this.boy.x + this.girl.x) / 2, this.boy.groundY - 142, 4, false);
      this.benchChatTimer = CONFIG.BENCH_CHAT_INTERVAL;
      return true;
    }

    /** Returns whichever character is currently controlled by the player */
    getActiveCharacter() {
      if (this.isCarrying()) return this.boy;
      return this.preferredControl === "boy" ? this.boy : this.girl;
    }

    getPartnerCharacter() {
      return this.getActiveCharacter() === this.girl ? this.boy : this.girl;
    }

    /** Optional toggle: switch between controlling Girl and Boy */
    toggleControlledCharacter() {
      if (this.isInteracting() || this.isCarrying() || this.isActiveEating() || this.isActiveTakingMedicine()) return null;
      this.preferredControl = this.preferredControl === "girl" ? "boy" : "girl";
      return this.preferredControl;
    }

    /** True when the two characters are close enough for Hug/Kiss */
    isInCoupleProximity() {
      if (
        this.isInteracting() ||
        this.isCarrying() ||
        this.isEating() ||
        this.isTakingMedicine() ||
        this.boy.hasAllergy
      ) {
        return false;
      }
      if (
        this.boy.state === STATES.SITTING ||
        this.girl.state === STATES.SITTING ||
        this.boy.state === STATES.SWINGING ||
        this.girl.state === STATES.SWINGING
      ) {
        return false;
      }
      const dx = Math.abs(this.girl.x - this.boy.x);
      const dy = Math.abs(this.girl.y - this.boy.y);
      return dx <= CONFIG.COUPLE_PROXIMITY_RANGE && dy <= 48;
    }

    /** Trigger Hug or Kiss (locks controls for ~3 seconds) */
    startCoupleInteraction(kind) {
      if (this.isInteracting() || this.isCarrying() || this.boy.hasAllergy || this.isTakingMedicine()) {
        return false;
      }
      if (!this.isInCoupleProximity()) return false;

      this.interactionKind = kind;
      this.interactionTimer = CONFIG.INTERACTION_DURATION;
      this.interactionElapsed = 0;
      this.interactionHeartTimer = 0;
      this.interactionCenterX = (this.boy.x + this.girl.x) / 2;

      // Face each other and lock state
      const girlOnLeft = this.girl.x <= this.boy.x;
      this.interactionBoyOnLeft = !girlOnLeft;
      this.girl.facing = girlOnLeft ? 1 : -1;
      this.boy.facing = girlOnLeft ? -1 : 1;

      [this.boy, this.girl].forEach((c) => {
        c.vx = 0;
        c.vy = 0;
        c.y = c.groundY;
        c.onGround = true;
        c.state = STATES.INTERACTING;
        c.interactionType = kind;
        c.animTime = 0;
      });

      const msgs =
        (this.content.coupleMessages && this.content.coupleMessages[kind]) || [
          kind === "kiss" ? "Mwah! ♥" : "Warm hug ♥",
        ];
      const msg = msgs[Math.floor(Math.random() * msgs.length)];
      this.particles.spawnFloatingText(this.interactionCenterX, this.boy.top - 22, msg);

      if (kind === "kiss") {
        this.audio.playKiss();
        this.particles.spawnHearts(this.interactionCenterX, this.boy.top + 12, 16, true);
        this.particles.spawnSparkles(this.interactionCenterX, this.boy.top + 20, 12, "#ffd166");
      } else {
        this.audio.playHug();
        this.particles.spawnHearts(this.interactionCenterX, this.boy.top + 18, 10, false);
      }
      return true;
    }

    /** Attach girl to boy's back (piggyback ride!) */
    startCarry() {
      if (this.isInteracting() || this.isCarrying() || this.boy.hasAllergy || this.isTakingMedicine()) {
        return false;
      }
      this.boy.state = STATES.CARRYING;
      this.girl.state = STATES.CARRIED;
      this.girl.vx = 0;
      this.girl.vy = 0;
      this.girl.onGround = false;
      this.boy.landingSquash = 0.14;
      this.carryMountTimer = 0.36; // Play 3-frame hop-on mount animation
      this.carryWalkTime = 0;
      this._syncCarriedGirl();

      this.audio.playCarry();
      this.particles.spawnHearts(this.boy.x, this.boy.top - 10, 8, false);
      this.particles.spawnSparkles(this.boy.x, this.boy.top + 4, 8, "#ffd166");
      const msg =
        (this.content.coupleMessages && this.content.coupleMessages.carryStart) ||
        "Piggyback ride! ♥";
      this.particles.spawnFloatingText(this.boy.x, this.boy.top - 36, msg, "#ffd166");
      return true;
    }

    /** Girl hops off boy's back and lands safely next to him */
    dismountCarry() {
      if (!this.isCarrying()) return false;

      this.boy.state = Math.abs(this.boy.vx) > 8 ? STATES.WALKING : STATES.IDLE;
      this.girl.state = STATES.JUMPING;
      this.girl.onGround = false;
      this.girl.facing = this.boy.facing;

      // Hop cleanly to the side behind/beside him
      const hopDir = this.boy.x < CONFIG.WORLD_WIDTH - 140 ? -this.boy.facing : -1;
      this.girl.vx = hopDir * CONFIG.DISMOUNT_HOP_VX;
      this.girl.vy = -CONFIG.DISMOUNT_HOP_VY;
      this.carryCooldown = CONFIG.CARRY_COOLDOWN;

      // Return control back to the girl cleanly
      this.preferredControl = "girl";
      this.audio.playJump();
      this.particles.spawnSparkles(this.girl.x, this.girl.y - 40, 6, "#ffb3c6");
      return true;
    }

    /** Keep carried girl locked to boy's shoulders with synced bounce */
    _syncCarriedGirl() {
      const moving = Math.abs(this.boy.vx) > 8;
      const bounce = moving ? -Math.abs(Math.sin(this.boy.animTime * 10)) * 7 : Math.sin(this.boy.animTime * 3) * 1.5;
      this.girl.x = this.boy.x + this.boy.facing * CONFIG.CARRY_OFFSET_X;
      this.girl.y = this.boy.y + CONFIG.CARRY_OFFSET_Y + bounce;
      this.girl.prevY = this.girl.y;
      this.girl.facing = this.boy.facing;
    }

    /**
     * Stomp-style landing collision check:
     * Triggers when Girl is falling from a jump onto Boy's head / upper torso.
     */
    _checkPiggybackLanding() {
      if (
        this.carryCooldown > 0 ||
        this.followMode ||
        this.isInteracting() ||
        this.isCarrying() ||
        this.isEating() ||
        this.isTakingMedicine() ||
        this.boy.hasAllergy
      ) {
        return;
      }
      if (this.girl.state !== STATES.JUMPING || this.girl.vy <= 0) return;
      if (this.boy.state === STATES.JUMPING || this.boy.state === STATES.SITTING) return;

      const horizontalOverlap =
        Math.abs(this.girl.x - this.boy.x) <=
        this.boy.hitboxW / 2 + CONFIG.CARRY_STOMP_MARGIN_X;

      if (!horizontalOverlap) return;

      // Landing band: Boy's head down to upper-mid torso
      const landingTop = this.boy.top - 12;
      const landingBottom = this.boy.top + this.boy.hitboxH * 0.52;

      const crossedFromAbove = this.girl.prevY <= landingBottom;
      const nowInLandingBand = this.girl.bottom >= landingTop && this.girl.bottom <= landingBottom + 24;

      if (crossedFromAbove && nowInLandingBand) {
        this.startCarry();
      }
    }

    update(dt, input, lockedByUI, bench, swing = null) {
      this.boy.updateTimers(dt);
      this.girl.updateTimers(dt);
      if (this.carryCooldown > 0) {
        this.carryCooldown = Math.max(0, this.carryCooldown - dt);
      }

      // ---- 1. Active Couple Interaction (Hug / Kiss) ----
      if (this.isInteracting()) {
        this.interactionTimer -= dt;
        this.interactionElapsed += dt;
        this.interactionHeartTimer -= dt;

        // Smoothly pull characters close together so both faces & blushes stay visible
        const targetGap = this.interactionKind === "hug" ? 34 : 42;
        const girlOnLeft = this.girl.facing === 1;
        const targetGirlX = this.interactionCenterX + (girlOnLeft ? -targetGap / 2 : targetGap / 2);
        const targetBoyX = this.interactionCenterX + (girlOnLeft ? targetGap / 2 : -targetGap / 2);

        this.girl.x += (targetGirlX - this.girl.x) * Math.min(1, dt * 8);
        this.boy.x += (targetBoyX - this.boy.x) * Math.min(1, dt * 8);

        if (this.interactionHeartTimer <= 0) {
          this.interactionHeartTimer = this.interactionKind === "kiss" ? 0.32 : 0.45;
          this.particles.spawnHearts(
            this.interactionCenterX,
            this.boy.top + 8,
            this.interactionKind === "kiss" ? 3 : 2,
            this.interactionKind === "kiss"
          );
        }

        if (this.interactionTimer <= 0) {
          // End interaction cleanly and step slightly apart so they don't overlap awkwardly
          const sep = 46;
          this.girl.x = Math.max(
            CONFIG.WORLD_PADDING_LEFT,
            Math.min(CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT, this.interactionCenterX + (girlOnLeft ? -sep / 2 : sep / 2))
          );
          this.boy.x = Math.max(
            CONFIG.WORLD_PADDING_LEFT,
            Math.min(CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT, this.interactionCenterX + (girlOnLeft ? sep / 2 : -sep / 2))
          );
          [this.boy, this.girl].forEach((c) => {
            c.state = STATES.IDLE;
            c.interactionType = null;
          });
        }
        return;
      }

      const moveDir = lockedByUI ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0);

      // ---- 2. Piggyback Carry State ----
      if (this.isCarrying()) {
        if (!lockedByUI && (input.jumpPressed || input.actionPressed)) {
          this.dismountCarry();
          return;
        }
        if (this.carryMountTimer > 0) {
          this.carryMountTimer = Math.max(0, this.carryMountTimer - dt);
        }
        this.boy.applyMovement(dt, moveDir, CONFIG.CARRY_SPEED_MULTIPLIER);
        this.boy.state = STATES.CARRYING;
        if (Math.abs(this.boy.vx) > 10) {
          this.carryWalkTime += dt * (Math.abs(this.boy.vx) / (CONFIG.MOVE_SPEED * CONFIG.CARRY_SPEED_MULTIPLIER));
        }
        this._syncCarriedGirl();

        // Footstep sparkles/dust while walking with her on his back
        if (Math.abs(this.boy.vx) > 45 && this.boy.onGround) {
          this.stepDustTimer -= dt;
          if (this.stepDustTimer <= 0) {
            this.stepDustTimer = 0.28;
            this.particles.spawnDust(this.boy.x, this.boy.y, 2);
          }
        }
        return;
      }

      // ---- 3. Normal Free Movement + Bench Sitting ----
      const active = this.getActiveCharacter();
      const partner = this.getPartnerCharacter();

      // Active character handling
      if (active.state === STATES.MEDICINE) {
        this._updateMedicineChar(active, dt);
      } else if (active.state === STATES.EATING) {
        this._updateEatingChar(active, dt);
      } else if (active.state === STATES.SITTING) {
        active.sitTime += dt;
        active.vx = 0;
        active.vy = 0;
        // Pressing Jump or moving Left/Right smoothly hops off the bench
        if (!lockedByUI && (input.jumpPressed || moveDir !== 0)) {
          this.standUpFromBench(active, this.isBothSitting() && this.followMode);
        }
      } else if (active.state === STATES.SWINGING && swing) {
        active.sitTime += dt;
        active.vx = 0;
        active.vy = 0;
        // Pressing Left/Right gently pumps the front-and-back swing; pressing Jump hops off!
        if (!lockedByUI && moveDir !== 0) {
          swing.angVel += moveDir * 2.55 * dt;
          swing.angVel = Math.max(-2.65, Math.min(2.65, swing.angVel));
        }
        if (!lockedByUI && input.jumpPressed) {
          this.dismountSwing(active, this.isBothSwinging() && this.followMode);
        }
      } else {
        if (!lockedByUI && input.jumpPressed && active.onGround) {
          if (active.jump()) {
            this.audio.playJump();
            this.particles.spawnDust(active.x, active.y, 5);
            // Synchronized holding-hands jump when Together mode is active!
            const canSyncJump =
              this.followMode &&
              !this.boy.hasAllergy &&
              partner.onGround &&
              partner.state !== STATES.SITTING &&
              partner.state !== STATES.EATING &&
              partner.state !== STATES.MEDICINE &&
              Math.abs(active.x - partner.x) <= 58;
            if (canSyncJump) {
              partner.vy = active.vy;
              partner.onGround = false;
              partner.state = STATES.JUMPING;
              this.particles.spawnDust(partner.x, partner.y, 4);
              this.particles.spawnHearts((active.x + partner.x) / 2, active.y - 140, 2, false);
            }
          }
        }

        active.applyMovement(dt, moveDir, 1.0);
        if (!active.onGround) {
          active.state = STATES.JUMPING;
        } else if (Math.abs(active.vx) > 10) {
          active.state = STATES.WALKING;
          this.stepDustTimer -= dt;
          if (this.stepDustTimer <= 0) {
            this.stepDustTimer = 0.24;
            this.particles.spawnDust(active.x, active.y, 2);
          }
        } else {
          active.state = STATES.IDLE;
        }
      }

      // Together mode auto-sync: if one character is on the bench/swing and Together is ON,
      // the partner automatically hops off any other spot and walks over to join them!
      if (
        this.followMode &&
        partner.state !== STATES.MEDICINE &&
        partner.state !== STATES.EATING
      ) {
        if (active.state === STATES.SITTING && bench) {
          this.partnerWalkToSwing = false;
          if (partner.state === STATES.SWINGING) {
            this.dismountSwing(partner, false);
          } else if (partner.state !== STATES.SITTING && !this.partnerWalkToBench) {
            this.partnerWalkToBench = true;
            this.benchTargetX = bench.getSeatX(partner.id, true);
          }
        } else if (active.state === STATES.SWINGING && swing) {
          this.partnerWalkToBench = false;
          if (partner.state === STATES.SITTING) {
            this.standUpFromBench(partner, false);
          } else if (partner.state !== STATES.SWINGING && !this.partnerWalkToSwing) {
            this.partnerWalkToSwing = true;
            this.swingTargetX = swing.worldX + (partner.id === "boy" ? -26 : 26);
          }
        } else {
          // Active character is walking/standing free -> partner hops off bench or swing to join!
          this.partnerWalkToBench = false;
          this.partnerWalkToSwing = false;
          if (partner.state === STATES.SITTING) {
            this.standUpFromBench(partner, false);
          } else if (partner.state === STATES.SWINGING) {
            this.dismountSwing(partner, false);
          }
        }
      }

      // Partner handling (medicine, eating, seated, walking over to sit on bench/swing, or idle)
      if (partner.state === STATES.MEDICINE) {
        this._updateMedicineChar(partner, dt);
      } else if (partner.state === STATES.EATING) {
        this._updateEatingChar(partner, dt);
      } else if (partner.state === STATES.SITTING) {
        partner.sitTime += dt;
        partner.vx = 0;
        partner.vy = 0;
      } else if (partner.state === STATES.SWINGING) {
        partner.sitTime += dt;
        partner.vx = 0;
        partner.vy = 0;
      } else if (this.partnerWalkToSwing && swing) {
        const dx = this.swingTargetX - partner.x;
        if (Math.abs(dx) <= 14) {
          this.partnerWalkToSwing = false;
          this.mountSwing(partner, swing);
        } else {
          const dir = Math.sign(dx);
          partner.applyMovement(dt, dir, 0.9);
          partner.state = STATES.WALKING;
        }
      } else if (this.partnerWalkToBench && bench) {
        const dx = this.benchTargetX - partner.x;
        if (Math.abs(dx) <= 10) {
          this.partnerWalkToBench = false;
          this.sitCharacterOnBench(partner, bench);
        } else {
          const dir = Math.sign(dx);
          partner.applyMovement(dt, dir, 0.85);
          partner.state = STATES.WALKING;
        }
      } else if (this.followMode && active.state !== STATES.SITTING && active.state !== STATES.SWINGING) {
        // Explore Together: active character ALWAYS leads in front when walking,
        // and when idle the partner stays on whichever side they are already on (no awkward side-swap!)
        const handHoldGap = 42;
        const isMoving = Math.abs(active.vx) > 10;
        const followSide = isMoving
          ? -(active.vx > 0 ? 1 : -1)
          : partner.x <= active.x
            ? -1
            : 1;
        const desiredX = Math.max(
          CONFIG.WORLD_PADDING_LEFT,
          Math.min(
            CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT,
            active.x + followSide * handHoldGap
          )
        );
        const dx = desiredX - partner.x;
        const absDx = Math.abs(dx);
        const closeEnoughToHold =
          !this.boy.hasAllergy &&
          Math.abs(active.x - partner.x) <= 58 &&
          (active.onGround === partner.onGround || Math.abs(active.y - partner.y) <= 28);

        if (closeEnoughToHold) {
          // Lockstep hand-holding: move, jump, & land in crisp sync with active character!
          const step = dx * Math.min(1, dt * 18);
          partner.x = Math.max(
            CONFIG.WORLD_PADDING_LEFT,
            Math.min(CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT, partner.x + step)
          );
          partner.vx = active.vx;
          partner.prevY = partner.y;
          partner.y = active.y;
          partner.vy = active.vy;
          partner.onGround = active.onGround;
          partner.landingSquash = active.landingSquash;
          partner.facing = active.facing;
          partner.state = !active.onGround
            ? STATES.JUMPING
            : isMoving || absDx > 10
              ? STATES.WALKING
              : STATES.IDLE;

          if (active.onGround && isMoving) {
            const speedRatio = Math.max(0.55, Math.abs(active.vx) / CONFIG.MOVE_SPEED);
            this.holdWalkTime += dt * speedRatio;
            this.lastHoldFacing = active.vx > 0 ? 1 : -1;
            this.hasWalkedHolding = true;

            this.followHeartTimer -= dt;
            if (this.followHeartTimer <= 0) {
              this.followHeartTimer = 3.8;
              this.particles.spawnHearts((active.x + partner.x) / 2, active.y - 138, 2, false);
            }
          }
        } else if (absDx > 8) {
          // Still catching up from afar: walk briskly toward active character (no hands drawn yet)
          this.hasWalkedHolding = false;
          const dir = Math.sign(dx);
          const speedMult = absDx > 160 ? 1.25 : 1.08;
          partner.applyMovement(dt, dir, speedMult);
          partner.state = partner.onGround ? STATES.WALKING : STATES.JUMPING;
        } else {
          partner.applyMovement(dt, 0, 1.0);
          partner.state = partner.onGround ? STATES.IDLE : STATES.JUMPING;
          partner.facing = active.facing;
        }
      } else {
        this.hasWalkedHolding = false;
        partner.applyMovement(dt, 0, 1.0);
        if (!partner.onGround) {
          partner.state = STATES.JUMPING;
        } else if (Math.abs(partner.vx) > 10) {
          partner.state = STATES.WALKING;
        } else {
          partner.state = STATES.IDLE;
          const dist = active.x - partner.x;
          if (Math.abs(dist) <= CONFIG.BOY_FACE_RANGE && Math.abs(dist) > 12) {
            partner.facing = dist > 0 ? 1 : -1;
          }
        }
      }

      // Sync cuddling state & automatic couple conversation pop-ups when BOTH sit together
      const bothSitting = this.isBothSitting();
      const bothSwinging = this.isBothSwinging();
      this.boy.sittingTogether = bothSitting || bothSwinging;
      this.girl.sittingTogether = bothSitting || bothSwinging;
      if (swing && this.hasAnySwinging()) {
        [this.boy, this.girl].forEach((c) => {
          if (c.state === STATES.SWINGING) {
            const pt = swing.getSeatPointFor(c.id, c.groundY, bothSwinging);
            c.x = pt.x;
            c.y = pt.y;
            c.prevY = pt.y;
            c.swingAngle = pt.angle;
            c.swingZ = pt.z;
            c.swingScale = pt.scale;

            // 2nd-order damped spring-damper hair physics driven by swing velocity + Z apex buoyancy!
            // Iza's longer wavy bob has silkier, floatier follow-through; Sean's short curls are springier.
            const targetFlow = Math.max(
              -1.15,
              Math.min(2.15, pt.z * 1.35 + swing.angVel * 0.62 + Math.abs(pt.z) * 0.28)
            );
            const stiffness = c.id === "girl" ? 22 : 34;
            const damping = c.id === "girl" ? 5.2 : 7.6;
            const accel = (targetFlow - c.hairFlow) * stiffness - c.hairFlowVel * damping;
            c.hairFlowVel += accel * dt;
            c.hairFlow += c.hairFlowVel * dt;
            c.hairFlutter += dt * (5.2 + Math.abs(swing.angVel) * 4.4);
          }
        });
        if (bothSwinging) {
          this.swingHeartTimer -= dt;
          if (this.swingHeartTimer <= 0) {
            this.swingHeartTimer = 2.1;
            const tf = swing.getSeatTransform(this.boy.groundY);
            this.particles.spawnHearts(tf.seatX, tf.seatY - 90, 2, false);
          }
        }
      }
      if (bothSitting) {
        this.benchChatTimer -= dt;
        if (this.benchChatTimer <= 0) {
          this.triggerBenchChat();
        }
        this.benchHeartTimer -= dt;
        if (this.benchHeartTimer <= 0) {
          this.benchHeartTimer = 1.6;
          this.particles.spawnHearts((this.boy.x + this.girl.x) / 2, this.boy.groundY - 135, 2, false);
        }
      }

      // Periodic funny itchy reminder while Sean still has his takoyaki allergy
      if (
        this.boy.hasAllergy &&
        this.boy.state !== STATES.MEDICINE &&
        this.boy.state !== STATES.EATING
      ) {
        this.boy.allergyElapsed += dt;
        this.boy.allergyBubbleTimer -= dt;
        if (this.boy.allergyBubbleTimer <= 0) {
          this.boy.allergyBubbleTimer = 6.5;
          const itchyPool = this.content.allergyMessages?.itchy || [
            "So itchy... need Cetirizine pls! 😖",
          ];
          const msg = itchyPool[Math.floor(Math.random() * itchyPool.length)];
          this.particles.spawnFloatingText(this.boy.x, this.boy.y - 172, msg, "#ff9ebb");
        }
      }

      // Sync Iza's worried state while Sean has an allergy (or is still mid-medicine)
      const shouldWorry = this.boy.hasAllergy || this.boy.state === STATES.MEDICINE;
      this.girl.worriedAboutPartner = shouldWorry;
      if (shouldWorry) {
        this.girl.worriedElapsed += dt;
        if (this.izaWorriedDelay > 0) {
          this.izaWorriedDelay -= dt;
          if (this.izaWorriedDelay <= 0) {
            this.izaWorriedDelay = 0;
            const worriedPool = this.content.allergyMessages?.izaWorried || [
              "Bebi!! Are you okay?! Take Cetirizine!! 😟",
            ];
            const msg = worriedPool[Math.floor(Math.random() * worriedPool.length)];
            this.particles.spawnFloatingText(this.girl.x, this.girl.y - 166, msg, "#ffe3ec");
          }
        }
      } else {
        this.girl.worriedElapsed = 0;
      }

      // Iza's anime "phew~" relief sequence right after Sean finishes taking Cetirizine
      if (this.girl.reliefTimer > 0) {
        this.girl.reliefElapsed += dt;
        this.girl.reliefTimer = Math.max(0, this.girl.reliefTimer - dt);

        if (this.girl.reliefStage === 0 && this.girl.reliefElapsed >= 0.55) {
          this.girl.reliefStage = 1;
          this.audio.playRelief?.();
          this.particles.spawnDust(this.girl.x + 14, this.girl.y - 108, 2);
          const reliefPool = this.content.allergyMessages?.izaRelief || [
            "Phew~ thank goodness you're okay, Bebi!! 😮‍💨♥",
          ];
          const msg = reliefPool[Math.floor(Math.random() * reliefPool.length)];
          this.particles.spawnFloatingText(this.girl.x, this.girl.y - 166, msg, "#e0fbff");
        } else if (this.girl.reliefStage === 1 && this.girl.reliefElapsed >= 2.05) {
          this.girl.reliefStage = 2;
          this.particles.spawnHearts(this.girl.x, this.girl.y - 144, 5, false);
          this.particles.spawnSparkles(this.girl.x, this.girl.y - 134, 8, "#ffd166");
        }

        if (this.girl.reliefTimer <= 0) {
          this.girl.reliefTimer = 0;
          this.girl.reliefElapsed = 0;
          this.girl.reliefStage = 0;
        }
      }

      // Check stomp-style piggyback trigger (only when girl jumps onto boy)
      this._checkPiggybackLanding();
    }

    /** Draw both characters in proper layering order (using unified couple sheets when available) */
    draw(ctx, sprites, cameraX, time) {
      const boyScreenX = this.boy.x - cameraX;
      const girlScreenX = this.girl.x - cameraX;

      // 1. Unified HD Hug / Kiss sprite-sheet sequences
      const interactionSheet =
        this.interactionKind === "kiss" && sprites.hasCoupleSheet("kiss") ? "kiss" : "hug";
      if (this.isInteracting() && sprites.hasCoupleSheet(interactionSheet)) {
        const dur = CONFIG.INTERACTION_DURATION;
        const t = this.interactionElapsed;
        let frameIdx = 2;

        if (interactionSheet === "kiss") {
          // Dedicated 4-frame Kiss sequence: shy blush -> lean in -> sweet kiss -> beaming smiles!
          if (t < 0.35) frameIdx = 0;
          else if (t < 0.72) frameIdx = 1;
          else if (t < 1.98) frameIdx = 2;
          else frameIdx = 3;
        } else {
          // Dedicated 4-frame Hug/Cuddle sequence: step close -> hold hands -> embrace -> cuddle squeeze -> release
          if (t < 0.28) frameIdx = 0;
          else if (t < 0.56) frameIdx = 1;
          else if (t < 1.38) frameIdx = 2;
          else if (t < dur - 0.52) frameIdx = 3;
          else if (t < dur - 0.26) frameIdx = 2;
          else frameIdx = 1;
        }

        const pulse = frameIdx >= 2 ? Math.sin(t * 4.8) : 0;
        const centerScreenX = this.interactionCenterX - cameraX;
        sprites.drawCoupleSheet(ctx, {
          sheetKey: interactionSheet,
          screenX: centerScreenX,
          groundY: this.boy.groundY,
          facing: this.interactionBoyOnLeft ? 1 : -1,
          frameIdx,
          scaleX: 1 + pulse * 0.015,
          scaleY: 1 - pulse * 0.012,
          offsetY: frameIdx >= 2 ? -Math.abs(pulse) * 1.2 : 0,
          showBlush: false, // HD sprites already have crisp painted pixel blush!
        });
        const label = this.interactionBoyOnLeft
          ? `${this.boy.name} ♥ ${this.girl.name}`
          : `${this.girl.name} ♥ ${this.boy.name}`;
        sprites.drawNameTag(ctx, label, centerScreenX, this.boy.groundY - 160);
        return;
      }

      // 2. Unified HD Piggyback sprite-sheet sequence (2-frame mount -> 2-frame idle -> 4-frame walk cycle)
      if (this.isCarrying() && sprites.hasCoupleSheet("carryWalk")) {
        let sheetKey = "carryIdle";
        let frameIdx = 0;

        if (this.carryMountTimer > 0 && sprites.hasCoupleSheet("carryMount")) {
          sheetKey = "carryMount";
          const progress = 1 - this.carryMountTimer / 0.36;
          frameIdx = Math.min(1, Math.floor(progress * 2));
        } else if (Math.abs(this.boy.vx) > 10) {
          sheetKey = "carryWalk";
          frameIdx = Math.floor(this.carryWalkTime * 7.5) % 4;
        } else if (sprites.hasCoupleSheet("carryIdle")) {
          sheetKey = "carryIdle";
          frameIdx = Math.floor(time * 2.0) % 2;
        }

        const squash = this.boy.landingSquash > 0 ? this.boy.landingSquash / 0.14 : 0;
        sprites.drawCoupleSheet(ctx, {
          sheetKey,
          screenX: boyScreenX,
          groundY: this.boy.groundY,
          facing: this.boy.facing,
          frameIdx,
          scaleX: 1 + squash * 0.08,
          scaleY: 1 - squash * 0.09,
        });
        sprites.drawNameTag(ctx, `${this.boy.name} & ${this.girl.name}`, boyScreenX, this.boy.groundY - 160);
        return;
      }

      // 2a. Dedicated Couple Swinging Together sprite sheet (holding hands in middle, outer hands gripping ropes!)
      if (this.isBothSwinging() && sprites.hasCoupleSheet("swing")) {
        const midX = (boyScreenX + girlScreenX) / 2;
        const feetY = (this.boy.y + this.girl.y) / 2;
        const sc = this.girl.swingScale || 1;
        const z = this.girl.swingZ || 0;
        sprites.drawCoupleSwing(ctx, {
          screenX: midX,
          feetY,
          scale: sc,
          z,
          hairFlow: this.girl.hairFlow || 0,
          hairFlutter: this.girl.hairFlutter || 0,
          seanHasAllergy: this.boy.hasAllergy,
        });
        sprites.drawNameTag(
          ctx,
          `${this.boy.name} ♥ ${this.girl.name}`,
          midX,
          feetY - Math.round(148 * sc)
        );
        return;
      }

      // 2b. Holding Hands (Together mode): dedicated HD sprites for jumping, walking (Sean-lead & Iza-lead) & idle!
      const pairDist = Math.abs(this.boy.x - this.girl.x);
      const activeChar = this.getActiveCharacter();
      const syncedHeight = Math.abs(this.boy.y - this.girl.y) <= 24;
      const canHoldHands =
        this.followMode &&
        !this.boy.hasAllergy &&
        !this.isEating() &&
        !this.isTakingMedicine() &&
        syncedHeight &&
        this.boy.state !== STATES.SITTING &&
        this.girl.state !== STATES.SITTING &&
        this.boy.state !== STATES.SWINGING &&
        this.girl.state !== STATES.SWINGING &&
        this.boy.catReactTimer <= 0 &&
        this.girl.catReactTimer <= 0 &&
        this.boy.throwTimer <= 0 &&
        this.girl.throwTimer <= 0 &&
        this.boy.fetchCheerTimer <= 0 &&
        this.girl.fetchCheerTimer <= 0 &&
        this.girl.reliefTimer <= 0 &&
        pairDist <= 56;

      const boyLeads = activeChar === this.boy;
      const walkSheetKey =
        boyLeads && sprites.hasCoupleSheet("holdWalkBoy") ? "holdWalkBoy" : "holdWalk";
      const jumpLift = Math.max(0, this.boy.groundY - activeChar.y);
      const landSquash = activeChar.landingSquash > 0 ? activeChar.landingSquash / 0.14 : 0;

      // Synchronized mid-air jump while STILL holding hands!
      const isAirborneHolding = canHoldHands && (!this.boy.onGround || !this.girl.onGround);
      if (isAirborneHolding) {
        const midX = (boyScreenX + girlScreenX) / 2;
        const vyRatio = Math.max(-1, Math.min(1, activeChar.vy / 680));
        const scaleY = 1 - vyRatio * 0.065;
        const scaleX = 1 + vyRatio * 0.045;
        const movingHoriz = Math.abs(activeChar.vx) > 10;

        if (movingHoriz && sprites.hasCoupleSheet(walkSheetKey)) {
          const holdFacing = activeChar.vx > 0 ? 1 : -1;
          const jumpFrame = activeChar.vy < 0 ? 0 : 2;
          sprites.drawCoupleSheet(ctx, {
            sheetKey: walkSheetKey,
            screenX: midX,
            groundY: this.boy.groundY,
            facing: holdFacing,
            frameIdx: jumpFrame,
            jumpLift,
            scaleX,
            scaleY,
            tilt: holdFacing * 0.035,
            showBlush: false,
          });
          const boyOnLeft = walkSheetKey === "holdWalkBoy" ? holdFacing === -1 : holdFacing === 1;
          const label = boyOnLeft
            ? `${this.boy.name} ♥ ${this.girl.name}`
            : `${this.girl.name} ♥ ${this.boy.name}`;
          sprites.drawNameTag(ctx, label, midX, this.boy.groundY - jumpLift - 156);
          return;
        } else if (sprites.hasCoupleSheet("hug")) {
          const boyOnLeft = this.boy.x <= this.girl.x;
          sprites.drawCoupleSheet(ctx, {
            sheetKey: "hug",
            screenX: midX,
            groundY: this.boy.groundY,
            facing: boyOnLeft ? 1 : -1,
            frameIdx: 1,
            jumpLift,
            scaleX,
            scaleY,
            showBlush: false,
          });
          const label = boyOnLeft
            ? `${this.boy.name} ♥ ${this.girl.name}`
            : `${this.girl.name} ♥ ${this.boy.name}`;
          sprites.drawNameTag(ctx, label, midX, this.boy.groundY - jumpLift - 156);
          return;
        }
      }

      const isWalkingHolding = canHoldHands && this.boy.onGround && Math.abs(activeChar.vx) > 10;

      if (isWalkingHolding && sprites.hasCoupleSheet(walkSheetKey)) {
        const midX = (boyScreenX + girlScreenX) / 2;
        const holdFacing = activeChar.vx > 0 ? 1 : -1;
        const frameIdx = Math.floor(this.holdWalkTime * 7.5) % 4;
        const walkBob = -Math.abs(Math.sin(this.holdWalkTime * 11)) * 2.2;
        sprites.drawCoupleSheet(ctx, {
          sheetKey: walkSheetKey,
          screenX: midX,
          groundY: this.boy.groundY,
          facing: holdFacing,
          frameIdx,
          scaleX: 1 + landSquash * 0.06,
          scaleY: 1 - landSquash * 0.07,
          offsetY: walkBob,
          showBlush: false,
        });
        // Match left-to-right name order with whoever is visually on the left
        const boyOnLeft = walkSheetKey === "holdWalkBoy" ? holdFacing === -1 : holdFacing === 1;
        const label = boyOnLeft
          ? `${this.boy.name} ♥ ${this.girl.name}`
          : `${this.girl.name} ♥ ${this.boy.name}`;
        sprites.drawNameTag(ctx, label, midX, this.boy.groundY - 156);
        return;
      }

      const bothIdleHolding =
        canHoldHands &&
        this.boy.onGround &&
        Math.abs(activeChar.vx) <= 10 &&
        this.boy.state === STATES.IDLE &&
        this.girl.state === STATES.IDLE &&
        sprites.hasCoupleSheet("hug");

      if (bothIdleHolding) {
        const midX = (boyScreenX + girlScreenX) / 2;
        const boyOnLeft = this.boy.x <= this.girl.x;
        const holdFacing = boyOnLeft ? 1 : -1;
        const breath = Math.sin(time * 2.4);
        sprites.drawCoupleSheet(ctx, {
          sheetKey: "hug",
          screenX: midX,
          groundY: this.boy.groundY,
          facing: holdFacing,
          frameIdx: 1, // Official HD Sean & Iza standing together holding hands!
          scaleX: (1 - breath * 0.006) * (1 + landSquash * 0.06),
          scaleY: (1 + breath * 0.01) * (1 - landSquash * 0.07),
          showBlush: false,
        });
        const label = boyOnLeft
          ? `${this.boy.name} ♥ ${this.girl.name}`
          : `${this.girl.name} ♥ ${this.boy.name}`;
        sprites.drawNameTag(ctx, label, midX, this.boy.groundY - 156);
        return;
      }

      // 3. Normal free-roam individual rendering + floating white name tags
      if (this.isCarrying()) {
        sprites.drawCharacter(ctx, this.girl, girlScreenX, this.girl.groundY, time);
        sprites.drawCharacter(ctx, this.boy, boyScreenX, this.boy.groundY, time);
        sprites.drawNameTag(ctx, `${this.boy.name} & ${this.girl.name}`, boyScreenX, this.boy.y - 160);
      } else {
        const active = this.getActiveCharacter();
        if (active === this.girl) {
          sprites.drawCharacter(ctx, this.boy, boyScreenX, this.boy.groundY, time);
          sprites.drawCharacter(ctx, this.girl, girlScreenX, this.girl.groundY, time);
        } else {
          sprites.drawCharacter(ctx, this.girl, girlScreenX, this.girl.groundY, time);
          sprites.drawCharacter(ctx, this.boy, boyScreenX, this.boy.groundY, time);
        }

        // Draw crisp pixel-art linked holding hands while walking side-by-side in Together mode!
        if (canHoldHands) {
          this._drawWalkingHeldHands(ctx, boyScreenX, girlScreenX, this.boy.groundY, time);
        }

        // Float crisp white name tags right above each character's head
        const boyTagOffset = this.boy.state === STATES.SITTING ? 146 : 156;
        const girlTagOffset = this.girl.state === STATES.SITTING ? 136 : 144;
        sprites.drawNameTag(ctx, this.boy.name, boyScreenX, this.boy.y - boyTagOffset);
        sprites.drawNameTag(ctx, this.girl.name, girlScreenX, this.girl.y - girlTagOffset);
      }
    }

    /** Draw neat, compact clasped pixel hands right between their inner wrists while walking together */
    _drawWalkingHeldHands(ctx, boyScreenX, girlScreenX, groundY, time) {
      const midX = Math.round((boyScreenX + girlScreenX) / 2);
      const bob = -Math.abs(Math.sin(time * 11)) * 2.2;
      const handY = Math.round(groundY - 54 + bob);

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      // Compact neat clasped pixel hands bridging only the tiny wrist gap (zero stretched arms!)
      ctx.fillStyle = "#2b1620";
      ctx.fillRect(midX - 6, handY - 3, 12, 8);
      ctx.fillStyle = "#f2b892";
      ctx.fillRect(midX - 5, handY - 2, 10, 6);
      ctx.fillStyle = "#ffe0c4";
      ctx.fillRect(midX - 4, handY - 2, 5, 2);
      ctx.fillStyle = "#df9c76";
      ctx.fillRect(midX - 3, handY + 2, 6, 2);

      // Tiny warm floating pink pixel heart above their held hands
      if (PW.drawPixelHeart) {
        const heartBob = Math.sin(time * 4.2) * 2;
        PW.drawPixelHeart(ctx, midX, handY - 14 + heartBob, 1.3, "#ff7597", 0.9);
      }

      ctx.restore();
    }
  }

  PW.Character = Character;
  PW.CoupleController = CoupleController;
})(window.PixelWorld);
