/**
 * ============================================================================
 *  GAME.JS — Main Delta-Time requestAnimationFrame Loop, Camera & Lifecycle
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const {
    CONFIG,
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

      // Subsystems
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
          }
        },
        onSitBench: () => {
          if (!this.ui.modalOpen && !this.ui.introVisible) {
            this.audio.unlock();
            this.couple.sitCharacterOnBench(this.couple.getActiveCharacter(), this.bench);
          }
        },
        onCallPartnerBench: () => {
          this.audio.unlock();
          this.couple.callPartnerToBench(this.bench);
        },
        onBenchChat: () => {
          this.audio.unlock();
          this.audio.playOpen();
          this.couple.triggerBenchChat();
        },
        onStandUp: () => {
          this.audio.unlock();
          this.couple.standUpFromBench(this.couple.getActiveCharacter(), true);
        },
        onTakoyaki: () => this._handleTakoyakiInteract(),
        onTakeCetirizine: () => this._handleTakeCetirizine(),
        onFeedPet: (targetId) => this._handleFeedPet(targetId),
        onSwingPush: () => {
          this.audio.unlock();
          this.couple.pushSwing(this.swing);
        },
        onSwingCallPartner: () => {
          this.audio.unlock();
          this.couple.callPartnerToSwing(this.swing);
        },
        onSwingHopOff: () => {
          this.audio.unlock();
          this.couple.dismountSwing(this.couple.getActiveCharacter(), this.couple.isBothSwinging());
        },
        onSnapPhoto: () => this._handleSnapPhoto(),
        onSwitchChar: () => this._handleSwitchChar(),
        onCycleTime: () => this._handleCycleTime(),
        onCycleWeather: () => this._handleCycleWeather(),
        onToggleFollow: () => this._handleToggleFollow(),
        onTossBall: () => this._handleTossBall(),
        onToggleZoom: () => this._handleToggleZoom(),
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

      // Pause cleanly when the tab loses focus or visibility changes
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          this._setPaused(true);
        }
      });
      window.addEventListener("blur", () => {
        this.input.resetAll();
        if (!this.ui.introVisible) {
          this._setPaused(true);
        }
      });

      // Click / tap on Shooting Stars, Cloud, Chope, Panda, Takoyaki Stall, Arcade, or Lantern Pier!
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.ui.introVisible || this.ui.modalOpen || this.paused) return;
        const rect = this.canvas.getBoundingClientRect();
        const sx = (e.clientX - rect.left) / (this.zoom || 1);
        const sy = (e.clientY - rect.top) / (this.zoom || 1);
        if (this.skyMagic && this.skyMagic.tryWishOnStar(sx, sy, this.cameraX)) {
          this.audio.unlock();
          return;
        }
        if (this.cat.hitTest(sx, sy, this.cameraX)) {
          this.audio.unlock();
          if (this.cat.pet()) {
            this.couple.reactToCat(this.cat);
          }
          return;
        }
        for (let i = 0; i < this.dogs.length; i++) {
          const dog = this.dogs[i];
          if (dog.hitTest(sx, sy, this.cameraX)) {
            this.audio.unlock();
            if (dog.pet()) {
              this.couple.reactToDog(dog);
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
      } else if (result === "eat") {
        if (this.couple.startEatingTakoyaki(active)) {
          this.input.resetAll();
        }
      }
    }

    _handleTakeCetirizine() {
      if (this.ui.modalOpen || this.ui.introVisible) return;
      this.audio.unlock();
      if (this.couple.startTakeCetirizine()) {
        this.input.resetAll();
      }
    }

    _handleSwitchChar() {
      if (this.ui.modalOpen || this.ui.introVisible) return;
      const switched = this.couple.toggleControlledCharacter();
      if (switched) {
        const label = switched === "girl" ? (this.content.herName || "Girl") : (this.content.hisName || "Boy");
        this.ui.showBanner(`Now controlling ${label}! ♥`, 1800);
        this.audio.playOpen();
      } else {
        this.ui.showBanner("Finish the current moment first! ♥", 1600);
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
      this.activities.tossTreat(targetId, active, this.cat, this.dogs);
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
      } else {
        this.couple.mountSwing(this.couple.getActiveCharacter(), this.swing);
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
    }

    _openSection(section) {
      if (!section) return;

      // Restrict Iza-only sections (such as the Quotes Jar) when controlling Sean
      const active = this.couple.getActiveCharacter();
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
    }

    _clampCamera() {
      const maxCam = Math.max(0, CONFIG.WORLD_WIDTH - this.viewW);
      this.cameraX = Math.max(0, Math.min(maxCam, this.cameraX));
    }

    _update(dt) {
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
      }
      if (this.input.switchPressed && !this.ui.modalOpen && !this.ui.introVisible) {
        this._handleSwitchChar();
      }
      if (this.input.timePressed && !this.ui.modalOpen && !this.ui.introVisible) {
        this._handleCycleTime();
      }
      if (this.input.weatherPressed && !this.ui.modalOpen && !this.ui.introVisible) {
        this._handleCycleWeather();
      }
      if (this.input.followPressed && !this.ui.modalOpen && !this.ui.introVisible) {
        this._handleToggleFollow();
      }
      if (this.input.ballPressed && !this.ui.modalOpen && !this.ui.introVisible) {
        this._handleTossBall();
      }
      if (this.input.zoomPressed && !this.ui.modalOpen && !this.ui.introVisible) {
        this._handleToggleZoom();
      }
      if (this.input.snapPressed && !this.ui.modalOpen && !this.ui.introVisible) {
        this._handleSnapPhoto();
      }

      const lockedByUI = this.ui.introVisible || this.ui.modalOpen;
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
          this.input.endFrame();
          return;
        } else if (this.couple.isBothSitting()) {
          this.audio.playOpen();
          this.couple.triggerBenchChat();
          this.input.endFrame();
          return;
        } else if (this.couple.isActiveSitting()) {
          this.couple.standUpFromBench(activeBefore, true);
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
          this.input.endFrame();
          return;
        } else if (nearSwing) {
          this.couple.mountSwing(activeBefore, this.swing);
          this.input.endFrame();
          return;
        } else if (nearBench) {
          this.couple.sitCharacterOnBench(activeBefore, this.bench);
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
      this.takoyaki.update(dt, this.groundY);
      this.skyMagic?.update(dt, this.viewW, this.groundY, this.world.timeOfDay);
      this.activities?.update(dt, this.groundY, this.couple, this.dogs, {
        onTulipUpdate: (prog) => this.ui.updateTulipCounter(prog.found, prog.total),
        onAllTulipsFound: (wx, gy) => {
          this.skyMagic?.triggerGrandFinale(wx, gy);
          this.audio.playSurprise?.();
          this.ui.showBanner("🌷 You found all 7 hidden tulips!! Enjoy our lantern & fireworks show! ♥🎆", 5000);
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
        !photoMode &&
        !this.ui.introVisible &&
        !this.ui.modalOpen &&
        !this.couple.isInteracting() &&
        !this.couple.isCarrying() &&
        !this.couple.isActiveEating() &&
        !this.couple.isActiveTakingMedicine() &&
        active.state !== PW.STATES.SITTING &&
        active.state !== PW.STATES.SWINGING;

      const nearSection =
        !photoMode &&
        !this.ui.introVisible && !this.ui.modalOpen && !this.couple.isInteracting() &&
        active.state !== PW.STATES.SWINGING
          ? this.sections.getNearestSection(active.x)
          : null;
      this.sections.draw(ctx, this.cameraX, this.viewW, this.groundY, this.time, nearSection);

      this.activities?.drawMilestoneSign(ctx, this.cameraX, this.viewW, this.groundY, this.time);
      this.bench.drawBack(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.bench.isNear(active.x));
      this.takoyaki.draw(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.takoyaki.isNear(active.x), photoMode);
      this.activities?.drawTreatStand(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.activities.isNearTreatStand(active.x));
      this.activities?.drawArcadeCabinet(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.activities.isNearArcade(active.x));
      this.activities?.drawMemoryArcadeCabinet(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.activities.isNearMemoryArcade(active.x));
      this.skyMagic?.drawLanternPier(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.skyMagic.isNearLanternPier(active.x));
      this.swing?.drawBack(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.swing.isNear(active.x));

      // 5. Pixel characters, companion kitty, roaming dogs & collectibles/ball
      this.couple.draw(ctx, this.sprites, this.cameraX, this.time);
      this.swing?.drawFront(ctx, this.cameraX, this.viewW, this.groundY, this.time, canInteractProps && this.swing.isNear(active.x));
      this.cat.draw(ctx, this.sprites, this.cameraX);
      for (let i = 0; i < this.dogs.length; i++) {
        this.dogs[i].draw(ctx, this.sprites, this.cameraX);
      }
      this.activities?.drawCollectiblesAndBall(ctx, this.cameraX, this.viewW, this.groundY, this.time);

      // 6. Foreground weather (cozy rain + ripples or sakura wind), hearts, sparkles & messages
      this.skyMagic?.drawForegroundWeather(ctx);
      this.particles.drawEffects(ctx, this.cameraX, this.viewW, { skipText: photoMode });
    }

    _loop(ts) {
      if (!this.lastFrameTs) this.lastFrameTs = ts;
      const rawDt = (ts - this.lastFrameTs) / 1000;
      this.lastFrameTs = ts;
      const dt = Math.min(CONFIG.MAX_DT, Math.max(0, rawDt));

      if (!this.paused) {
        this.time += dt;
        this._update(dt);
      } else {
        // Allow Escape to resume cleanly even while paused
        if (this.input.escapePressed) {
          this._setPaused(false);
        }
        this.input.endFrame();
      }
      this._render();

      requestAnimationFrame((nextTs) => this._loop(nextTs));
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    // Expose game instance on window for easy debugging & inspection
    window.pixelWorldGame = new PixelWorldGame();
  });
})(window.PixelWorld);
