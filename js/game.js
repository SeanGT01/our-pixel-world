/**
 * ============================================================================
 *  GAME.JS — Main Delta-Time requestAnimationFrame Loop, Camera & Lifecycle
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const {
    CONFIG,
    DiscordNotifier,
    AudioManager,
    InputManager,
    SpriteManager,
    ParticleSystem,
    CoupleController,
    CompanionCat,
    RoamingDog,
    ParkBench,
    FairySwing,
    TakoyakiStall,
    SkyMagicSystem,
    WorldActivities,
    WorldRenderer,
    SectionManager,
    SurpriseCutscene,
    UIManager,
  } = PW;

  class PixelWorldGame {
    constructor() {
      this.content = window.SITE_CONTENT || {};
      this.wrapper = document.getElementById("game-wrapper");
      this.canvas = document.getElementById("game-canvas");
      this.ctx = this.canvas.getContext("2d");

      this.zoom = 1;
      this.zoomMode = "normal"; // "normal" (100%) | "close" (135% on PC) | "wide" (scenic fit)
      try {
        const saved = window.localStorage.getItem("pixelLoveWorld_zoom_v2");
        if (saved === "close" || saved === "wide" || saved === "normal") {
          this.zoomMode = saved;
        }
      } catch (_) {}
      this.viewW = (this.wrapper && this.wrapper.clientWidth) || window.innerWidth;
      this.viewH = (this.wrapper && this.wrapper.clientHeight) || window.innerHeight;
      this.groundHeight = this.viewH < 480 ? 74 : CONFIG.GROUND_HEIGHT;
      this.groundY = this.viewH - this.groundHeight;

      this.cameraX = 0;
      this.time = 0;
      this.lastFrameTs = 0;
      this.paused = false;
      this._introWarmFrames = 0;

      // Surprise Gift Box, Magic Scissors & Cutscene state
      this.hasMagicScissors = false;
      this.scissorsEquipped = false;
      this.surpriseOpened = false;
      this.boxOpenAnim = null; // { timer, duration, boxX, boxY, lastLineIdx }
      this.obtainAnimActive = false;
      this.introCutscene = null; // { timer, stage, boyStartX, boyTargetX }
      this.introCutsceneStaging = false;
      this._wasCarrying = false;
      this.elExplosionSubtitle = document.getElementById("explosion-subtitle");

      // Subsystems
      this.notifier = DiscordNotifier ? new DiscordNotifier(this.content) : null;
      this.notifier?.notifyVisit();
      this.audio = new AudioManager();
      this.audio.initFromContent(this.content.audio);
      this.audio.enableAutoStart();
      this.input = new InputManager();
      this.sprites = new SpriteManager();
      this.particles = new ParticleSystem();
      let savedTime = "sunset";
      let savedWeather = "clear";
      try {
        savedTime = window.localStorage.getItem("pixelWorldTimeOfDay") || "sunset";
        savedWeather = window.localStorage.getItem("pixelWorldWeather") || "clear";
      } catch (_) {}
      this.world = new WorldRenderer(savedTime);
      this.skyMagic = SkyMagicSystem ? new SkyMagicSystem(this.audio, this.particles, this.content, savedWeather) : null;
      this.activities = WorldActivities ? new WorldActivities(this.content, this.audio, this.particles) : null;
      this.sections = new SectionManager(this.content);
      this.cutscene = SurpriseCutscene ? new SurpriseCutscene(this.audio, this.sprites, this.world, this.notifier) : null;
      this.bench = new ParkBench(CONFIG.BENCH_X);
      this.swing = FairySwing ? new FairySwing(CONFIG.SWING_X) : null;
      this.takoyaki = new TakoyakiStall(CONFIG.TAKOYAKI_X, this.audio, this.particles, this.content);
      this.couple = new CoupleController(this.groundY, this.audio, this.particles, this.content);
      this.cat = new CompanionCat(this.groundY, this.audio, this.particles, this.content);
      this.dogs = RoamingDog
        ? [
            new RoamingDog({
              id: "chope",
              name: "Chope",
              prefix: "chope",
              startX: 740,
              minX: CONFIG.WORLD_PADDING_LEFT + 60,
              maxX: 2550,
              groundY: this.groundY,
              audio: this.audio,
              particles: this.particles,
              barkPitch: 0.96,
              walkSpeed: 112,
              startFacing: -1,
            }),
            new RoamingDog({
              id: "panda",
              name: "Panda",
              prefix: "panda",
              startX: 1460,
              minX: 980,
              maxX: CONFIG.WORLD_WIDTH - CONFIG.WORLD_PADDING_RIGHT - 80,
              groundY: this.groundY,
              audio: this.audio,
              particles: this.particles,
              barkPitch: 1.12,
              walkSpeed: 118,
              startFacing: 1,
            }),
          ]
        : [];

      this.ui = new UIManager(this.content, this.audio, {
        onNotify: (cat, desc, opts) => this.notifier?.notify(cat, desc, opts),
        onIntroWorldReveal: () => this._prepareIntroCutsceneStage(),
        onIntroCutsceneStart: () => this._startIntroCutscene(),
        onIntroCutsceneEnd: (skipped) => this._finishIntroCutscene(skipped),
        onStart: () => {
          this.audio.unlock();
          this.particles.spawnHearts(
            (this.couple.boy.x + this.couple.girl.x) / 2,
            this.groundY - 120,
            10,
            false
          );
          this.ui.showBanner("Walk right to explore, or jump onto his back for a piggyback ride! ♥", 4200);
        },
        onHug: () => this._triggerCoupleAction("hug"),
        onKiss: () => this._triggerCoupleAction("kiss"),
        onGetDown: () => {
          if (this.couple.dismountCarry()) {
            this.ui.showBanner(this.content.coupleMessages?.carryEnd || "Safe landing! ♥", 2000);
            this.notifier?.notify("interaction", `${this.content.herName || "Iza"} hopped off the piggyback ride ♥`, { key: "carry-end" });
          }
        },
        onSitBench: () => {
          if (!this.ui.modalOpen && !this.ui.introVisible) {
            this.audio.unlock();
            this.couple.sitCharacterOnBench(this.couple.getActiveCharacter(), this.bench);
            this.notifier?.notify("interaction", `${this.content.herName || "Iza"} sat on the Cozy Park Bench 🪑`, { key: "bench-sit" });
          }
        },
        onCallPartnerBench: () => {
          this.audio.unlock();
          this.couple.callPartnerToBench(this.bench);
          this.notifier?.notify("interaction", `${this.content.herName || "Iza"} called ${this.couple.getPartnerCharacter().name} to sit on the bench ♥`, { key: "bench-call" });
        },
        onBenchChat: () => {
          this.audio.unlock();
          this.audio.playOpen();
          this.couple.triggerBenchChat();
          this.notifier?.notify("interaction", `${this.content.herName || "Iza"} chatted on the Cozy Park Bench 💬♥`, { key: "bench-chat" });
        },
        onStandUp: () => {
          this.audio.unlock();
          this.couple.standUpFromBench(this.couple.getActiveCharacter(), true);
          this.notifier?.notify("interaction", `${this.content.herName || "Iza"} stood up from the bench 🪑`, { key: "bench-stand" });
        },
        onTakoyaki: () => this._handleTakoyakiInteract(),
        onTakeCetirizine: () => this._handleTakeCetirizine(),
        onFeedPet: (targetId) => this._handleFeedPet(targetId),
        onSwingPush: () => {
          this.audio.unlock();
          this.couple.pushSwing(this.swing);
          this.notifier?.notify("interaction", `${this.content.herName || "Iza"} pushed the Fairy-Light Swing higher! 🌿✨`, { key: "swing-push" });
        },
        onSwingCallPartner: () => {
          this.audio.unlock();
          this.couple.callPartnerToSwing(this.swing);
          this.notifier?.notify("interaction", `${this.content.herName || "Iza"} called ${this.couple.getPartnerCharacter().name} to swing together! 🌿♥`, { key: "swing-call" });
        },
        onSwingHopOff: () => {
          this.audio.unlock();
          this.couple.dismountSwing(this.couple.getActiveCharacter(), this.couple.isBothSwinging());
          this.notifier?.notify("interaction", `${this.content.herName || "Iza"} hopped off the Fairy-Light Swing 🌿`, { key: "swing-off" });
        },
        onSnapPhoto: () => this._handleSnapPhoto(),
        onSwitchChar: () => this._handleSwitchChar(),
        onCycleTime: () => this._handleCycleTime(),
        onCycleWeather: () => this._handleCycleWeather(),
        onToggleFollow: () => this._handleToggleFollow(),
        onTossBall: () => this._handleTossBall(),
        onToggleZoom: () => this._handleToggleZoom(),
        onToggleScissors: () => this._handleToggleScissors(),
        onModalToggle: (isOpen) => {
          if (isOpen) this.input.resetAll();
        },
        onResume: () => this._setPaused(false),
        onSurpriseReveal: () => {
          const active = this.couple.getActiveCharacter();
          this.particles.spawnHearts(active.x, active.top - 10, 22, true);
          this.particles.spawnSparkles(active.x, active.top, 18, "#ffd166");
          this.skyMagic?.triggerGrandFinale(active.x, this.groundY);
        },
      });

      this.ui.buildMinimap(this.sections.sections, (sec) => {
        const active = this.couple.getActiveCharacter();
        const diff = sec.worldX - active.x;
        if (Math.abs(diff) <= CONFIG.SECTION_INTERACT_RANGE) {
          this._openSection(sec);
        } else {
          const dir = diff > 0 ? "right ➡" : "⬅ left";
          this.ui.showBanner(`${sec.icon} ${sec.title} is to the ${dir}!`, 2400);
        }
      });

      this.ui.updateTimeButton(this.world.getTheme().label);
      if (this.skyMagic) {
        this.ui.updateWeatherButton(this.skyMagic.getWeatherMeta().label);
      }
      this.ui.updateFollowButton(this.couple.followMode);
      this.ui.updateZoomButton(this.zoomMode);
      if (this.activities) {
        const prog = this.activities.getTulipProgress();
        this.ui.updateTulipCounter(prog.found, prog.total);
      }
      const startsAsIza = this.couple.getActiveCharacter().id === "girl";
      this.ui.updateTulipVisibility(startsAsIza);
      this.ui.updateScissorsSlot({ owned: false, equipped: false, isIza: startsAsIza });
      this._resizeCanvas();
      this._bindLifecycleEvents();

      // Start the animation loop
      requestAnimationFrame((ts) => this._loop(ts));
    }

    _isPCScreen(rawW) {
      const hasCoarsePointer =
        window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      return !hasCoarsePointer && rawW >= 960;
    }

    _resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vv = window.visualViewport;
      const rawW = Math.max(
        240,
        Math.round((this.wrapper && this.wrapper.clientWidth) || (vv && vv.width) || window.innerWidth)
      );
      const rawH = Math.max(
        240,
        Math.round((this.wrapper && this.wrapper.clientHeight) || (vv && vv.height) || window.innerHeight)
      );

      if (this.zoomMode === "close" && this._isPCScreen(rawW)) {
        // PC zoomed-in view: 35% closer for lush, big pixel art on desktop/laptop screens
        this.zoom = 1.35;
      } else if (this.zoomMode === "wide") {
        // Scenic wide framing (~1240x610 visible world units showing Bench -> Quotes -> Takoyaki -> Gallery)
        const fitWide = Math.min(rawW / 1240, rawH / 610);
        this.zoom = Math.max(0.52, Math.min(0.80, fitWide));
      } else {
        this.zoom = 1;
      }

      this.viewW = Math.max(240, Math.round(rawW / this.zoom));
      this.viewH = Math.max(240, Math.round(rawH / this.zoom));
      this.canvas.width = Math.floor(rawW * dpr);
      this.canvas.height = Math.floor(rawH * dpr);
      this.ctx.setTransform(dpr * this.zoom, 0, 0, dpr * this.zoom, 0, 0);
      this.ctx.imageSmoothingEnabled = false;

      this.groundHeight = this.viewH < 480 ? 74 : CONFIG.GROUND_HEIGHT;
      this.groundY = this.viewH - this.groundHeight;
      this.couple.setGroundY(this.groundY);
      this.cat.setGroundY(this.groundY);
      this.dogs.forEach((d) => d.setGroundY(this.groundY));
      this._clampCamera();
    }

    _scheduleOrientationResize() {
      this._resizeCanvas();
      // Mobile browsers often settle visualViewport dimensions 100-350ms after rotation
      window.setTimeout(() => this._resizeCanvas(), 120);
      window.setTimeout(() => this._resizeCanvas(), 350);
    }

    _bindLifecycleEvents() {
      window.addEventListener("resize", () => this._resizeCanvas());
      window.addEventListener("orientationchange", () => this._scheduleOrientationResize());
      if (window.screen && window.screen.orientation && window.screen.orientation.addEventListener) {
        window.screen.orientation.addEventListener("change", () => this._scheduleOrientationResize());
      }
      if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", () => this._resizeCanvas());
      }

      // Once all sprites finish loading during the intro quiz, run 1 silent GPU warm-up render
      // so zero textures upload cold when the celebration burst reveals the world!
      window.addEventListener("load", () => {
        if (this.ui.introVisible && !this.ui.quizUnlocked) {
          this._introWarmFrames = 0;
        }
      });

      // Pause cleanly when the tab loses focus or visibility changes
      document.addEventListener("visibilitychange", () => {
        if (document.hidden && !this.cutscene?.active && !this.boxOpenAnim && !this.introCutscene) {
          this._setPaused(true);
        }
      });
      window.addEventListener("blur", () => {
        this.input.resetAll();
        if (
          !this.ui.introVisible &&
          !this.cutscene?.active &&
          !this.boxOpenAnim &&
          !this.obtainAnimActive &&
          !this.introCutscene &&
          !this.introCutsceneStaging
        ) {
          this._setPaused(true);
        }
      });

      // Click / tap on Shooting Stars, Cloud, Chope, Panda, Takoyaki Stall, Arcade, or Lantern Pier!
      this.canvas.addEventListener("pointerdown", (e) => {
        if (
          this.ui.introVisible ||
          this.ui.modalOpen ||
          this.paused ||
          this.obtainAnimActive ||
          this.boxOpenAnim ||
          this.introCutscene ||
          this.introCutsceneStaging ||
          this.cutscene?.active
        ) {
          return;
        }
        const rect = this.canvas.getBoundingClientRect();
        const sx = (e.clientX - rect.left) / (this.zoom || 1);
        const sy = (e.clientY - rect.top) / (this.zoom || 1);
        if (this.skyMagic && this.skyMagic.tryWishOnStar(sx, sy, this.cameraX)) {
          this.audio.unlock();
          this.notifier?.notify("interaction", `${this.content.herName || "Iza"} wished on a Shooting Star! 🌠✨`, { key: "wish-star" });
          return;
        }
        if (this.cat.hitTest(sx, sy, this.cameraX)) {
          this.audio.unlock();
          if (this.cat.pet()) {
            this.couple.reactToCat(this.cat);
            this.notifier?.notify("interaction", `${this.content.herName || "Iza"} petted ${this.cat.name || "Cloud"} 🐱♥`, { key: "pet-cloud" });
          }
          return;
        }
        for (let i = 0; i < this.dogs.length; i++) {
          const dog = this.dogs[i];
          if (dog.hitTest(sx, sy, this.cameraX)) {
            this.audio.unlock();
            if (dog.pet()) {
              this.couple.reactToDog(dog);
              this.notifier?.notify("interaction", `${this.content.herName || "Iza"} petted ${dog.name || "dog"} 🐶♥`, { key: `pet-${dog.id}` });
            }
            return;
          }
        }
        const active = this.couple.getActiveCharacter();
        if (
          this.takoyaki.isNear(active.x) &&
          this.takoyaki.hitTest(sx, sy, this.cameraX, this.groundY)
        ) {
          this._handleTakoyakiInteract();
          return;
        }
        if (
          this.activities &&
          this.activities.isNearTreatStand(active.x) &&
          this.activities.hitTestTreatStand(sx, sy, this.cameraX, this.groundY)
        ) {
          this._handleFeedPet("auto");
          return;
        }
        if (
          this.activities &&
          this.activities.isNearArcade(active.x) &&
          this.activities.hitTestArcade(sx, sy, this.cameraX, this.groundY)
        ) {
          this._openArcade("catch");
          return;
        }
        if (
          this.activities &&
          this.activities.isNearMemoryArcade(active.x) &&
          this.activities.hitTestMemoryArcade(sx, sy, this.cameraX, this.groundY)
        ) {
          this._openArcade("memory");
          return;
        }
        if (
          this.swing &&
          this.swing.isNear(active.x) &&
          this.swing.hitTest(sx, sy, this.cameraX, this.groundY)
        ) {
          this._handleSwingInteract();
          return;
        }
      });
    }

    _setPaused(paused) {
      this.paused = paused;
      if (paused) {
        this.input.resetAll();
      } else {
        this.lastFrameTs = performance.now();
      }
      this.ui.setPaused(paused);
      this.audio.setPaused(paused);
    }

    _triggerCoupleAction(kind) {
      if (this.ui.modalOpen || this.ui.introVisible) return;
      this.audio.unlock();
      if (this.couple.startCoupleInteraction(kind)) {
        this.input.resetAll();
        const her = this.content.herName || "Iza";
        const msg = kind === "kiss" ? `${her} shared a pixel kiss! 💋` : `${her} gave a warm hug! 🤗`;
        this.notifier?.notify("interaction", msg, { key: `couple-${kind}`, cooldownMs: 45000 });
      }
    }

    _handleTakoyakiInteract() {
      if (this.ui.modalOpen || this.ui.introVisible) return;
      if (
        this.couple.isInteracting() ||
        this.couple.isCarrying() ||
        this.couple.isActiveEating() ||
        this.couple.isActiveTakingMedicine()
      ) {
        return;
      }
      const active = this.couple.getActiveCharacter();
      if (
        active.state === PW.STATES.SITTING ||
        active.state === PW.STATES.SWINGING ||
        !this.takoyaki.isNear(active.x)
      ) {
        return;
      }

      this.audio.unlock();
      const result = this.takoyaki.interact(active, this.groundY);
      if (result === "ordered") {
        this.ui.showBanner("🐙 Takoyaki ordered! Cooking, please wait...", 2400);
        this.notifier?.notify("interaction", `${this.content.herName || "Iza"} ordered Takoyaki at the stall 🐙`, { key: "takoyaki", cooldownMs: 60000 });
      } else if (result === "eat") {
        if (this.couple.startEatingTakoyaki(active)) {
          this.input.resetAll();
          const who = active.name || (active.id === "girl" ? "Iza" : "Sean");
          this.notifier?.notify(
            "interaction",
            `${who} ate Takoyaki! ${active.id === "boy" ? "(uh-oh, squid allergy! 🐙🤧)" : "(yum! 🐙♥)"}`,
            { key: `eat-tako-${active.id}` }
          );
        }
      }
    }

    _handleTakeCetirizine() {
      if (this.ui.modalOpen || this.ui.introVisible) return;
      this.audio.unlock();
      if (this.couple.startTakeCetirizine()) {
        this.input.resetAll();
        this.notifier?.notify("interaction", `${this.content.herName || "Iza"} cured ${this.content.hisName || "Sean"} with Cetirizine! 💊♥`, { key: "cetirizine" });
      }
    }

    _handleSwitchChar() {
      if (this.ui.modalOpen || this.ui.introVisible || this.obtainAnimActive || this.boxOpenAnim || this.cutscene?.active) {
        return;
      }
      const switched = this.couple.toggleControlledCharacter();
      if (switched) {
        const isIza = switched === "girl";
        if (!isIza) {
          this.scissorsEquipped = false;
          this.couple.girl.scissorsEquipped = false;
        }
        this.ui.updateTulipVisibility(isIza);
        this.ui.updateScissorsSlot({
          owned: this.hasMagicScissors && !this.surpriseOpened,
          equipped: this.scissorsEquipped,
          isIza,
        });
        const label = isIza ? (this.content.herName || "Iza") : (this.content.hisName || "Sean");
        this.ui.showBanner(`Now controlling ${label}! ♥`, 1800);
        this.audio.playOpen();
        this.notifier?.notify("interaction", `Switched character to **${label}** 🔄`, { key: `switch-${switched}` });
      } else {
        this.ui.showBanner("Finish the current moment first! ♥", 1600);
      }
    }

    _handleToggleScissors() {
      if (this.ui.modalOpen || this.ui.introVisible || this.obtainAnimActive || this.boxOpenAnim || this.cutscene?.active) {
        return;
      }
      if (!this.hasMagicScissors || this.surpriseOpened) return;
      const active = this.couple.getActiveCharacter();
      if (!active || active.id !== "girl") return;

      this.audio.unlock();
      this.audio.playOpen?.();
      this.scissorsEquipped = !this.scissorsEquipped;
      this.couple.girl.scissorsEquipped = this.scissorsEquipped;
      this.ui.updateScissorsSlot({
        owned: true,
        equipped: this.scissorsEquipped,
        isIza: true,
      });
      if (this.scissorsEquipped) {
        this.particles.spawnSparkles(active.x, active.top + 36, 10, "#ffd166");
        this.ui.showBanner("✂️ Magic Scissors equipped! Go open the Magic Box ♥", 2800);
        this.notifier?.notify("interaction", `${this.content.herName || "Iza"} equipped the Magic Scissors ✂️✨`, { key: "scissors-equip" });
      } else {
        this.ui.showBanner("Magic Scissors unequipped.", 1800);
        this.notifier?.notify("interaction", `${this.content.herName || "Iza"} unequipped the Magic Scissors ✂️`, { key: "scissors-unequip" });
      }
    }

    _handleCycleTime() {
      const theme = this.world.cycleTimeOfDay();
      this.ui.updateTimeButton(theme.label);
      try {
        window.localStorage.setItem("pixelWorldTimeOfDay", theme.id);
      } catch (_) {}
      this.audio.playOpen();
      this.ui.showBanner(`Sky changed to ${theme.label}`, 1600);
      this.notifier?.notify("interaction", `Changed time of day to **${theme.label}**`, { key: `time-${theme.id}` });
    }

    _handleCycleWeather() {
      if (!this.skyMagic) return;
      this.audio.unlock();
      const meta = this.skyMagic.cycleWeather();
      this.ui.updateWeatherButton(meta.label);
      try {
        window.localStorage.setItem("pixelWorldWeather", meta.id);
      } catch (_) {}
      this.audio.playOpen();
      const tip = meta.id === "stars" ? " — tap any shooting star to wish!" : "";
      this.ui.showBanner(`Weather: ${meta.label}${tip}`, 2200);
      this.notifier?.notify("interaction", `Changed weather to **${meta.label}**`, { key: `weather-${meta.id}` });
    }

    _handleToggleFollow() {
      if (this.ui.modalOpen || this.ui.introVisible) return;
      this.audio.unlock();
      const enabled = this.couple.toggleFollowMode();
      this.ui.updateFollowButton(enabled);
      this.audio.playOpen();
      const partner = this.couple.getPartnerCharacter().name;
      this.ui.showBanner(
        enabled ? `🤝 ${partner} is now walking together with you! ♥` : `Solo stroll mode — ${partner} will wait here.`,
        2100
      );
      this.notifier?.notify(
        "interaction",
        enabled ? `Turned **Together Mode ON** (holding hands! 🤝♥)` : `Turned **Together Mode OFF**`,
        { key: `follow-${enabled}` }
      );
    }

    _handleTossBall() {
      if (this.ui.modalOpen || this.ui.introVisible || !this.activities) return;
      if (
        this.couple.isInteracting() ||
        this.couple.isActiveEating() ||
        this.couple.isActiveTakingMedicine() ||
        this.couple.isActiveSwinging()
      ) {
        return;
      }
      this.audio.unlock();
      const active = this.couple.getActiveCharacter();
      this.notifier?.notify("interaction", `${active.name || "Iza"} tossed the ball to play fetch with Chope & Panda 🎾🐶`, { key: "ball-toss" });
      this.couple.startThrowBall(active, () => {
        this.activities.tossBall(active, this.dogs, (thrower, dog) => {
          this.couple.celebrateFetchReturn(thrower, dog);
        });
      });
    }

    _handleFeedPet(targetId = "auto") {
      if (this.ui.modalOpen || this.ui.introVisible || !this.activities) return;
      if (
        this.couple.isInteracting() ||
        this.couple.isCarrying() ||
        this.couple.isActiveEating() ||
        this.couple.isActiveTakingMedicine() ||
        this.couple.isActiveSitting() ||
        this.couple.isActiveSwinging()
      ) {
        return;
      }
      this.audio.unlock();
      const active = this.couple.getActiveCharacter();
      if (!active || active.throwTimer > 0) return;

      const chosen = this.activities.resolveTreatTarget(targetId);
      const treatKind = chosen === "cloud" ? "fish" : "bone";
      const petLabel =
        chosen === "cloud" ? "Cloud 🐱" :
        chosen === "chope" ? "Chope 🐶" :
        chosen === "panda" ? "Panda 🐶" : "the pets 🐾";
      this.notifier?.notify("interaction", `${active.name || "Iza"} tossed a ${treatKind === "fish" ? "fish 🐟" : "bone 🦴"} to ${petLabel} at the Pet Treat Stand`, { key: `treat-${chosen}` });

      this.couple.startThrowBall(
        active,
        () => {
          this.activities.tossTreat(chosen, active, this.cat, this.dogs);
        },
        treatKind
      );
    }

    _handleSwingInteract() {
      if (this.ui.modalOpen || this.ui.introVisible || !this.swing) return;
      if (
        this.couple.isInteracting() ||
        this.couple.isCarrying() ||
        this.couple.isActiveEating() ||
        this.couple.isActiveTakingMedicine() ||
        this.couple.isActiveSitting()
      ) {
        return;
      }
      this.audio.unlock();
      if (this.couple.isActiveSwinging()) {
        this.couple.pushSwing(this.swing);
        this.notifier?.notify("interaction", `${this.content.herName || "Iza"} pushed the Fairy-Light Swing higher! 🌿✨`, { key: "swing-push" });
      } else {
        this.couple.mountSwing(this.couple.getActiveCharacter(), this.swing);
        this.notifier?.notify("interaction", `${this.content.herName || "Iza"} hopped onto the Fairy-Light Swing 🌿`, { key: "swing-mount" });
      }
    }

    _handleSnapPhoto() {
      if (this.ui.modalOpen || this.ui.introVisible || this.paused) return;
      this.audio.unlock();
      // Render a clean photo-only frame (zero instructions, zero prompts, zero floating dialogues!)
      this._render(true);
      const active = this.couple.getActiveCharacter();
      const zoneName = this.sections.getCurrentZoneName(active.x);
      this.ui.openPolaroidSnapModal(this.canvas, zoneName);
      this.notifier?.notify("interaction", `${this.content.herName || "Iza"} snapped a Polaroid photo at ${zoneName} 📸`, { key: "polaroid", cooldownMs: 45000 });
    }

    _handleToggleZoom() {
      if (this.ui.modalOpen || this.ui.introVisible) return;
      this.audio.unlock();
      this.audio.playOpen?.();

      const rawW = Math.max(
        240,
        Math.round((this.wrapper && this.wrapper.clientWidth) || window.innerWidth)
      );
      const isPC = this._isPCScreen(rawW);

      if (isPC) {
        // PC cycle: 100% -> 135% (+35% zoomed in!) -> Wide -> 100%
        if (this.zoomMode === "normal") this.zoomMode = "close";
        else if (this.zoomMode === "close") this.zoomMode = "wide";
        else this.zoomMode = "normal";
      } else {
        // Mobile / narrow screens: 100% <-> Wide scenic fit
        this.zoomMode = this.zoomMode === "wide" ? "normal" : "wide";
      }

      try {
        window.localStorage.setItem("pixelLoveWorld_zoom_v2", this.zoomMode);
      } catch (_) {}
      this.ui.updateZoomButton(this.zoomMode);
      this._resizeCanvas();
      // Keep the active character comfortably framed right after zooming
      const active = this.couple.getActiveCharacter();
      this.cameraX = active.x - this.viewW * 0.45;
      this._clampCamera();

      const bannerMsg =
        this.zoomMode === "close"
          ? "🔍 Zoom 135% (PC Close-Up)"
          : this.zoomMode === "wide"
            ? "🔍 Wide Scenic View"
            : "🔍 Default View (100%)";
      this.ui.showBanner(bannerMsg, 1800);
      this.notifier?.notify("interaction", `Changed camera zoom to **${bannerMsg}**`, { key: `zoom-${this.zoomMode}` });
    }

    _openArcade(gameType = "catch") {
      if (this.ui.modalOpen || this.ui.introVisible) return;
      this.audio.unlock();
      this.audio.playOpen();
      const active = this.couple.getActiveCharacter();
      this.ui.openArcadeModal(
        active,
        (finalScore) => {
          if (finalScore >= 120) {
            this.skyMagic?.launchHeartFirework(active.x, this.groundY);
          }
        },
        gameType
      );
      this.notifier?.notify(
        "interaction",
        gameType === "memory"
          ? `${this.content.herName || "Iza"} is playing Couple Memory Match 🃏`
          : `${this.content.herName || "Iza"} is playing Tulip Arcade 🕹️`,
        { key: `arcade-${gameType}`, cooldownMs: 60000 }
      );
    }

    _openSection(section) {
      if (!section) return;

      const active = this.couple.getActiveCharacter();

      // Special Surprise Gift Box quest logic (Iza + Magic Scissors -> Fullscreen Cutscene)
      if (section.id === "surprise") {
        if (this.surpriseOpened || this.boxOpenAnim || this.cutscene?.active) {
          return;
        }
        if (active && active.id !== "girl") {
          this.audio.playWrong?.();
          this.particles.spawnFloatingText(
            active.x,
            active.top - 26,
            "Only Iza can open this",
            "#ffd166"
          );
          this.notifier?.notify("interaction", `Tried to open Magic Box as ${this.content.hisName || "Sean"} 🎁`, { key: "magicbox-sean" });
          return;
        }
        if (!this.scissorsEquipped) {
          this.audio.playWrong?.();
          this.particles.spawnFloatingText(
            active.x,
            active.top - 26,
            "You need something to open this",
            "#ffb3c6"
          );
          if (this.hasMagicScissors) {
            this.ui.pulseScissorsSlot();
          }
          this.notifier?.notify("interaction", `${this.content.herName || "Iza"} checked the Magic Box (needs Magic Scissors equipped ✂️)`, { key: "magicbox-locked" });
          return;
        }
        this._startSurpriseBoxOpening(section);
        return;
      }

      // Restrict Iza-only sections (such as the Quotes Jar) when controlling Sean
      if (section.izaOnly && active && active.id === "boy") {
        this.audio.playWrong?.();
        this.particles.spawnFloatingText(
          active.x,
          active.top - 26,
          `This section is for ${this.content.herName || "Iza"} to see ♥`,
          "#ffd166"
        );
        return;
      }

      this.audio.playOpen();
      const firstVisit = this.sections.markVisited(section.id);
      if (firstVisit) {
        this.ui.refreshMinimapVisited(this.sections.sections);
        this.particles.spawnSparkles(section.worldX, this.groundY - 90, 14, "#ffd166");
      }
      this.ui.openSectionModal(section);
      this.notifier?.notify(
        "interaction",
        `${this.content.herName || "Iza"} opened ${section.icon || "✨"} ${section.title}`,
        { key: `section-${section.id}`, cooldownMs: 60000 }
      );
    }

    _startSurpriseBoxOpening(section) {
      if (
        this.surpriseOpened ||
        this.boxOpenAnim ||
        this.cutscene?.active ||
        this.couple.isInteracting() ||
        this.couple.isCarrying() ||
        this.couple.isActiveSitting() ||
        this.couple.isActiveSwinging() ||
        this.couple.isActiveEating() ||
        this.couple.isActiveTakingMedicine()
      ) {
        return;
      }

      this.audio.unlock();
      this.surpriseOpened = true;
      this.sections.setSurpriseOpened(true);

      const firstVisit = this.sections.markVisited(section.id);
      if (firstVisit) {
        this.ui.refreshMinimapVisited(this.sections.sections);
      }

      this.scissorsEquipped = false;
      this.couple.girl.scissorsEquipped = false;
      this.ui.updateScissorsSlot({ owned: false, equipped: false, isIza: false });
      this.ui.hideBanner();
      this.input.resetAll();

      // Stop movement calmly facing the gift box, with Sean nearby & Iza gasping at the sudden light
      const boy = this.couple.boy;
      const girl = this.couple.girl;
      if (Math.abs(boy.x - section.worldX) > 210) {
        boy.x = section.worldX - 88;
      }
      boy.vx = 0;
      boy.vy = 0;
      boy.y = this.groundY;
      boy.state = PW.STATES.IDLE;
      boy.facing = girl.x >= boy.x ? 1 : -1;

      girl.vx = 0;
      girl.vy = 0;
      girl.y = this.groundY;
      girl.state = PW.STATES.IDLE;
      girl.facing = section.worldX >= girl.x ? 1 : -1;
      girl.worriedAboutPartner = true;
      girl.worriedElapsed = 0;

      document.body.classList.add("cutscene-active");
      this.notifier?.notify(
        "milestone",
        `${this.content.herName || "Iza"} opened the Magic Box and triggered the fireworks cutscene! 🎁🎆💖`,
        { key: "magic-box-opened", once: true, color: 0xc77dff }
      );
      this.audio.playLightExplosion?.(8.6);
      this.audio.playSurprise?.();
      this.particles.spawnSparkles(section.worldX, this.groundY - 44, 24, "#ffd166");
      this.particles.spawnHearts(section.worldX, this.groundY - 56, 14, true);

      if (this.elExplosionSubtitle) {
        this.elExplosionSubtitle.innerHTML = "";
        this.elExplosionSubtitle.classList.add("hidden");
        this.elExplosionSubtitle.classList.remove("on-light", "fade-in");
      }

      this.boxOpenAnim = {
        timer: 0,
        duration: 8.6,
        boxX: section.worldX,
        boxY: this.groundY - 40,
        lastLineIdx: -1,
      };
    }

    _prepareIntroCutsceneStage() {
      this.introCutsceneStaging = true;
      document.body.classList.add("intro-cutscene-active");
      this.input.resetAll();

      // Stage Sean & Iza at the exact Starting Meadow spot (Sean steps gently toward Iza as she arrives)
      const boy = this.couple.boy;
      const girl = this.couple.girl;
      girl.x = CONFIG.GIRL_START_X;
      girl.y = this.groundY;
      girl.vx = 0;
      girl.vy = 0;
      girl.facing = 1;
      girl.state = PW.STATES.IDLE;
      girl.onGround = true;

      boy.x = CONFIG.BOY_START_X + 52;
      boy.y = this.groundY;
      boy.vx = 0;
      boy.vy = 0;
      boy.facing = -1;
      boy.state = PW.STATES.IDLE;
      boy.onGround = true;

      this.cameraX = (girl.x + CONFIG.BOY_START_X) * 0.5 - this.viewW * 0.5;
      this._clampCamera();
    }

    _startIntroCutscene() {
      this.introCutsceneStaging = false;
      if (this.paused) {
        this._setPaused(false);
      }
      this.audio.unlock();
      document.body.classList.add("intro-cutscene-active");
      this.input.resetAll();

      const boy = this.couple.boy;
      const girl = this.couple.girl;
      girl.x = CONFIG.GIRL_START_X;
      girl.y = this.groundY;
      girl.facing = 1;
      girl.state = PW.STATES.IDLE;

      this.introCutscene = {
        timer: 0,
        stage: 0,
        cloudGreeted: false,
        cloudArrived: false,
        hugStarted: false,
        hugEnded: false,
        breezeTimer: 0,
        boyStartX: boy.x,
        boyTargetX: CONFIG.BOY_START_X,
      };
      this.ui.showIntroCutscene();
    }

    _finishIntroCutscene(skipped = false) {
      if (!this.introCutscene && !this.introCutsceneStaging) return;
      this.introCutscene = null;
      this.introCutsceneStaging = false;

      document.body.classList.remove("intro-cutscene-active");
      this.ui.hideIntroCutscene();
      this.input.resetAll();

      // Cleanly clear any active intro welcome hug state
      this.couple.interactionKind = null;
      this.couple.interactionTimer = 0;
      this.couple.interactionElapsed = 0;

      const boy = this.couple.boy;
      const girl = this.couple.girl;
      boy.x = CONFIG.BOY_START_X;
      boy.y = this.groundY;
      boy.vx = 0;
      boy.vy = 0;
      boy.facing = -1;
      boy.state = PW.STATES.IDLE;
      boy.interactionType = null;
      boy.onGround = true;

      girl.x = CONFIG.GIRL_START_X;
      girl.y = this.groundY;
      girl.vx = 0;
      girl.vy = 0;
      girl.facing = 1;
      girl.state = PW.STATES.IDLE;
      girl.interactionType = null;
      girl.onGround = true;

      this.audio.unlock();
      this.audio.playOpen?.();
      this.particles.spawnHearts(
        (boy.x + girl.x) * 0.5,
        this.groundY - 124,
        skipped ? 8 : 14,
        !skipped
      );
      this.ui.showBanner("Walk right to explore, or jump onto his back for a piggyback ride! ♥", 4200);
      this.notifier?.notify(
        "interaction",
        skipped
          ? `${this.content.herName || "Iza"} skipped the intro welcome cutscene ⏭`
          : `${this.content.herName || "Iza"} finished watching Sean's intro welcome & clicked Explore! ✨♥`,
        { key: "intro-cutscene-end" }
      );
    }

    _finishSurpriseCutscene() {
      document.body.classList.remove("cutscene-active");

      const boxX = 3900;
      const boy = this.couple.boy;
      const girl = this.couple.girl;
      boy.x = boxX - 58;
      boy.y = this.groundY;
      boy.vx = 0;
      boy.vy = 0;
      boy.facing = 1;
      boy.state = PW.STATES.IDLE;
      boy.onGround = true;

      girl.x = boxX + 58;
      girl.y = this.groundY;
      girl.vx = 0;
      girl.vy = 0;
      girl.facing = -1;
      girl.state = PW.STATES.IDLE;
      girl.onGround = true;
      girl.scissorsEquipped = false;
      girl.worriedAboutPartner = false;
      girl.worriedElapsed = 0;

      this.cameraX = boxX - this.viewW * 0.5;
      this._clampCamera();
      this.input.resetAll();

      const isIza = this.couple.getActiveCharacter().id === "girl";
      this.ui.updateScissorsSlot({ owned: false, equipped: false, isIza });
      this.ui.updateTulipVisibility(isIza);
      this.particles.spawnHearts(boxX, this.groundY - 120, 12, false);
      this.ui.showBanner("♥ Our Magic Box has been opened ♥", 4200);
      this.notifier?.notify("milestone", `${this.content.herName || "Iza"} finished the fireworks cutscene and returned to the world ♥`, { key: "cutscene-return" });
    }

    _clampCamera() {
      const maxCam = Math.max(0, CONFIG.WORLD_WIDTH - this.viewW);
      this.cameraX = Math.max(0, Math.min(maxCam, this.cameraX));
    }

    _update(dt) {
      // During fullscreen cutscene, let SurpriseCutscene own its own animation loop
      if (this.cutscene && this.cutscene.active) {
        this.input.endFrame();
        return;
      }

      // During the brief petal/heart celebration reveal right before Sean starts talking
      if (this.introCutsceneStaging && !this.introCutscene) {
        this.couple.boy.updateTimers(dt);
        this.couple.girl.updateTimers(dt);
        this.cat.update(dt, this.couple.girl, false, this.bench.worldX);
        this.skyMagic?.update(dt, this.viewW, this.groundY, this.world.timeOfDay);
        this.particles.update(dt, this.viewH, this.groundHeight);
        this.input.endFrame();
        return;
      }

      // In-world Intro Welcome Cutscene right at the Starting Meadow
      if (this.introCutscene) {
        if (this.input.mutePressed) {
          const muted = this.audio.toggleMute();
          this.ui.updateMuteButton(muted);
        }
        if (this.input.escapePressed) {
          this.input.endFrame();
          this._finishIntroCutscene(true);
          return;
        }

        const ic = this.introCutscene;
        ic.timer += dt;
        const t = ic.timer;
        const boy = this.couple.boy;
        const girl = this.couple.girl;
        const his = this.content.hisName || "Sean";
        const her = this.content.herName || "Iza";
        const hugX = CONFIG.GIRL_START_X + 58; // Cozy embrace spot right beside Iza

        // Gentle gravity for Iza's excited little reaction hop
        if (!girl.onGround || girl.vy < 0) {
          girl.vy += 1280 * dt;
          girl.y += girl.vy * dt;
          if (girl.y >= this.groundY) {
            girl.y = this.groundY;
            girl.vy = 0;
            girl.onGround = true;
            girl.landingSquash = 0.14;
          }
        }

        // Character movement & welcome hug choreography across the Starting Meadow
        if (t < 1.05) {
          // 0.00s .. 1.05s: Sean walks gently closer to greet Iza
          const u = Math.min(1, t / 1.05);
          const ease = 1 - Math.pow(1 - u, 2.2);
          boy.x = ic.boyStartX + (ic.boyTargetX - ic.boyStartX) * ease;
          boy.facing = -1;
          boy.state = PW.STATES.WALKING;
          girl.facing = 1;
          girl.state = girl.onGround ? PW.STATES.IDLE : PW.STATES.JUMPING;
        } else if (t < 7.25) {
          // 1.05s .. 7.25s: Sean & Iza stand warmly facing each other as they talk & Cloud visits!
          boy.x = ic.boyTargetX;
          boy.facing = -1;
          boy.state = PW.STATES.IDLE;
          girl.facing = 1;
          girl.state = girl.onGround ? PW.STATES.IDLE : PW.STATES.JUMPING;
        } else if (t < 7.95) {
          // 7.25s .. 7.95s: Sean walks right up to Iza for a warm welcome hug!
          const u = Math.min(1, (t - 7.25) / 0.70);
          const ease = 1 - Math.pow(1 - u, 2.0);
          boy.x = ic.boyTargetX + (hugX - ic.boyTargetX) * ease;
          boy.facing = -1;
          boy.state = PW.STATES.WALKING;
          girl.facing = 1;
          girl.state = PW.STATES.IDLE;
        } else if (t < 10.65) {
          // 7.95s .. 10.65s: Unified Warm Welcome Hug! (couple_hug.png)
          if (!ic.hugStarted) {
            ic.hugStarted = true;
            boy.x = hugX;
            this.couple.interactionKind = "hug";
            this.couple.interactionTimer = 2.75;
            this.couple.interactionElapsed = 0;
            this.couple.interactionCenterX = (boy.x + girl.x) * 0.5;
            this.couple.interactionBoyOnLeft = false;
            boy.state = PW.STATES.INTERACTING;
            boy.interactionType = "hug";
            girl.state = PW.STATES.INTERACTING;
            girl.interactionType = "hug";
            this.audio.playHug?.();
            this.particles.spawnHearts(this.couple.interactionCenterX, this.groundY - 134, 12, true);
          }
          this.couple.interactionElapsed += dt;
          if (Math.random() < dt * 2.2) {
            this.particles.spawnHearts(this.couple.interactionCenterX, this.groundY - 128, 1, false);
          }
        } else if (t < 11.45) {
          // 10.65s .. 11.45s: Gently release hug and step back to Starting Meadow spot
          if (!ic.hugEnded) {
            ic.hugEnded = true;
            this.couple.interactionKind = null;
            this.couple.interactionTimer = 0;
            this.couple.interactionElapsed = 0;
            boy.interactionType = null;
            girl.interactionType = null;
            boy.state = PW.STATES.WALKING;
            girl.state = PW.STATES.IDLE;
          }
          const u = Math.min(1, (t - 10.65) / 0.80);
          const ease = 1 - Math.pow(1 - u, 2.0);
          boy.x = hugX + (ic.boyTargetX - hugX) * ease;
          boy.facing = 1;
          boy.state = PW.STATES.WALKING;
          girl.facing = 1;
          girl.state = PW.STATES.IDLE;
        } else {
          boy.x = ic.boyTargetX;
          boy.facing = -1;
          boy.state = PW.STATES.IDLE;
          girl.facing = 1;
          girl.state = PW.STATES.IDLE;
        }

        boy.updateTimers(dt);
        girl.updateTimers(dt);

        // Cloud trots happily over to Iza's feet at 2.4s to welcome her with a cute "Meow~ ♥"!
        const catGoalX = CONFIG.GIRL_START_X - 56;
        if (t >= 2.4 && !ic.cloudArrived) {
          const dx = catGoalX - this.cat.x;
          if (Math.abs(dx) > 6) {
            this.cat.facing = dx > 0 ? 1 : -1;
            this.cat.state = "WALK";
            this.cat.x += Math.sign(dx) * Math.min(Math.abs(dx), 145 * dt);
            this.cat.animTime += dt;
          } else {
            ic.cloudArrived = true;
            this.cat.x = catGoalX;
            this.cat.facing = 1;
            this.cat.state = "SIT";
            this.cat.vy = -180; // Cute excited kitty hop!
            this.cat.animTime = 0;
            if (!ic.cloudGreeted) {
              ic.cloudGreeted = true;
              this.audio.playMeow?.();
              this.particles.spawnFloatingText(this.cat.x, this.groundY - 76, "Meow~ ♥", "#ffd6e5");
              this.particles.spawnHearts(this.cat.x, this.groundY - 64, 4, false);
            }
          }
          // Apply gentle kitty hop gravity
          if (this.cat.y < this.groundY || this.cat.vy < 0) {
            this.cat.vy += 1200 * dt;
            this.cat.y += this.cat.vy * dt;
            if (this.cat.y >= this.groundY) {
              this.cat.y = this.groundY;
              this.cat.vy = 0;
            }
          }
        } else {
          this.cat.update(dt, girl, false, this.bench.worldX);
        }

        const midX = (boy.x + girl.x) * 0.5;

        // Beat 1 (0.90s): Sean's warm welcome greeting
        if (ic.stage === 0 && t >= 0.90) {
          ic.stage = 1;
          this.ui.setIntroCutsceneLine(his, "Hi Baby, it seems you've figured out how to come here ♥", "sean");
          this.audio.playHeart?.();
          boy.catReactTimer = 3.0;
          this.particles.spawnHearts(midX, this.groundY - 126, 7, false);
        }

        // Beat 2 (4.35s): Iza's happy hop & sweet surprised reply
        if (ic.stage === 1 && t >= 4.35) {
          ic.stage = 2;
          girl.vy = -245;
          girl.onGround = false;
          girl.catReactTimer = 3.2;
          this.ui.setIntroCutsceneLine(her, "Wait... you made all of this for me?", "iza");
          this.audio.playOpen?.();
          this.particles.spawnHearts(girl.x, this.groundY - 134, 6, false);
        }

        // Beat 3 (8.05s): Sean speaks warmly during their welcome hug
        if (ic.stage === 2 && t >= 8.05) {
          ic.stage = 3;
          this.ui.setIntroCutsceneLine(his, "I hope you enjoy this world I've made for you.", "sean");
        }

        // Beat 4 (11.20s): Heartfelt teaser hint about the trail & Surprise + golden sakura breeze
        if (ic.stage === 3 && t >= 11.20) {
          ic.stage = 4;
          boy.catReactTimer = 4.2;
          girl.catReactTimer = 4.2;
          this.ui.setIntroCutsceneLine(
            his,
            "Every spot along this trail holds a little piece of us — don't miss the surprise at the end ♥",
            "sean"
          );
          this.audio.playHeart?.();
          this.particles.spawnSparkles(midX + 60, this.groundY - 110, 16, "#ffd166");
          this.particles.spawnHearts(midX, this.groundY - 134, 10, true);
        }

        // Beat 5 (13.40s): Reveal the glowing "✨ Explore ♥" button
        if (ic.stage === 4 && t >= 13.40) {
          ic.stage = 5;
          this.ui.showIntroExploreButton();
        }

        // Soft celebratory sakura breeze drifting gently across the Starting Meadow
        ic.breezeTimer -= dt;
        if (ic.breezeTimer <= 0 && t >= 0.8) {
          ic.breezeTimer = t >= 10.8 ? 0.22 : 0.48;
          this.particles.spawnSparkles(
            this.cameraX + Math.random() * this.viewW,
            this.groundY - 80 - Math.random() * 140,
            1,
            Math.random() < 0.65 ? "#ffb3c6" : "#ffd166"
          );
        }

        // Gentle cinematic camera ease-in (glides softly slightly right on the teaser line!)
        const camLead = t >= 11.2 ? 32 : 0;
        const targetCam = midX + camLead - this.viewW * 0.5;
        this.cameraX += (targetCam - this.cameraX) * (1 - Math.exp(-3.8 * dt));
        this._clampCamera();

        for (let i = 0; i < this.dogs.length; i++) {
          this.dogs[i].update(dt, this.cameraX, this.viewW);
        }
        this.skyMagic?.update(dt, this.viewW, this.groundY, this.world.timeOfDay);
        this.particles.update(dt, this.viewH, this.groundHeight);
        this.input.endFrame();
        return;
      }

      // During gift-box circular light expansion & screen shake before cutscene
      if (this.boxOpenAnim) {
        this.boxOpenAnim.timer += dt;
        const t = this.boxOpenAnim.timer;
        const p = Math.min(1, t / this.boxOpenAnim.duration);

        // Update middle-bottom subtitle conversation between Iza & Sean (no dialogue box!)
        if (this.elExplosionSubtitle) {
          const her = this.content.herName || "Iza";
          const his = this.content.hisName || "Sean";
          const lines = [
            { start: 0.25, end: 2.30, cls: "iza",  speaker: her, text: "W-what's happening?! Why is the box glowing?!" },
            { start: 2.30, end: 4.35, cls: "sean", speaker: his, text: "Baby! Stay close to me—hold my hand!" },
            { start: 4.35, end: 6.40, cls: "iza",  speaker: her, text: "It's getting so bright... I can't see anything!!" },
            { start: 6.40, end: 8.35, cls: "sean", speaker: his, text: "Don't be scared, I've got you... ♥" },
          ];
          let activeIdx = -1;
          for (let i = 0; i < lines.length; i++) {
            if (t >= lines[i].start && t < lines[i].end) {
              activeIdx = i;
              break;
            }
          }
          if (activeIdx !== this.boxOpenAnim.lastLineIdx) {
            this.boxOpenAnim.lastLineIdx = activeIdx;
            if (activeIdx === -1) {
              this.elExplosionSubtitle.classList.add("hidden");
            } else {
              const ln = lines[activeIdx];
              this.elExplosionSubtitle.innerHTML = `<span class="explosion-speaker ${ln.cls}">${ln.speaker}:</span> "${ln.text}"`;
              this.elExplosionSubtitle.classList.remove("hidden", "fade-in");
              void this.elExplosionSubtitle.offsetWidth;
              this.elExplosionSubtitle.classList.add("fade-in");
            }
          }
          this.elExplosionSubtitle.classList.toggle("on-light", p > 0.68);
        }

        const targetCam = this.boxOpenAnim.boxX - this.viewW * 0.5;
        const lerpFactor = 1 - Math.exp(-4.5 * dt);
        this.cameraX += (targetCam - this.cameraX) * lerpFactor;
        this._clampCamera();
        this.skyMagic?.update(dt, this.viewW, this.groundY, this.world.timeOfDay);
        this.particles.update(dt, this.viewH, this.groundHeight);
        if (this.boxOpenAnim.timer >= this.boxOpenAnim.duration) {
          this.boxOpenAnim = null;
          if (this.elExplosionSubtitle) {
            this.elExplosionSubtitle.classList.add("hidden");
            this.elExplosionSubtitle.classList.remove("on-light", "fade-in");
          }
          if (this.cutscene) {
            this.cutscene.start(() => this._finishSurpriseCutscene());
          } else {
            this._finishSurpriseCutscene();
          }
        }
        this.input.endFrame();
        return;
      }

      // Handle global shortcuts even if modal is open
      if (this.input.escapePressed) {
        if (this.ui.modalOpen) {
          this.ui.closeModal();
        } else if (this.paused) {
          this._setPaused(false);
        }
      }
      if (this.input.mutePressed) {
        const muted = this.audio.toggleMute();
        this.ui.updateMuteButton(muted);
        this.notifier?.notify("interaction", muted ? "Muted music 🔇" : "Unmuted music 🎵", { key: `mute-${muted}` });
      }
      if (this.input.switchPressed && !this.ui.modalOpen && !this.ui.introVisible && !this.obtainAnimActive) {
        this._handleSwitchChar();
      }
      if (this.input.timePressed && !this.ui.modalOpen && !this.ui.introVisible && !this.obtainAnimActive) {
        this._handleCycleTime();
      }
      if (this.input.weatherPressed && !this.ui.modalOpen && !this.ui.introVisible && !this.obtainAnimActive) {
        this._handleCycleWeather();
      }
      if (this.input.followPressed && !this.ui.modalOpen && !this.ui.introVisible && !this.obtainAnimActive) {
        this._handleToggleFollow();
      }
      if (this.input.ballPressed && !this.ui.modalOpen && !this.ui.introVisible && !this.obtainAnimActive) {
        this._handleTossBall();
      }
      if (this.input.zoomPressed && !this.ui.modalOpen && !this.ui.introVisible && !this.obtainAnimActive) {
        this._handleToggleZoom();
      }
      if (this.input.snapPressed && !this.ui.modalOpen && !this.ui.introVisible && !this.obtainAnimActive) {
        this._handleSnapPhoto();
      }

      const lockedByUI = this.ui.introVisible || this.ui.modalOpen || this.obtainAnimActive;
      const activeBefore = this.couple.getActiveCharacter();
      const busyAction =
        this.couple.isInteracting() ||
        this.couple.isActiveEating() ||
        this.couple.isActiveTakingMedicine();
      const notSeatedOrSwinging =
        activeBefore.state !== PW.STATES.SITTING &&
        activeBefore.state !== PW.STATES.SWINGING;
      const nearSection = !lockedByUI && !busyAction && notSeatedOrSwinging
        ? this.sections.getNearestSection(activeBefore.x)
        : null;
      const nearBench = !lockedByUI && !busyAction && !this.couple.isCarrying()
        && notSeatedOrSwinging && this.bench.isNear(activeBefore.x);
      const nearTakoyaki = !lockedByUI && !busyAction && !this.couple.isCarrying()
        && notSeatedOrSwinging && this.takoyaki.isNear(activeBefore.x);
      const nearTreatStand = Boolean(
        !lockedByUI && !busyAction && !this.couple.isCarrying() &&
        notSeatedOrSwinging && this.activities?.isNearTreatStand(activeBefore.x)
      );
      const nearArcade = Boolean(
        !lockedByUI && !busyAction && !this.couple.isCarrying() &&
        notSeatedOrSwinging && this.activities?.isNearArcade(activeBefore.x)
      );
      const nearMemoryArcade = Boolean(
        !lockedByUI && !busyAction && !this.couple.isCarrying() &&
        notSeatedOrSwinging && this.activities?.isNearMemoryArcade(activeBefore.x)
      );
      const nearLanternPier = Boolean(
        !lockedByUI && !busyAction && !this.couple.isCarrying() &&
        notSeatedOrSwinging && this.skyMagic?.isNearLanternPier(activeBefore.x)
      );
      const nearSwing = Boolean(
        !lockedByUI && !busyAction && !this.couple.isCarrying() &&
        notSeatedOrSwinging && this.swing?.isNear(activeBefore.x)
      );

      // Handle Action key (E / Enter / Mobile ♥ button)
      if (!lockedByUI && this.input.actionPressed) {
        this.audio.unlock();
        if (this.couple.isCarrying()) {
          // Let couple.update handle dismount via actionPressed
        } else if (this.couple.isActiveEating() || this.couple.isActiveTakingMedicine()) {
          // Let character finish eating or taking Cetirizine
        } else if (this.couple.isActiveSwinging()) {
          this.couple.pushSwing(this.swing);
          this.notifier?.notify("interaction", `${this.content.herName || "Iza"} pushed the Fairy-Light Swing higher! 🌿✨`, { key: "swing-push" });
          this.input.endFrame();
          return;
        } else if (this.couple.isBothSitting()) {
          this.audio.playOpen();
          this.couple.triggerBenchChat();
          this.notifier?.notify("interaction", `${this.content.herName || "Iza"} chatted on the Cozy Park Bench 💬♥`, { key: "bench-chat" });
          this.input.endFrame();
          return;
        } else if (this.couple.isActiveSitting()) {
          this.couple.standUpFromBench(activeBefore, true);
          this.notifier?.notify("interaction", `${this.content.herName || "Iza"} stood up from the bench 🪑`, { key: "bench-stand" });
          this.input.endFrame();
          return;
        } else if (nearSection) {
          this._openSection(nearSection);
          this.input.endFrame();
          return;
        } else if (nearTakoyaki) {
          this._handleTakoyakiInteract();
          this.input.endFrame();
          return;
        } else if (nearTreatStand) {
          this._handleFeedPet("auto");
          this.input.endFrame();
          return;
        } else if (nearArcade) {
          this._openArcade("catch");
          this.input.endFrame();
          return;
        } else if (nearMemoryArcade) {
          this._openArcade("memory");
          this.input.endFrame();
          return;
        } else if (nearLanternPier) {
          this.skyMagic?.interactLanternPier(this.groundY);
          this.notifier?.notify("interaction", `${this.content.herName || "Iza"} released floating Sky Lanterns at Lantern Pier! 🏮✨`, { key: "lantern-pier" });
          this.input.endFrame();
          return;
        } else if (nearSwing) {
          this.couple.mountSwing(activeBefore, this.swing);
          this.notifier?.notify("interaction", `${this.content.herName || "Iza"} hopped onto the Fairy-Light Swing 🌿`, { key: "swing-mount" });
          this.input.endFrame();
          return;
        } else if (nearBench) {
          this.couple.sitCharacterOnBench(activeBefore, this.bench);
          this.notifier?.notify("interaction", `${this.content.herName || "Iza"} sat on the Cozy Park Bench 🪑`, { key: "bench-sit" });
          this.input.endFrame();
          return;
        } else if (this.couple.isInCoupleProximity()) {
          this._triggerCoupleAction("hug");
          this.input.endFrame();
          return;
        }
      }

      // Update swing pendulum before characters so seated positions stay synced
      this.swing?.update(dt, this.couple.getSwingRiderCount());

      // Update characters, takoyaki stall, sky magic, collectibles & pets
      this.couple.update(dt, this.input, lockedByUI, this.bench, this.swing);
      const nowCarrying = this.couple.isCarrying();
      if (nowCarrying && !this._wasCarrying) {
        this.notifier?.notify("interaction", `${this.content.herName || "Iza"} hopped onto ${this.content.hisName || "Sean"}'s back for a piggyback ride! 🥰`, { key: "carry-start" });
        this.ui.updateTulipVisibility(true);
        if (this.scissorsEquipped) {
          this.scissorsEquipped = false;
          this.couple.girl.scissorsEquipped = false;
        }
        this.ui.updateScissorsSlot({
          owned: this.hasMagicScissors && !this.surpriseOpened,
          equipped: false,
          isIza: false,
        });
      } else if (!nowCarrying && this._wasCarrying) {
        this.notifier?.notify("interaction", `${this.content.herName || "Iza"} hopped off the piggyback ride ♥`, { key: "carry-end" });
        const isIzaNow = this.couple.getActiveCharacter().id === "girl";
        this.ui.updateTulipVisibility(isIzaNow);
        this.ui.updateScissorsSlot({
          owned: this.hasMagicScissors && !this.surpriseOpened,
          equipped: this.scissorsEquipped,
          isIza: isIzaNow,
        });
      }
      this._wasCarrying = nowCarrying;

      this.takoyaki.update(dt, this.groundY);
      this.skyMagic?.update(dt, this.viewW, this.groundY, this.world.timeOfDay);
      this.activities?.update(dt, this.groundY, this.couple, this.dogs, {
        onTulipUpdate: (prog) => {
          this.ui.updateTulipCounter(prog.found, prog.total);
          if (prog.found > 0 && prog.found < prog.total) {
            this.notifier?.notify("interaction", `${this.content.herName || "Iza"} found a hidden tulip! (**${prog.found}/${prog.total}** 🌷)`, { key: `tulip-${prog.found}` });
          }
        },
        onAllTulipsFound: (wx, gy) => {
          this.hasMagicScissors = true;
          this.scissorsEquipped = false;
          this.couple.girl.scissorsEquipped = false;
          this.obtainAnimActive = true;
          this.input.resetAll();
          this.notifier?.notify(
            "milestone",
            `${this.content.herName || "Iza"} collected all 8 hidden tulips and unlocked the Magic Scissors! 🌷✂️`,
            { key: "all-tulips-found", once: true, color: 0xffd166 }
          );
          this.skyMagic?.triggerGrandFinale(wx, gy);
          this.audio.playSurprise?.();
          this.ui.playScissorsObtainAnimation(() => {
            this.obtainAnimActive = false;
            const carryingNow = this.couple.isCarrying();
            const isIza = this.couple.getActiveCharacter().id === "girl";
            this.ui.updateScissorsSlot({
              owned: !this.surpriseOpened,
              equipped: this.scissorsEquipped,
              isIza: isIza && !carryingNow,
            });
            this.ui.showBanner(
              carryingNow
                ? "✂️ Magic Scissors unlocked! Hop off piggyback to equip them & open the Magic Box! ♥"
                : "✂️ Tap the Magic Scissors on the right to equip them, then open the Magic Box! ♥",
              5200
            );
          });
        },
      });
      this.cat.update(
        dt,
        this.couple.getActiveCharacter(),
        this.couple.isBothSitting(),
        this.bench.worldX
      );
      for (let i = 0; i < this.dogs.length; i++) {
        this.dogs[i].update(dt, this.cameraX, this.viewW);
      }

      // Update ambient & burst particles
      this.particles.update(dt, this.viewH, this.groundHeight);

      // Smoothly follow active character with camera; auto-center Bench or Fairy-Light Swing when seated/swinging!
      const active = this.couple.getActiveCharacter();
      let targetCam;
      if (this.couple.isActiveSwinging() && this.swing) {
        targetCam = this.swing.worldX - this.viewW * 0.5;
      } else if (this.couple.isActiveSitting() && this.bench) {
        targetCam = this.bench.worldX - this.viewW * 0.5;
      } else {
        const lookahead = this.viewW < 640 ? Math.min(28, CONFIG.CAMERA_LOOKAHEAD) : CONFIG.CAMERA_LOOKAHEAD;
        targetCam = active.x - this.viewW * 0.48 + active.facing * lookahead;
      }
      const lerpFactor = 1 - Math.exp(-CONFIG.CAMERA_LERP * dt);
      this.cameraX += (targetCam - this.cameraX) * lerpFactor;
      this._clampCamera();

      // Update HUD elements
      this.ui.updateMinimapPlayer(active.x, this.sections.getCurrentZoneName(active.x));
      this.ui.updateSwitchButton(active.id, this.couple.isCarrying());
      const freeForProps =
        !lockedByUI &&
        !this.couple.isInteracting() &&
        !this.couple.isCarrying() &&
        !this.couple.isActiveEating() &&
        !this.couple.isActiveTakingMedicine() &&
        active.state !== PW.STATES.SITTING &&
        active.state !== PW.STATES.SWINGING;
      this.ui.updateCouplePrompt({
        showProximity: this.couple.isInCoupleProximity(),
        isCarrying: this.couple.isCarrying(),
        isInteracting: this.couple.isInteracting(),
        isEating: this.couple.isActiveEating(),
        isTakingMedicine: this.couple.isTakingMedicine(),
        seanHasAllergy: this.couple.boy.hasAllergy,
        activeCharId: active.id,
        nearSection,
        nearBench: freeForProps && this.bench.isNear(active.x),
        nearTakoyaki: freeForProps && this.takoyaki.isNear(active.x),
        nearTreatStand: Boolean(freeForProps && this.activities?.isNearTreatStand(active.x)),
        nearArcade: Boolean(
          freeForProps && (this.activities?.isNearArcade(active.x) || this.activities?.isNearMemoryArcade(active.x))
        ),
        nearLanternPier: Boolean(freeForProps && this.skyMagic?.isNearLanternPier(active.x)),
        nearSwing: Boolean(freeForProps && this.swing?.isNear(active.x)),
        takoyakiState: this.takoyaki.state,
        activeSitting: this.couple.isActiveSitting(),
        bothSitting: this.couple.isBothSitting(),
        activeSwinging: this.couple.isActiveSwinging(),
        bothSwinging: this.couple.isBothSwinging(),
        partnerName: this.couple.getPartnerCharacter().name,
        partnerWalkingToBench: this.couple.partnerWalkToBench,
        partnerWalkingToSwing: this.couple.partnerWalkToSwing,
      });

      this.input.endFrame();
    }

    _render(photoMode = false) {
      const ctx = this.ctx;
      ctx.imageSmoothingEnabled = false;

      const cleanMode = photoMode || Boolean(this.boxOpenAnim) || Boolean(this.introCutscene) || this.introCutsceneStaging;
      const shaking = Boolean(this.boxOpenAnim);
      let boxP = 0;

      ctx.save();
      if (shaking) {
        boxP = Math.min(1, this.boxOpenAnim.timer / this.boxOpenAnim.duration);
        const shakeMag = Math.pow(boxP, 1.35) * 9.5;
        const sxOff = (Math.random() - 0.5) * 2 * shakeMag;
        const syOff = (Math.random() - 0.5) * 2 * shakeMag;
        ctx.translate(sxOff, syOff);
      }

      // 1. Parallax sunset/morning/evening sky, stars, clouds, hills, trees, lamps
      this.world.drawBackground(ctx, this.cameraX, this.viewW, this.viewH, this.time, this.groundHeight);

      // 1b. Shooting stars, Tangled-style floating sky lanterns & pixel heart fireworks
      this.skyMagic?.drawSkyLayer(ctx, this.cameraX, this.viewW, this.time);

      // 2. Ambient fireflies & drifting sakura petals
      this.particles.drawAmbient(ctx, this.cameraX, this.viewW, this.time, this.world.timeOfDay);

      // 3. Ground tile strip & flowers
      this.world.drawGround(ctx, this.cameraX, this.viewW, this.viewH, this.groundHeight);

      // 4. World landmarks, milestone sign, bench, takoyaki stall, arcade & lantern pier
      const active = this.couple.getActiveCharacter();
      const canInteractProps =
        !cleanMode &&
        !this.ui.introVisible &&
        !this.ui.modalOpen &&
        !this.obtainAnimActive &&
        !this.couple.isInteracting() &&
        !this.couple.isCarrying() &&
        !this.couple.isActiveEating() &&
        !this.couple.isActiveTakingMedicine() &&
        active.state !== PW.STATES.SITTING &&
        active.state !== PW.STATES.SWINGING;

      const nearSection =
        !cleanMode &&
        !this.ui.introVisible && !this.ui.modalOpen && !this.obtainAnimActive && !this.couple.isInteracting() &&
        active.state !== PW.STATES.SWINGING
          ? this.sections.getNearestSection(active.x)
          : null;
      this.sections.draw(ctx, this.cameraX, this.viewW, this.groundY, this.time, nearSection);

      this.activities?.drawMilestoneSign(ctx, this.cameraX, this.viewW, this.groundY, this.time);
      this.bench.drawBack(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.bench.isNear(active.x));
      this.takoyaki.draw(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.takoyaki.isNear(active.x), cleanMode);
      this.activities?.drawTreatStand(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.activities.isNearTreatStand(active.x));
      this.activities?.drawArcadeCabinet(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.activities.isNearArcade(active.x));
      this.activities?.drawMemoryArcadeCabinet(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.activities.isNearMemoryArcade(active.x));
      this.skyMagic?.drawLanternPier(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.skyMagic.isNearLanternPier(active.x));
      this.swing?.drawBack(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.swing.isNear(active.x));

      // 5. Pixel characters, companion kitty, roaming dogs & collectibles/ball (tulips visible to Iza only!)
      this.couple.draw(ctx, this.sprites, this.cameraX, this.time);
      this.swing?.drawFront(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.swing.isNear(active.x));
      this.cat.draw(ctx, this.sprites, this.cameraX);
      for (let i = 0; i < this.dogs.length; i++) {
        this.dogs[i].draw(ctx, this.sprites, this.cameraX);
      }
      this.activities?.drawCollectiblesAndBall(
        ctx,
        this.cameraX,
        this.viewW,
        this.groundY,
        this.time,
        active.id === "girl" || this.couple.isCarrying()
      );

      // 6. Foreground weather (cozy rain + ripples or sakura wind), hearts, sparkles & messages
      this.skyMagic?.drawForegroundWeather(ctx);
      this.particles.drawEffects(ctx, this.cameraX, this.viewW, { skipText: photoMode || Boolean(this.boxOpenAnim) });

      ctx.restore();

      // 7. Expanding glowing circular light from the Surprise gift box fading into the cutscene
      if (this.boxOpenAnim) {
        const cx = this.boxOpenAnim.boxX - this.cameraX;
        const cy = this.boxOpenAnim.boxY;
        const maxR = Math.hypot(this.viewW, this.viewH) * 1.2;
        // Gentle pulsing glow while Sean & Iza talk, then surges into full blinding white explosion
        const pulse = Math.sin(this.boxOpenAnim.timer * 7.5) * 6;
        const r = Math.max(24, 34 + Math.pow(boxP, 2.35) * maxR + pulse);

        ctx.save();
        const grad = ctx.createRadialGradient(cx, cy, Math.max(4, r * 0.10), cx, cy, r);
        grad.addColorStop(0, "rgba(255, 255, 255, 1)");
        grad.addColorStop(0.42, "rgba(255, 246, 206, 0.96)");
        grad.addColorStop(0.74, "rgba(255, 214, 148, 0.72)");
        grad.addColorStop(1, "rgba(255, 180, 205, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // Fullscreen warm-white bloom over the final 30% so transition to cutscene is seamless
        if (boxP > 0.70) {
          const bloomAlpha = Math.min(1, (boxP - 0.70) / 0.30);
          ctx.fillStyle = `rgba(255, 250, 238, ${bloomAlpha})`;
          ctx.fillRect(0, 0, this.viewW, this.viewH);
        }
        ctx.restore();
      }
    }

    _loop(ts) {
      if (!this.lastFrameTs) this.lastFrameTs = ts;
      const rawDt = (ts - this.lastFrameTs) / 1000;
      this.lastFrameTs = ts;
      const dt = Math.min(CONFIG.MAX_DT, Math.max(0, rawDt));

      if (!this.paused) {
        // While the solid opaque intro quiz covers the screen (before Q3 is solved),
        // render 2 warm-up frames so GPU textures are ready, then idle cleanly so Q3 unlock never hitches!
        const coveredByQuiz = this.ui.introVisible && !this.ui.quizUnlocked;
        if (coveredByQuiz) {
          if (this._introWarmFrames < 2) {
            this._introWarmFrames += 1;
            this._update(dt);
            this._render();
          } else {
            this.input.endFrame();
          }
          requestAnimationFrame((nextTs) => this._loop(nextTs));
          return;
        }
        this.time += dt;
        this._update(dt);
      } else {
        // Allow Escape to resume cleanly even while paused
        if (this.input.escapePressed) {
          this._setPaused(false);
        }
        this.input.endFrame();
      }
      if (!this.cutscene?.active) {
        this._render();
      }

      requestAnimationFrame((nextTs) => this._loop(nextTs));
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    // Expose game instance on window for easy debugging & inspection
    window.pixelWorldGame = new PixelWorldGame();
  });
})(window.PixelWorld);
