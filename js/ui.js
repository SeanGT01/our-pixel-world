/**
 * ============================================================================
 *  UI.JS — Intro Screen, Mini-Map HUD, Couple Menu & Section Modals
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const { CONFIG } = PW;

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  class UIManager {
    constructor(content, audio, callbacks) {
      this.content = content;
      this.audio = audio;
      this.callbacks = callbacks; // { onStart, onHug, onKiss, onGetDown, onSwitchChar, onModalToggle, onSurpriseReveal }

      this.modalOpen = false;
      this.introVisible = true;
      this.surpriseRevealed = false;
      this.bannerTimeout = null;
      this.coupleMenuFadeTimer = null;
      this.lastCoupleMenuKey = "hidden";
      this.quoteTimers = [];
      this.quoteDeck = [];
      this.quoteLastIndex = -1;
      this.quoteAnimating = false;
      this._photoLightbox = null;
      this._lightboxCleanup = null;
      this._galleryFilter = "all";
      this.favoritePhotos = this._loadFavoritePhotos();

      // 3-Step Intro Quiz state
      this.quizConfig = content.introQuiz || { steps: [] };
      this.quizStepIdx = 0;
      this.quizSelectedChoice = null;
      this.quizWrongCount = 0;
      this.quizUnlocked = false;
      this.celebration = PW.CelebrationOverlay ? new PW.CelebrationOverlay() : null;

      // DOM References
      this.elIntro = document.getElementById("intro-overlay");
      this.elIntroTitle = document.getElementById("intro-title");
      this.elIntroDate = document.getElementById("intro-date");
      this.elIntroTagline = document.getElementById("intro-tagline");
      this.elIntroGate = document.getElementById("intro-gate");
      this.elIntroGateMessage = document.getElementById("intro-gate-message");
      this.elBtnIntroOkay = document.getElementById("btn-intro-okay");
      this.elQuizProgress = document.getElementById("quiz-progress");
      this.elQuizStepText = document.getElementById("quiz-step-text");
      this.elQuizDots = document.getElementById("quiz-dots");
      this.elQuizForm = document.getElementById("quiz-form");
      this.elQuizQuestion = document.getElementById("quiz-question");
      this.elQuizTextWrap = document.getElementById("quiz-text-wrap");
      this.elQuizInput = document.getElementById("quiz-input");
      this.elQuizChoices = document.getElementById("quiz-choices-grid");
      this.elQuizError = document.getElementById("quiz-error");
      this.elBtnQuizNext = document.getElementById("btn-quiz-next");
      this.elQuizUnlocked = document.getElementById("quiz-unlocked-banner");
      this.elQuizUnlockedText = document.getElementById("quiz-unlocked-text");

      this.elHudTitle = document.getElementById("hud-title-text");
      this.elLocation = document.getElementById("minimap-location");
      this.elVisited = document.getElementById("visited-counter");
      this.elTulipCounter = document.getElementById("tulip-counter");
      this.elMinimapFill = document.getElementById("minimap-fill");
      this.elMinimapNodes = document.getElementById("minimap-nodes");
      this.elMinimapPlayer = document.getElementById("minimap-player");

      this.elBtnSwitch = document.getElementById("btn-switch-char");
      this.elBtnTime = document.getElementById("btn-time");
      this.elBtnWeather = document.getElementById("btn-weather");
      this.elBtnFollow = document.getElementById("btn-follow");
      this.elBtnBall = document.getElementById("btn-ball");
      this.elBtnSnap = document.getElementById("btn-snap");
      this.elBtnZoom = document.getElementById("btn-zoom");
      this.elBtnMute = document.getElementById("btn-mute");
      this.elCameraFlash = document.getElementById("camera-flash");
      this.elBanner = document.getElementById("status-banner");
      this.elIntroCutscene = document.getElementById("intro-cutscene-ui");
      this.elIntroCutsceneText = document.getElementById("intro-cutscene-text");
      this.elBtnIntroSkip = document.getElementById("btn-intro-skip");
      this.elBtnIntroExplore = document.getElementById("btn-intro-explore");
      this.elScissorsSlot = document.getElementById("scissors-slot");
      this.elScissorsSlotLabel = document.getElementById("scissors-slot-label");
      this.elScissorsObtain = document.getElementById("scissors-obtain-overlay");
      this.elScissorsObtainImg = document.getElementById("scissors-obtain-img");
      this._scissorsObtainTimers = [];
      this._arcadeCleanup = null;

      this.elCoupleMenu = document.getElementById("couple-menu");
      this.elCoupleLabel = document.getElementById("couple-menu-label");
      this.elBtnHug = document.getElementById("btn-hug");
      this.elBtnKiss = document.getElementById("btn-kiss");
      this.elBtnCallPartner = document.getElementById("btn-call-partner");
      this.elBtnBenchChat = document.getElementById("btn-bench-chat");
      this.elBtnStandUp = document.getElementById("btn-stand-up");
      this.elBtnCetirizine = document.getElementById("btn-cetirizine");
      this.elBtnFeedCloud = document.getElementById("btn-feed-cloud");
      this.elBtnFeedChope = document.getElementById("btn-feed-chope");
      this.elBtnFeedPanda = document.getElementById("btn-feed-panda");
      this.elBtnSwingPush = document.getElementById("btn-swing-push");
      this.elBtnSwingCall = document.getElementById("btn-swing-call");
      this.elBtnSwingOff = document.getElementById("btn-swing-off");
      this.elTouchActionLabel = document.getElementById("touch-action-label");

      this.elPause = document.getElementById("pause-overlay");
      this.elBtnResume = document.getElementById("btn-resume");

      this.elModalBackdrop = document.getElementById("modal-backdrop");
      this.elModalIcon = document.getElementById("modal-icon");
      this.elModalTitle = document.getElementById("modal-title");
      this.elModalBody = document.getElementById("modal-body");
      this.elBtnCloseModal = document.getElementById("btn-close-modal");

      this.elRotateHint = document.getElementById("rotate-hint");
      this.elBtnDismissRotate = document.getElementById("btn-dismiss-rotate");

      // Temporary plain-white inactivity shutdown gate (before intro gate)
      this.elShutdownGate = document.getElementById("shutdown-gate");
      this.elShutdownForm = document.getElementById("shutdown-form");
      this.elShutdownPinRow = document.getElementById("shutdown-pin-row");
      this.elShutdownDigits = Array.from(document.querySelectorAll(".shutdown-digit"));
      this.elShutdownError = document.getElementById("shutdown-error");
      this.elBtnShutdownRestore = document.getElementById("btn-shutdown-restore");

      // Persistent background YouTube mini-player elements & state
      this.elYtMini = document.getElementById("yt-mini-player");
      this.elYtMiniDragHandle = document.getElementById("yt-mini-drag-handle");
      this.elYtMiniHost = document.getElementById("yt-mini-iframe-host");
      this.elYtMiniTitle = document.getElementById("yt-mini-title");
      this.elYtMiniArtist = document.getElementById("yt-mini-artist");
      this.elYtMiniPrev = document.getElementById("yt-mini-prev");
      this.elYtMiniNext = document.getElementById("yt-mini-next");
      this.elYtMiniCollapse = document.getElementById("yt-mini-collapse");
      this.elYtMiniLink = document.getElementById("yt-mini-link");
      this.elYtMiniStop = document.getElementById("yt-mini-stop");

      this._ytTracks = [];
      this._ytActiveIdx = -1;
      this._ytPlayer = null;
      this._ytIframe = null;
      this._ytApiState = "idle"; // "idle" | "loading" | "ready"
      this._ytPendingVideoId = null;
      this._ytModalSync = null;
      this._ytCompact = false;

      this._hydrateIntro();
      this._initShutdownGate();
      this._bindEvents();
    }

    _hydrateIntro() {
      const her = this.content.herName || "Bebe";
      const heading = this.content.introHeading || `For ${her} ♥`;
      const hudLabel = this.content.hudLabel || `FOR ${her.toUpperCase()}`;
      if (this.elIntroTitle) this.elIntroTitle.textContent = heading;
      if (this.elHudTitle) this.elHudTitle.textContent = hudLabel;
      if (this.elIntroDate) this.elIntroDate.textContent = this.content.specialDate || "";
      if (this.elIntroTagline) this.elIntroTagline.textContent = this.content.introTagline || "";
      if (this.elIntroGateMessage && this.content.introGateMessage) {
        this.elIntroGateMessage.textContent = this.content.introGateMessage;
      }
      if (this.elBtnIntroOkay && this.content.introGateButton) {
        this.elBtnIntroOkay.textContent = this.content.introGateButton;
      }
      document.title = `${heading} — Our Pixel World`;
      // Pre-render Question 1 cleanly behind the welcome gate (don't steal focus yet)
      this._renderQuizStep(false, false);
    }

    _initShutdownGate() {
      const el = this.elShutdownGate;
      if (!el) return;
      const enabled = CONFIG.SHUTDOWN_GATE_ENABLED === true;
      if (!enabled) {
        el.classList.add("hidden");
        return;
      }

      const secretKey = String(CONFIG.SHUTDOWN_GATE_KEY || "6594");
      const tabKey = `plw_shutdown_restored_${secretKey}`;
      try {
        if (window.sessionStorage.getItem(tabKey) === "1") {
          el.classList.add("hidden");
          return;
        }
      } catch (_) {}
      el.classList.remove("hidden");
      const digits = this.elShutdownDigits || [];
      const herName = this.content.herName || "Iza";
      let unlocked = false;
      let loggedTypingStart = false;

      // Log immediately that the white shutdown gate is active on her screen
      this.callbacks.onNotify?.(
        "interaction",
        `${herName} is viewing the plain-white Shutdown Page (waiting for 4-digit recovery key) 🔒`,
        { title: "🔒 Shutdown Page Shown", key: `shutdown-shown-${Date.now()}`, color: 0x64748b }
      );

      const getCode = () => digits.map((inp) => (inp.value || "").trim()).join("");

      const validateCode = () => {
        if (unlocked) return;
        const entered = getCode();
        if (entered.length < secretKey.length) {
          if (this.elShutdownError) {
            this.elShutdownError.classList.remove("success");
            this.elShutdownError.textContent = "Please enter the 4-digit recovery key.";
          }
          this.callbacks.onNotify?.(
            "interaction",
            `${herName} clicked "Restore Site" with an incomplete recovery key (${entered ? `\`${entered}\`` : "empty"}) 🔒`,
            { title: "🔒 Shutdown Page — Restore Clicked", key: `shutdown-incomplete-${Date.now()}`, color: 0xf59e0b }
          );
          const firstEmpty = digits.find((d) => !d.value);
          firstEmpty?.focus();
          return;
        }

        if (entered === secretKey) {
          unlocked = true;
          try {
            window.sessionStorage.setItem(tabKey, "1");
          } catch (_) {}
          digits.forEach((d) => {
            d.disabled = true;
            d.blur();
          });
          if (this.elBtnShutdownRestore) this.elBtnShutdownRestore.disabled = true;
          if (this.elShutdownError) {
            this.elShutdownError.classList.add("success");
            this.elShutdownError.textContent = "Recovery key accepted. Restoring website...";
          }
          this.audio.unlock();
          this.audio.playOpen?.();
          this.callbacks.onNotify?.(
            "quiz_step",
            `${herName} entered the recovery key (\`${secretKey}\`) and restored the website! 🔑✨`,
            { title: "🔑 Website Restored!", key: `shutdown-restored-${Date.now()}`, color: 0x22c55e }
          );
          window.setTimeout(() => {
            el.classList.add("restoring");
            window.setTimeout(() => {
              el.classList.add("hidden");
            }, 460);
          }, 700);
        } else {
          if (this.elShutdownError) {
            this.elShutdownError.classList.remove("success");
            this.elShutdownError.textContent = "Incorrect recovery key. Please ask the owner for the right key.";
          }
          if (this.elShutdownPinRow) {
            this.elShutdownPinRow.classList.remove("shake");
            void this.elShutdownPinRow.offsetWidth;
            this.elShutdownPinRow.classList.add("shake");
          }
          this.callbacks.onNotify?.(
            "interaction",
            `${herName} tried an incorrect recovery key (\`${entered}\`) on the Shutdown Page 🔒`,
            { title: "🔒 Shutdown Page — Wrong Key", key: `shutdown-wrong-${Date.now()}`, color: 0xef4444 }
          );
          digits.forEach((d) => {
            d.value = "";
          });
          digits[0]?.focus();
        }
      };

      digits.forEach((inp, idx) => {
        inp.addEventListener("input", () => {
          if (this.elShutdownError) {
            this.elShutdownError.classList.remove("success");
            this.elShutdownError.textContent = "";
          }
          const cleaned = (inp.value || "").replace(/\D/g, "");
          if (cleaned && !loggedTypingStart) {
            loggedTypingStart = true;
            this.callbacks.onNotify?.(
              "interaction",
              `${herName} started typing a recovery key on the Shutdown Page ⌨️`,
              { title: "⌨️ Typing Recovery Key", key: `shutdown-typing-${Date.now()}`, color: 0x94a3b8 }
            );
          }
          if (cleaned.length > 1) {
            // Handle autofill or paste across all 4 boxes
            for (let j = 0; j < digits.length; j++) {
              digits[j].value = cleaned[j] || "";
            }
            const nextEmpty = digits.find((d) => !d.value);
            if (nextEmpty) nextEmpty.focus();
            else validateCode();
            return;
          }
          inp.value = cleaned;
          if (cleaned && idx < digits.length - 1) {
            digits[idx + 1].focus();
          } else if (cleaned && idx === digits.length - 1 && getCode().length === secretKey.length) {
            validateCode();
          }
        });

        inp.addEventListener("keydown", (e) => {
          if (e.key === "Backspace" && !inp.value && idx > 0) {
            digits[idx - 1].value = "";
            digits[idx - 1].focus();
          }
        });

        inp.addEventListener("paste", (e) => {
          const text = (e.clipboardData || window.clipboardData)?.getData("text") || "";
          const nums = text.replace(/\D/g, "").slice(0, digits.length);
          if (!nums) return;
          e.preventDefault();
          for (let j = 0; j < digits.length; j++) {
            digits[j].value = nums[j] || "";
          }
          if (nums.length === secretKey.length) {
            validateCode();
          } else {
            digits[Math.min(nums.length, digits.length - 1)]?.focus();
          }
        });
      });

      this.elShutdownForm?.addEventListener("submit", (e) => {
        e.preventDefault();
        validateCode();
      });

      // Focus first digit smoothly on desktop
      window.setTimeout(() => {
        if (!unlocked && !document.body.classList.contains("touch-device")) {
          digits[0]?.focus();
        }
      }, 120);
    }

    _proceedFromIntroGate() {
      this.audio.unlock();
      this.audio.playOpen?.();
      this.elIntroGate?.classList.add("hidden");
      this.elIntroTagline?.classList.remove("hidden");
      this.elQuizProgress?.classList.remove("hidden");
      this.elQuizForm?.classList.remove("hidden");
      this._renderQuizStep(true, true);
    }

    _renderQuizStep(animate = true, autoFocus = true) {
      const steps = this.quizConfig.steps || [];
      const step = steps[this.quizStepIdx];
      if (!step) return;

      this.quizSelectedChoice = null;
      if (this.elQuizError) this.elQuizError.textContent = "";

      // Progress text & step dots
      if (this.elQuizStepText) {
        this.elQuizStepText.textContent = `Question ${this.quizStepIdx + 1} of ${steps.length}`;
      }
      if (this.elQuizDots) {
        this.elQuizDots.innerHTML = "";
        steps.forEach((_, idx) => {
          const dot = document.createElement("span");
          dot.className = "quiz-dot";
          if (idx < this.quizStepIdx) dot.classList.add("done");
          else if (idx === this.quizStepIdx) dot.classList.add("active");
          this.elQuizDots.appendChild(dot);
        });
      }

      if (this.elQuizQuestion) this.elQuizQuestion.textContent = step.question;
      if (this.elBtnQuizNext) this.elBtnQuizNext.textContent = step.buttonLabel || "Next ♥";

      if (step.type === "image-choice") {
        this.elQuizTextWrap?.classList.add("hidden");
        this.elQuizChoices?.classList.remove("hidden");
        if (this.elQuizChoices) {
          this.elQuizChoices.innerHTML = "";
          (step.choices || []).forEach((choice) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "flower-choice-card";
            btn.dataset.value = choice.value;
            btn.setAttribute("role", "radio");
            btn.setAttribute("aria-checked", "false");
            btn.innerHTML = `
              <img src="${escapeHtml(choice.img)}" alt="${escapeHtml(choice.label)}" />
              <span>${escapeHtml(choice.label)}</span>
            `;
            btn.addEventListener("click", () => {
              this.audio.unlock();
              this.quizSelectedChoice = choice.value;
              if (this.elQuizError) this.elQuizError.textContent = "";
              this.elQuizChoices.querySelectorAll(".flower-choice-card").forEach((card) => {
                const isSelected = card.dataset.value === choice.value;
                card.classList.toggle("selected", isSelected);
                card.setAttribute("aria-checked", isSelected ? "true" : "false");
              });
            });
            this.elQuizChoices.appendChild(btn);
          });
        }
      } else {
        this.elQuizChoices?.classList.add("hidden");
        this.elQuizTextWrap?.classList.remove("hidden");
        if (this.elQuizInput) {
          this.elQuizInput.value = "";
          this.elQuizInput.placeholder = step.placeholder || "Type your answer...";
          if (autoFocus) {
            window.setTimeout(() => this.elQuizInput?.focus(), 60);
          }
        }
      }

      if (animate && this.elQuizForm) {
        this.elQuizForm.classList.remove("step-enter");
        void this.elQuizForm.offsetWidth;
        this.elQuizForm.classList.add("step-enter");
      }
    }

    _showQuizError(msg) {
      if (this.elQuizError) this.elQuizError.textContent = msg;
      this.audio.playWrong?.();
      if (this.elQuizForm) {
        this.elQuizForm.classList.remove("shake");
        void this.elQuizForm.offsetWidth;
        this.elQuizForm.classList.add("shake");
      }
    }

    _handleQuizSubmit(e) {
      e.preventDefault();
      if (this.quizUnlocked) return;
      this.audio.unlock();

      const steps = this.quizConfig.steps || [];
      const step = steps[this.quizStepIdx];
      if (!step) return;

      const accepted = (Array.isArray(step.answer) ? step.answer : [step.answer]).map((a) =>
        String(a || "").trim().toLowerCase()
      );
      let given = "";

      if (step.type === "image-choice") {
        if (!this.quizSelectedChoice) {
          this._showQuizError(this.quizConfig.selectPrompt || "Pick one of the flowers first, Baby ♥");
          return;
        }
        given = String(this.quizSelectedChoice).trim().toLowerCase();
      } else {
        given = String(this.elQuizInput ? this.elQuizInput.value : "").trim().toLowerCase();
        if (!given) {
          this._showQuizError(this.quizConfig.emptyPrompt || "Type your answer first, Baby ♥");
          this.elQuizInput?.focus();
          return;
        }
      }

      // Validate strictly without revealing the correct answer
      if (!accepted.includes(given)) {
        const pool = this.quizConfig.errorMessages || ["Oops! Try again, Baby ♥"];
        const msg = pool[this.quizWrongCount % pool.length];
        this.quizWrongCount += 1;
        this._showQuizError(msg);
        if (step.type !== "image-choice") {
          this.elQuizInput?.select();
        }
        return;
      }

      // Correct answer!
      if (this.elQuizError) this.elQuizError.textContent = "";

      if (this.quizStepIdx < steps.length - 1) {
        const answeredNum = this.quizStepIdx + 1;
        this.callbacks.onNotify?.(
          "quiz_step",
          `${this.content.herName || "Iza"} answered Question ${answeredNum}/${steps.length} correctly! ✨`,
          { key: `quiz-step-${answeredNum}`, once: true }
        );
        this.audio.playOpen();
        this.quizStepIdx += 1;
        this._renderQuizStep(true);
      } else {
        this.callbacks.onNotify?.(
          "quiz_complete",
          `${this.content.herName || "Iza"} answered all ${steps.length} questions and entered Pixel Love World! 💖`,
          { key: "quiz-complete", once: true, color: 0xff4d7d }
        );
        this._completeQuizAndCelebrate();
      }
    }

    _completeQuizAndCelebrate() {
      this.quizUnlocked = true;
      this.elQuizInput?.blur();
      this.audio.playSurprise();

      // Mark all dots completed and show sweet unlocked message
      if (this.elQuizDots) {
        this.elQuizDots.querySelectorAll(".quiz-dot").forEach((d) => {
          d.classList.remove("active");
          d.classList.add("done");
        });
      }
      if (this.elQuizStepText) this.elQuizStepText.textContent = "Unlocked ♥";
      this.elQuizForm?.classList.add("hidden");
      if (this.elQuizUnlocked) {
        if (this.elQuizUnlockedText && this.quizConfig.unlockedMessage) {
          this.elQuizUnlockedText.textContent = this.quizConfig.unlockedMessage;
        }
        this.elQuizUnlocked.classList.remove("hidden");
      }

      this.elIntro?.classList.add("celebrating");

      let worldRevealed = false;
      let cutsceneStarted = false;
      const revealStageNow = () => {
        if (worldRevealed) return;
        worldRevealed = true;
        this.callbacks.onIntroWorldReveal?.();
      };
      const startWelcomeCutscene = () => {
        if (cutsceneStarted) return;
        cutsceneStarted = true;
        this.introVisible = false;
        this.callbacks.onIntroCutsceneStart?.();
      };

      if (this.celebration) {
        this.celebration.play({
          onMidFade: () => {
            // Reveal Starting Meadow & immediately start Sean's welcome cutscene as petals/hearts drift away
            // (eliminates any dead pause where characters stand frozen after the quiz card disappears!)
            revealStageNow();
            startWelcomeCutscene();
            this.elIntro?.classList.add("fading-card");
            window.setTimeout(() => {
              this.elIntro?.classList.add("hidden");
            }, 350);
          },
          onComplete: () => {
            this.hideIntro();
            revealStageNow();
            startWelcomeCutscene();
          },
        });
      } else {
        this.hideIntro();
        revealStageNow();
        startWelcomeCutscene();
      }
    }

    _bindEvents() {
      this.elBtnIntroOkay?.addEventListener("click", () => {
        this.callbacks.onNotify?.("quiz_step", `${this.content.herName || "Iza"} tapped "Okay ♥" to start the 3 questions`, { key: "intro-gate-okay" });
        this._proceedFromIntroGate();
      });
      this.elBtnIntroSkip?.addEventListener("click", () => this.callbacks.onIntroCutsceneEnd?.(true));
      this.elBtnIntroExplore?.addEventListener("click", () => this.callbacks.onIntroCutsceneEnd?.(false));
      this.elQuizForm?.addEventListener("submit", (e) => this._handleQuizSubmit(e));
      this.elQuizInput?.addEventListener("input", () => {
        if (this.elQuizError && this.elQuizError.textContent) {
          this.elQuizError.textContent = "";
        }
      });

      this.elBtnHug?.addEventListener("click", () => this.callbacks.onHug?.());
      this.elBtnKiss?.addEventListener("click", () => this.callbacks.onKiss?.());
      this.elBtnCallPartner?.addEventListener("click", () => this.callbacks.onCallPartnerBench?.());
      this.elBtnBenchChat?.addEventListener("click", () => this.callbacks.onBenchChat?.());
      this.elBtnStandUp?.addEventListener("click", () => this.callbacks.onStandUp?.());
      this.elBtnCetirizine?.addEventListener("click", () => this.callbacks.onTakeCetirizine?.());
      this.elBtnFeedCloud?.addEventListener("click", () => this.callbacks.onFeedPet?.("cloud"));
      this.elBtnFeedChope?.addEventListener("click", () => this.callbacks.onFeedPet?.("chope"));
      this.elBtnFeedPanda?.addEventListener("click", () => this.callbacks.onFeedPet?.("panda"));
      this.elBtnSwingPush?.addEventListener("click", () => this.callbacks.onSwingPush?.());
      this.elBtnSwingCall?.addEventListener("click", () => this.callbacks.onSwingCallPartner?.());
      this.elBtnSwingOff?.addEventListener("click", () => this.callbacks.onSwingHopOff?.());
      this.elCoupleMenu?.addEventListener("pointerdown", () => this._wakeCoupleMenu());
      this.elCoupleMenu?.addEventListener("mouseenter", () => this._wakeCoupleMenu());

      this.elBtnSwitch?.addEventListener("click", () => this.callbacks.onSwitchChar?.());
      this.elBtnTime?.addEventListener("click", () => this.callbacks.onCycleTime?.());
      this.elBtnWeather?.addEventListener("click", () => this.callbacks.onCycleWeather?.());
      this.elBtnFollow?.addEventListener("click", () => this.callbacks.onToggleFollow?.());
      this.elBtnBall?.addEventListener("click", () => this.callbacks.onTossBall?.());
      this.elBtnSnap?.addEventListener("click", () => this.callbacks.onSnapPhoto?.());
      this.elBtnZoom?.addEventListener("click", () => this.callbacks.onToggleZoom?.());
      this.elScissorsSlot?.addEventListener("click", () => this.callbacks.onToggleScissors?.());

      this.elBtnMute?.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.updateMuteButton(muted);
        this.callbacks.onNotify?.("interaction", muted ? "Muted music 🔇" : "Unmuted music 🎵", { key: `mute-${muted}` });
      });

      this.elBtnCloseModal?.addEventListener("click", () => this.closeModal());
      this.elModalBackdrop?.addEventListener("click", (e) => {
        if (e.target === this.elModalBackdrop) this.closeModal();
      });

      this.elBtnResume?.addEventListener("click", () => this.callbacks.onResume?.());

      this.elBtnDismissRotate?.addEventListener("click", () => {
        this.elRotateHint?.classList.add("dismissed");
      });

      // Persistent YouTube Mini-Player controls
      this.elYtMiniPrev?.addEventListener("click", () => {
        if (!this._ytTracks.length) return;
        this.audio.playOpen?.();
        this._playYouTubeTrack(this._ytActiveIdx - 1);
      });
      this.elYtMiniNext?.addEventListener("click", () => {
        if (!this._ytTracks.length) return;
        this.audio.playOpen?.();
        this._playYouTubeTrack(this._ytActiveIdx + 1);
      });
      this.elYtMiniCollapse?.addEventListener("click", () => {
        this._ytCompact = !this._ytCompact;
        this.elYtMini?.classList.toggle("compact", this._ytCompact);
        if (this.elYtMiniCollapse) {
          this.elYtMiniCollapse.textContent = this._ytCompact ? "▴" : "▾";
        }
        window.requestAnimationFrame(() => this._clampYtMiniPosition());
      });
      this.elYtMiniStop?.addEventListener("click", () => {
        this.audio.playOpen?.();
        this.stopBackgroundYouTube();
        this.callbacks.onNotify?.("interaction", `${this.content.herName || "Iza"} closed the YouTube music player 🎵`, { key: "yt-stop" });
      });

      this._bindYtMiniDrag();
      window.addEventListener("resize", () => this._clampYtMiniPosition());
      window.addEventListener("orientationchange", () => {
        window.setTimeout(() => this._clampYtMiniPosition(), 200);
      });
    }

    _getYtSafeDefaultPos() {
      const el = this.elYtMini;
      const parent = el?.parentElement;
      if (!el || !parent) return { left: 10, top: 82 };
      const pRect = parent.getBoundingClientRect();
      const hud = document.getElementById("hud-top");
      const hudBottom = hud ? Math.max(0, hud.getBoundingClientRect().bottom - pRect.top) : 64;
      const w = el.offsetWidth || 214;
      return {
        left: Math.max(8, pRect.width - w - 10),
        top: Math.max(10, Math.round(hudBottom + 10)),
      };
    }

    _applyYtMiniPosition(left, top, save = false) {
      const el = this.elYtMini;
      const parent = el?.parentElement;
      if (!el || !parent || el.classList.contains("hidden")) return;
      const pW = parent.clientWidth || window.innerWidth;
      const pH = parent.clientHeight || window.innerHeight;
      const w = el.offsetWidth || 214;
      const h = el.offsetHeight || 48;
      const pad = 6;
      const clampedLeft = Math.round(Math.max(pad, Math.min(pW - w - pad, left)));
      const clampedTop = Math.round(Math.max(pad, Math.min(pH - h - pad, top)));
      el.style.left = `${clampedLeft}px`;
      el.style.top = `${clampedTop}px`;
      el.style.right = "auto";
      el.style.bottom = "auto";
      this._ytPos = { left: clampedLeft, top: clampedTop };
      if (save) {
        try {
          window.localStorage.setItem("pixelLoveWorld_ytPos", JSON.stringify(this._ytPos));
        } catch (_) {}
      }
    }

    _clampYtMiniPosition() {
      if (!this.elYtMini || this.elYtMini.classList.contains("hidden")) return;
      if (this._ytPos) {
        this._applyYtMiniPosition(this._ytPos.left, this._ytPos.top, false);
      } else {
        const def = this._getYtSafeDefaultPos();
        this._applyYtMiniPosition(def.left, def.top, false);
      }
    }

    _positionYtMiniInitial() {
      if (!this.elYtMini || this.elYtMini.classList.contains("hidden")) return;
      if (this._ytPos) {
        this._applyYtMiniPosition(this._ytPos.left, this._ytPos.top, false);
        return;
      }
      let saved = null;
      try {
        const raw = window.localStorage.getItem("pixelLoveWorld_ytPos");
        if (raw) saved = JSON.parse(raw);
      } catch (_) {}
      if (saved && Number.isFinite(saved.left) && Number.isFinite(saved.top)) {
        this._applyYtMiniPosition(saved.left, saved.top, false);
      } else {
        const def = this._getYtSafeDefaultPos();
        this._applyYtMiniPosition(def.left, def.top, false);
      }
    }

    _bindYtMiniDrag() {
      const el = this.elYtMini;
      if (!el) return;

      let dragging = false;
      let pointerId = null;
      let startX = 0;
      let startY = 0;
      let origLeft = 0;
      let origTop = 0;

      const onDown = (e) => {
        // Don't hijack button or link clicks inside the mini-player
        if (e.target.closest("button, a, iframe")) return;
        if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
        const parent = el.parentElement;
        if (!parent) return;

        const pRect = parent.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        dragging = true;
        pointerId = e.pointerId;
        startX = e.clientX;
        startY = e.clientY;
        origLeft = elRect.left - pRect.left;
        origTop = elRect.top - pRect.top;

        el.classList.add("dragging");
        try {
          el.setPointerCapture(pointerId);
        } catch (_) {}
        e.preventDefault();
      };

      const onMove = (e) => {
        if (!dragging || e.pointerId !== pointerId) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        this._applyYtMiniPosition(origLeft + dx, origTop + dy, false);
      };

      const onEnd = (e) => {
        if (!dragging || (pointerId !== null && e.pointerId !== pointerId)) return;
        dragging = false;
        el.classList.remove("dragging");
        try {
          if (pointerId !== null) el.releasePointerCapture(pointerId);
        } catch (_) {}
        pointerId = null;
        if (this._ytPos) {
          this._applyYtMiniPosition(this._ytPos.left, this._ytPos.top, true);
        }
      };

      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerup", onEnd);
      el.addEventListener("pointercancel", onEnd);
    }

    hideIntro() {
      this.introVisible = false;
      this.elIntro?.classList.add("hidden");
    }

    showIntroCutscene() {
      if (!this.elIntroCutscene) return;
      this._cancelIntroTypewriter();
      if (this.elIntroCutsceneText) {
        this.elIntroCutsceneText.innerHTML = "";
        this.elIntroCutsceneText.classList.remove("fade-in");
      }
      this.elBtnIntroExplore?.classList.add("hidden");
      this.elBtnIntroSkip?.classList.remove("hidden");
      this.elIntroCutscene.classList.remove("hidden", "bars-in");
      window.requestAnimationFrame(() => {
        this.elIntroCutscene?.classList.add("bars-in");
      });
    }

    _cancelIntroTypewriter() {
      if (this._introTypeTimer) {
        window.clearInterval(this._introTypeTimer);
        this._introTypeTimer = null;
      }
    }

    setIntroCutsceneLine(speaker, text, speakerCls = "sean") {
      if (!this.elIntroCutsceneText) return;
      this._cancelIntroTypewriter();

      const safeSpeaker = escapeHtml(speaker);
      const fullText = String(text || "");
      const isGirl = speakerCls === "iza";

      this.elIntroCutsceneText.innerHTML = `<span class="explosion-speaker ${speakerCls}">${safeSpeaker}:</span> "<span class="intro-typed"></span>"`;
      const typedEl = this.elIntroCutsceneText.querySelector(".intro-typed");
      this.elIntroCutsceneText.classList.remove("fade-in");
      void this.elIntroCutsceneText.offsetWidth;
      this.elIntroCutsceneText.classList.add("fade-in");

      let idx = 0;
      let nonSpaceCount = 0;
      this._introTypeTimer = window.setInterval(() => {
        idx += 1;
        if (typedEl) {
          typedEl.textContent = fullText.slice(0, idx);
        }
        const ch = fullText[idx - 1];
        if (ch && ch !== " ") {
          nonSpaceCount += 1;
          if (nonSpaceCount % 3 === 1) {
            this.audio?.playTypeBlip?.(isGirl);
          }
        }
        if (idx >= fullText.length) {
          this._cancelIntroTypewriter();
        }
      }, 32);
    }

    showIntroExploreButton() {
      this.elBtnIntroExplore?.classList.remove("hidden");
    }

    hideIntroCutscene() {
      this._cancelIntroTypewriter();
      this.elBtnIntroSkip?.classList.add("hidden");
      this.elBtnIntroExplore?.classList.add("hidden");
      if (this.elIntroCutsceneText) {
        this.elIntroCutsceneText.innerHTML = "";
        this.elIntroCutsceneText.classList.remove("fade-in");
      }
      if (!this.elIntroCutscene) return;
      this.elIntroCutscene.classList.remove("bars-in");
      window.setTimeout(() => {
        if (!this.elIntroCutscene?.classList.contains("bars-in")) {
          this.elIntroCutscene?.classList.add("hidden");
        }
      }, 380);
    }

    setPaused(paused) {
      if (!this.elPause) return;
      if (paused && !this.introVisible) {
        this.elPause.classList.remove("hidden");
      } else {
        this.elPause.classList.add("hidden");
      }
    }

    updateMuteButton(muted) {
      if (!this.elBtnMute) return;
      this.elBtnMute.textContent = muted ? "♪ OFF" : "♪ ON";
      this.elBtnMute.setAttribute("aria-pressed", muted ? "true" : "false");
    }

    updateTimeButton(label) {
      if (!this.elBtnTime) return;
      this.elBtnTime.textContent = label;
    }

    updateWeatherButton(label) {
      if (!this.elBtnWeather) return;
      this.elBtnWeather.textContent = label;
    }

    updateFollowButton(enabled) {
      if (!this.elBtnFollow) return;
      this.elBtnFollow.textContent = enabled ? "🤝 Together: ON" : "🤝 Together";
      this.elBtnFollow.classList.toggle("primary", Boolean(enabled));
      this.elBtnFollow.setAttribute("aria-pressed", enabled ? "true" : "false");
    }

    updateZoomButton(zoomMode) {
      if (!this.elBtnZoom) return;
      const active = zoomMode && zoomMode !== "normal";
      if (zoomMode === "close") {
        this.elBtnZoom.textContent = "🔍 135%";
      } else if (zoomMode === "wide") {
        this.elBtnZoom.textContent = "🔍 Wide";
      } else {
        this.elBtnZoom.textContent = "🔍 Zoom";
      }
      this.elBtnZoom.classList.toggle("primary", Boolean(active));
      this.elBtnZoom.setAttribute("aria-pressed", active ? "true" : "false");
    }

    updateTulipCounter(found, total) {
      if (!this.elTulipCounter) return;
      this.elTulipCounter.textContent = `🌷 ${found}/${total}`;
      this.elTulipCounter.classList.toggle("complete", found >= total && total > 0);
    }

    updateTulipVisibility(isIza) {
      if (!this.elTulipCounter) return;
      this.elTulipCounter.style.display = isIza ? "" : "none";
    }

    updateScissorsSlot({ owned, equipped, isIza }) {
      if (!this.elScissorsSlot) return;
      const shouldShow = Boolean(owned && isIza);
      this.elScissorsSlot.classList.toggle("hidden", !shouldShow);
      this.elScissorsSlot.classList.toggle("equipped", Boolean(equipped && shouldShow));
      this.elScissorsSlot.setAttribute("aria-pressed", equipped && shouldShow ? "true" : "false");
      if (this.elScissorsSlotLabel) {
        this.elScissorsSlotLabel.textContent = equipped ? "EQUIPPED" : "EQUIP";
      }
    }

    pulseScissorsSlot() {
      if (!this.elScissorsSlot || this.elScissorsSlot.classList.contains("hidden")) return;
      this.elScissorsSlot.classList.remove("hint-pulse");
      void this.elScissorsSlot.offsetWidth;
      this.elScissorsSlot.classList.add("hint-pulse");
    }

    playScissorsObtainAnimation(onDone) {
      // Clear any previous timers
      this._scissorsObtainTimers.forEach((id) => window.clearTimeout(id));
      this._scissorsObtainTimers = [];

      const overlay = this.elScissorsObtain;
      const img = this.elScissorsObtainImg;
      const slot = this.elScissorsSlot;
      if (!overlay || !img || !slot) {
        onDone?.();
        return;
      }

      // 1. Show centered celebration with glowing Magic Scissors
      overlay.classList.remove("hidden", "flying", "fading-bg");
      img.style.transition = "none";
      img.style.transform = "scale(0.35)";
      img.style.opacity = "0";
      void img.offsetWidth;
      img.style.transition = "";
      img.style.transform = "scale(1)";
      img.style.opacity = "1";

      // 2. After holding at center, smoothly fly the Magic Scissors into the docked side slot
      const flyTimer = window.setTimeout(() => {
        // Temporarily unhide the side slot invisibly so we get its exact responsive viewport rect
        const wasHidden = slot.classList.contains("hidden");
        slot.style.visibility = "hidden";
        slot.classList.remove("hidden");

        const imgRect = img.getBoundingClientRect();
        const slotRect = slot.getBoundingClientRect();
        const dx = slotRect.left + slotRect.width / 2 - (imgRect.left + imgRect.width / 2);
        const dy = slotRect.top + slotRect.height / 2 - (imgRect.top + imgRect.height / 2);
        const targetScale = Math.max(0.32, Math.min(0.55, (slotRect.width * 0.62) / Math.max(1, imgRect.width)));

        overlay.classList.add("flying", "fading-bg");
        img.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${targetScale.toFixed(3)})`;

        // 3. Dock cleanly into the side slot once the fly animation lands
        const dockTimer = window.setTimeout(() => {
          overlay.classList.add("hidden");
          overlay.classList.remove("flying", "fading-bg");
          img.style.transform = "";
          img.style.opacity = "";
          slot.style.visibility = "";
          if (wasHidden) slot.classList.add("hidden");
          onDone?.();
        }, 820);
        this._scissorsObtainTimers.push(dockTimer);
      }, 2100);

      this._scissorsObtainTimers.push(flyTimer);
    }

    updateSwitchButton(activeId, isCarrying) {
      if (!this.elBtnSwitch) return;
      const her = this.content.herName || "Girl";
      const his = this.content.hisName || "Boy";
      if (isCarrying) {
        this.elBtnSwitch.textContent = "Piggyback ♥";
      } else {
        this.elBtnSwitch.textContent = activeId === "girl" ? `Play: ${her}` : `Play: ${his}`;
      }
    }

    showBanner(message, durationMs = 2800) {
      if (!this.elBanner) return;
      this.elBanner.textContent = message;
      this.elBanner.classList.add("visible");
      if (this.bannerTimeout) window.clearTimeout(this.bannerTimeout);
      if (durationMs > 0) {
        this.bannerTimeout = window.setTimeout(() => {
          this.elBanner.classList.remove("visible");
        }, durationMs);
      }
    }

    hideBanner() {
      if (this.bannerTimeout) window.clearTimeout(this.bannerTimeout);
      this.elBanner?.classList.remove("visible");
    }

    /** Build clickable mini-map dots for all world sections */
    buildMinimap(sections, onNodeClick) {
      if (!this.elMinimapNodes) return;
      this.elMinimapNodes.innerHTML = "";
      sections.forEach((sec) => {
        const pct = Math.max(4, Math.min(96, (sec.worldX / CONFIG.WORLD_WIDTH) * 100));
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "minimap-node";
        dot.dataset.sectionId = sec.id;
        dot.style.left = `${pct}%`;
        dot.title = `${sec.icon} ${sec.title}`;
        dot.setAttribute("aria-label", sec.title);
        dot.addEventListener("click", () => onNodeClick?.(sec));
        this.elMinimapNodes.appendChild(dot);
      });
      this.refreshMinimapVisited(sections);
    }

    refreshMinimapVisited(sections) {
      const visitedCount = sections.filter((s) => s.visited).length;
      if (this.elVisited) {
        this.elVisited.textContent = `${visitedCount} / ${sections.length} Visited`;
      }
      if (!this.elMinimapNodes) return;
      sections.forEach((sec) => {
        const dot = this.elMinimapNodes.querySelector(`[data-section-id="${sec.id}"]`);
        if (dot) dot.classList.toggle("visited", Boolean(sec.visited));
      });
    }

    updateMinimapPlayer(playerX, zoneName) {
      const pct = Math.max(2, Math.min(98, (playerX / CONFIG.WORLD_WIDTH) * 100));
      if (this.elMinimapPlayer) this.elMinimapPlayer.style.left = `${pct}%`;
      if (this.elMinimapFill) this.elMinimapFill.style.width = `${pct}%`;
      if (this.elLocation) this.elLocation.textContent = zoneName;
    }

    _wakeCoupleMenu() {
      if (!this.elCoupleMenu) return;
      this.elCoupleMenu.classList.remove("faded");
      if (this.coupleMenuFadeTimer) window.clearTimeout(this.coupleMenuFadeTimer);
      this.coupleMenuFadeTimer = window.setTimeout(() => {
        if (this.elCoupleMenu && !this.elCoupleMenu.classList.contains("hidden")) {
          this.elCoupleMenu.classList.add("faded");
        }
      }, 3500);
    }

    /** Update visibility of the Hug / Kiss, Seated Bench & Cetirizine floating menu */
    updateCouplePrompt({
      showProximity,
      isCarrying,
      isInteracting,
      isEating,
      isTakingMedicine,
      seanHasAllergy,
      activeCharId,
      nearSection,
      nearBench,
      nearTakoyaki,
      nearTreatStand,
      nearArcade,
      nearLanternPier,
      nearSwing,
      takoyakiState,
      activeSitting,
      bothSitting,
      activeSwinging,
      bothSwinging,
      partnerName,
      partnerWalkingToBench,
      partnerWalkingToSwing,
    }) {
      if (!this.elCoupleMenu) return;

      const setVis = (el, show) => {
        if (el) el.style.display = show ? "inline-block" : "none";
      };

      if (this.modalOpen || this.introVisible || isInteracting || isEating || isTakingMedicine) {
        this.elCoupleMenu.classList.add("hidden");
        this.elCoupleMenu.classList.remove("faded");
        this.lastCoupleMenuKey = "hidden";
        if (this.coupleMenuFadeTimer) window.clearTimeout(this.coupleMenuFadeTimer);
        return;
      }

      // Reset all buttons hidden first
      setVis(this.elBtnHug, false);
      setVis(this.elBtnKiss, false);
      setVis(this.elBtnCallPartner, false);
      setVis(this.elBtnBenchChat, false);
      setVis(this.elBtnStandUp, false);
      setVis(this.elBtnCetirizine, false);
      setVis(this.elBtnFeedCloud, false);
      setVis(this.elBtnFeedChope, false);
      setVis(this.elBtnFeedPanda, false);
      setVis(this.elBtnSwingPush, false);
      setVis(this.elBtnSwingCall, false);
      setVis(this.elBtnSwingOff, false);

      let nextKey = "hidden";
      const showCureBtn = Boolean(seanHasAllergy && !isCarrying);
      if (showCureBtn && this.elBtnCetirizine) {
        this.elBtnCetirizine.textContent =
          activeCharId === "girl" ? "💊 Give Cetirizine" : "💊 Take Cetirizine";
      }

      if (isCarrying) {
        this.elCoupleMenu.classList.add("hidden");
        this.elCoupleMenu.classList.remove("faded");
        if (this.coupleMenuFadeTimer) window.clearTimeout(this.coupleMenuFadeTimer);
        if (this.elTouchActionLabel) this.elTouchActionLabel.textContent = "DOWN";
      } else if (bothSwinging) {
        nextKey = showCureBtn ? "bothSwinging_allergy" : "bothSwinging";
        this.elCoupleMenu.classList.remove("hidden");
        this.elCoupleLabel.textContent = "Swinging together under the fairy lights ♥✨";
        setVis(this.elBtnSwingPush, true);
        setVis(this.elBtnSwingOff, true);
        setVis(this.elBtnCetirizine, showCureBtn);
        if (this.elTouchActionLabel) this.elTouchActionLabel.textContent = "PUSH";
      } else if (activeSwinging) {
        nextKey = `${partnerWalkingToSwing ? "swingCalling" : "activeSwinging"}${showCureBtn ? "_allergy" : ""}`;
        this.elCoupleMenu.classList.remove("hidden");
        this.elCoupleLabel.textContent = partnerWalkingToSwing
          ? `${partnerName} is walking over to swing ♥`
          : "Fairy-Light Swing! Tap Push / E or ← → to swing higher:";
        setVis(this.elBtnSwingPush, true);
        if (!partnerWalkingToSwing && this.elBtnSwingCall) {
          this.elBtnSwingCall.textContent = `♥ Call ${partnerName} Over`;
          setVis(this.elBtnSwingCall, true);
        }
        setVis(this.elBtnSwingOff, true);
        setVis(this.elBtnCetirizine, showCureBtn);
        if (this.elTouchActionLabel) this.elTouchActionLabel.textContent = "PUSH";
      } else if (bothSitting) {
        nextKey = showCureBtn ? "bothSitting_allergy" : "bothSitting";
        this.elCoupleMenu.classList.remove("hidden");
        this.elCoupleLabel.textContent = showCureBtn
          ? `${this.content.hisName || "Sean"} has an allergy! 😖`
          : "Sitting together on our bench ♥";
        setVis(this.elBtnBenchChat, true);
        setVis(this.elBtnStandUp, true);
        setVis(this.elBtnCetirizine, showCureBtn);
        if (this.elTouchActionLabel) this.elTouchActionLabel.textContent = "CHAT";
      } else if (activeSitting) {
        nextKey = `${partnerWalkingToBench ? "sittingCalling" : "activeSitting"}${showCureBtn ? "_allergy" : ""}`;
        this.elCoupleMenu.classList.remove("hidden");
        this.elCoupleLabel.textContent = showCureBtn
          ? `${this.content.hisName || "Sean"} got a takoyaki allergy! 😖`
          : partnerWalkingToBench
          ? `${partnerName} is walking over ♥`
          : "Cozy bench! Call your partner over:";
        if (!partnerWalkingToBench && this.elBtnCallPartner) {
          this.elBtnCallPartner.textContent = `♥ Call ${partnerName} Over`;
          setVis(this.elBtnCallPartner, true);
        }
        setVis(this.elBtnStandUp, true);
        setVis(this.elBtnCetirizine, showCureBtn);
        if (this.elTouchActionLabel) this.elTouchActionLabel.textContent = "UP";
      } else if (nearTreatStand) {
        nextKey = showCureBtn ? "treatStand_allergy" : "treatStand";
        this.elCoupleMenu.classList.remove("hidden");
        this.elCoupleLabel.textContent = "Toss a yummy treat for our pets! 🐟🦴";
        setVis(this.elBtnFeedCloud, true);
        setVis(this.elBtnFeedChope, true);
        setVis(this.elBtnFeedPanda, true);
        setVis(this.elBtnCetirizine, showCureBtn);
        if (this.elTouchActionLabel) this.elTouchActionLabel.textContent = "FEED";
      } else if (showProximity || showCureBtn) {
        nextKey = `${showProximity ? "prox" : ""}_${showCureBtn ? `allergy_${activeCharId}` : ""}`;
        this.elCoupleMenu.classList.remove("hidden");
        if (showCureBtn && !showProximity) {
          const his = this.content.hisName || "Sean";
          this.elCoupleLabel.textContent =
            activeCharId === "girl"
              ? `Oh no, ${his} got an allergy from takoyaki! 😖`
              : "Oh no, I got an allergy from takoyaki! 😖";
        } else {
          this.elCoupleLabel.textContent = "Press E / tap ♥ to interact";
        }
        setVis(this.elBtnHug, showProximity);
        setVis(this.elBtnKiss, showProximity);
        setVis(this.elBtnCetirizine, showCureBtn);
        if (this.elTouchActionLabel) {
          this.elTouchActionLabel.textContent = nearSection
            ? "OPEN"
            : nearTakoyaki
            ? takoyakiState === "ready"
              ? "EAT"
              : takoyakiState === "cooking"
              ? "WAIT"
              : "ORDER"
            : nearArcade
            ? "PLAY"
            : nearSwing
            ? "SWING"
            : nearLanternPier
            ? "WISH"
            : nearBench
            ? "SIT"
            : showProximity
            ? "LOVE"
            : "ACT";
        }
      } else {
        this.elCoupleMenu.classList.add("hidden");
        this.elCoupleMenu.classList.remove("faded");
        if (this.coupleMenuFadeTimer) window.clearTimeout(this.coupleMenuFadeTimer);
        if (this.elTouchActionLabel) {
          this.elTouchActionLabel.textContent = nearSection
            ? "OPEN"
            : nearTakoyaki
            ? takoyakiState === "ready"
              ? "EAT"
              : takoyakiState === "cooking"
              ? "WAIT"
              : "ORDER"
            : nearArcade
            ? "PLAY"
            : nearSwing
            ? "SWING"
            : nearLanternPier
            ? "WISH"
            : nearBench
            ? "SIT"
            : "ACT";
        }
      }

      // Keep the Cetirizine button crisp and never dim it while Sean still needs medicine!
      if (showCureBtn && nextKey !== "hidden") {
        this.lastCoupleMenuKey = nextKey;
        this.elCoupleMenu.classList.remove("faded");
        if (this.coupleMenuFadeTimer) window.clearTimeout(this.coupleMenuFadeTimer);
        return;
      }

      // Whenever the menu appears or switches context, show it clearly then auto-fade after 3.5s
      if (nextKey !== this.lastCoupleMenuKey) {
        this.lastCoupleMenuKey = nextKey;
        if (nextKey !== "hidden") {
          this._wakeCoupleMenu();
        }
      }
    }

    /** Open the styled modal for a visited world section */
    openSectionModal(section) {
      if (!section || !this.elModalBackdrop) return;
      this.modalOpen = true;
      this.elModalIcon.textContent = section.icon || "♥";
      this.elModalTitle.textContent = section.title || "";
      this.elModalBody.innerHTML = "";

      if (section.intro && section.theme !== "quotes") {
        const p = document.createElement("p");
        p.className = "modal-intro";
        p.textContent = section.intro;
        this.elModalBody.appendChild(p);
      }

      switch (section.theme) {
        case "quotes":
          this._renderQuotes(section);
          break;
        case "story":
          this._renderStory(section);
          break;
        case "gallery":
          this._renderGallery(section);
          break;
        case "letters":
          this._renderLetters(section);
          break;
        case "playlist":
          this._renderPlaylist(section);
          break;
        case "surprise":
          this._renderSurprise(section);
          break;
        default:
          break;
      }

      this.elModalBackdrop.classList.remove("hidden");
      this.callbacks.onModalToggle?.(true);
    }

    closeModal() {
      if (!this.modalOpen) return;
      if (this._photoLightbox) {
        this._closePhotoLightbox();
        return;
      }
      if (this._arcadeCleanup) {
        this._arcadeCleanup();
        this._arcadeCleanup = null;
      }
      this._ytModalSync = null;
      this.modalOpen = false;
      this.elModalBackdrop?.classList.add("hidden");
      // Keep YouTube background music playing if active; only stop non-YouTube preview tracks
      if (this._ytActiveIdx < 0) {
        this.audio.stopPlaylistTrack();
      }
      this._clearQuoteTimers();
      this._cancelChraLetterWrite();
      this._cancelChraBreath();
      this.quoteAnimating = false;
      this.callbacks.onModalToggle?.(false);
    }

    /** Trigger crisp camera flash & open downloadable Polaroid Souvenir Preview Modal! */
    openPolaroidSnapModal(gameCanvas, zoneName = "Our Pixel World") {
      if (!this.elModalBackdrop || !gameCanvas) return;

      // Crisp shutter flash + sound!
      this.audio.playShutter?.();
      if (this.elCameraFlash) {
        this.elCameraFlash.classList.add("flash-on");
        window.requestAnimationFrame(() => {
          window.setTimeout(() => this.elCameraFlash?.classList.remove("flash-on"), 60);
        });
      }

      if (this._arcadeCleanup) {
        this._arcadeCleanup();
        this._arcadeCleanup = null;
      }
      this.modalOpen = true;
      this.elModalIcon.textContent = "📸";
      this.elModalTitle.textContent = "Polaroid Snapshot";
      this.elModalBody.innerHTML = "";

      const his = this.content.hisName || "Sean";
      const her = this.content.herName || "Iza";
      const cleanZone = String(zoneName || "Our World").replace(/^[^\w\s]+\s*/, "").trim();
      const now = new Date();
      const dateStr = `${String(now.getMonth() + 1).padStart(2, "0")}/${String(now.getDate()).padStart(2, "0")}/${now.getFullYear()}`;
      let captionText = `♥ ${his} & ${her} — ${cleanZone}`;

      // Freeze current game frame onto an offscreen buffer so live updates don't overwrite the snapshot
      const freezeCanvas = document.createElement("canvas");
      freezeCanvas.width = gameCanvas.width || 960;
      freezeCanvas.height = gameCanvas.height || 540;
      const fctx = freezeCanvas.getContext("2d");
      fctx.imageSmoothingEnabled = false;
      fctx.drawImage(gameCanvas, 0, 0);

      const wrap = document.createElement("div");
      wrap.className = "polaroid-snap-wrap";
      wrap.innerHTML = `
        <canvas class="polaroid-snap-canvas" width="660" height="520"></canvas>
        <div class="polaroid-caption-row">
          <input type="text" class="polaroid-caption-input" id="polaroid-caption-input" maxlength="46" value="${escapeHtml(captionText)}" aria-label="Polaroid caption" />
        </div>
        <div class="polaroid-snap-actions">
          <button type="button" class="pixel-btn primary small" id="btn-download-polaroid">💾 Save Polaroid PNG</button>
          <button type="button" class="pixel-btn small" id="btn-close-polaroid">Keep Exploring ♥</button>
        </div>
        <p class="polaroid-snap-tip hidden" id="polaroid-snap-tip"></p>
      `;
      this.elModalBody.appendChild(wrap);

      const outCanvas = wrap.querySelector(".polaroid-snap-canvas");
      const octx = outCanvas.getContext("2d");
      const captionInput = wrap.querySelector("#polaroid-caption-input");
      const downloadBtn = wrap.querySelector("#btn-download-polaroid");
      const closeBtn = wrap.querySelector("#btn-close-polaroid");
      const tipEl = wrap.querySelector("#polaroid-snap-tip");

      const renderPolaroid = () => {
        const W = outCanvas.width;
        const H = outCanvas.height;
        octx.clearRect(0, 0, W, H);

        // Soft lavender-dark backdrop behind tilted Polaroid frame
        octx.fillStyle = "#221534";
        octx.fillRect(0, 0, W, H);

        // Cream Polaroid paper card
        const px = 26;
        const py = 22;
        const pw = W - 52;
        const ph = H - 40;
        octx.fillStyle = "rgba(10, 4, 20, 0.4)";
        octx.fillRect(px + 6, py + 8, pw, ph);
        octx.fillStyle = "#fff9f2";
        octx.fillRect(px, py, pw, ph);
        octx.strokeStyle = "#f2d8e4";
        octx.lineWidth = 3;
        octx.strokeRect(px, py, pw, ph);

        // Pastel pink washi tape at top center
        octx.fillStyle = "rgba(255, 179, 198, 0.85)";
        octx.fillRect(W / 2 - 58, py - 10, 116, 22);

        // Crisp photo window (16:9 aspect crop centered on live world frame)
        const imgX = px + 22;
        const imgY = py + 24;
        const imgW = pw - 44;
        const imgH = 342;
        const targetRatio = imgW / imgH;
        const srcW = freezeCanvas.width;
        const srcH = freezeCanvas.height;
        const srcRatio = srcW / srcH;

        let sx = 0;
        let sy = 0;
        let sw = srcW;
        let sh = srcH;
        if (srcRatio > targetRatio) {
          sw = Math.round(srcH * targetRatio);
          sx = Math.round((srcW - sw) / 2);
        } else {
          sh = Math.round(srcW / targetRatio);
          // Favor lower 65% of screen so characters & landmarks on the ground are always framed!
          sy = Math.max(0, Math.round((srcH - sh) * 0.72));
        }

        octx.fillStyle = "#160d24";
        octx.fillRect(imgX - 2, imgY - 2, imgW + 4, imgH + 4);
        octx.imageSmoothingEnabled = false;
        octx.drawImage(freezeCanvas, sx, sy, sw, sh, imgX, imgY, imgW, imgH);

        // Polaroid footer caption & date
        octx.textAlign = "center";
        octx.fillStyle = "#46233d";
        octx.font = '700 22px "Pixelify Sans", sans-serif';
        octx.fillText(captionText || `♥ ${his} & ${her} ♥`, W / 2, imgY + imgH + 46);

        octx.fillStyle = "#9c6d89";
        octx.font = '600 15px "Pixelify Sans", sans-serif';
        octx.fillText(`${dateStr}  ·  Our Pixel World ♥`, W / 2, imgY + imgH + 76);
      };

      renderPolaroid();

      captionInput?.addEventListener("input", () => {
        captionText = captionInput.value.trim();
        renderPolaroid();
      });

      downloadBtn?.addEventListener("click", () => {
        try {
          const dataUrl = outCanvas.toDataURL("image/png");
          const a = document.createElement("a");
          const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
          a.download = `sean-and-iza-${stamp}.png`;
          a.href = dataUrl;
          document.body.appendChild(a);
          a.click();
          a.remove();
          this.audio.playHeart?.();
          this.callbacks.onNotify?.("interaction", `${this.content.herName || "Iza"} downloaded a Polaroid photo (${zoneName})! 📸💾`, { key: "polaroid-download" });
          if (tipEl) {
            tipEl.textContent = "Saved to your downloads! ♥";
            tipEl.classList.remove("hidden");
          }
        } catch (_) {
          // Browsers taint canvas.toDataURL when opened directly via file:///
          if (tipEl) {
            tipEl.textContent =
              "Direct PNG download works over localhost or your hosted site (GitHub Pages/Netlify). On file://, right-click or screenshot this Polaroid!";
            tipEl.classList.remove("hidden");
          }
        }
      });

      closeBtn?.addEventListener("click", () => this.closeModal());

      this.elModalBackdrop.classList.remove("hidden");
      this.callbacks.onModalToggle?.(true);
    }

    /** Open Dedicated Arcade Machine Modal ("catch" = Tulip & Takoyaki Catch, "memory" = Couple Memory Match) */
    openArcadeModal(activeChar, onVictory, gameType = "catch") {
      if (!this.elModalBackdrop) return;
      if (this._arcadeCleanup) {
        this._arcadeCleanup();
        this._arcadeCleanup = null;
      }
      this.modalOpen = true;
      const isMemory = gameType === "memory";
      this.elModalIcon.textContent = isMemory ? "🃏" : "🕹️";
      this.elModalTitle.textContent = isMemory ? "Couple Memory Match" : "Tulip & Takoyaki Catch";
      this.elModalBody.innerHTML = "";

      if (isMemory) {
        this._mountMemoryMatchGame(this.elModalBody, onVictory);
      } else {
        this._mountCatchArcadeGame(this.elModalBody, activeChar, onVictory);
      }

      this.elModalBackdrop.classList.remove("hidden");
      this.callbacks.onModalToggle?.(true);
    }

    /** Playable 12-card (6-pair) Couple Memory Match Mini-Game! */
    _mountMemoryMatchGame(host, onVictory) {
      const his = this.content.hisName || "Sean";
      const her = this.content.herName || "Iza";
      const catName = this.content.catName || "Cloud";

      const CARD_TYPES = [
        {
          id: "sean",
          label: his,
          img: "assets/sprites/boy_happy.png?v=34",
          bgSize: "48px 99px",
          bgPos: "center -4px",
        },
        {
          id: "iza",
          label: her,
          img: "assets/sprites/girl_happy.png?v=34",
          bgSize: "48px 99px",
          bgPos: "center -10px",
        },
        {
          id: "cloud",
          label: catName,
          img: "assets/sprites/cat_sit.png?v=1",
          bgSize: "208px 46px",
          bgPos: "0px center",
        },
        {
          id: "chope",
          label: "Chope",
          img: "assets/sprites/chope_sit.png?v=1",
          bgSize: "208px 46px",
          bgPos: "0px center",
        },
        {
          id: "panda",
          label: "Panda",
          img: "assets/sprites/panda_sit.png?v=1",
          bgSize: "208px 46px",
          bgPos: "0px center",
        },
        {
          id: "takoyaki",
          label: "Takoyaki",
          img: "assets/sprites/takoyaki_stall.png?v=1",
          bgSize: "208px 52px",
          bgPos: "0px center",
        },
      ];

      let bestMoves = 0;
      try {
        bestMoves = Number(window.localStorage.getItem("pixelWorldMemoryBest") || "0") || 0;
      } catch (_) {}

      const wrap = document.createElement("div");
      wrap.className = "memory-wrap";
      wrap.innerHTML = `
        <div class="arcade-hud">
          <span class="arcade-score" id="mem-pairs">PAIRS: 0 / 6</span>
          <span id="mem-moves">MOVES: 0</span>
          <span class="arcade-best" id="mem-best">BEST: ${bestMoves > 0 ? bestMoves : "--"}</span>
        </div>
        <div class="memory-grid" id="memory-grid"></div>
        <div class="memory-win-banner hidden" id="mem-win-banner"></div>
        <div class="arcade-actions">
          <button type="button" class="pixel-btn primary small" id="mem-restart">🃏 New Deal</button>
        </div>
      `;
      host.appendChild(wrap);

      const gridEl = wrap.querySelector("#memory-grid");
      const pairsEl = wrap.querySelector("#mem-pairs");
      const movesEl = wrap.querySelector("#mem-moves");
      const bestEl = wrap.querySelector("#mem-best");
      const winEl = wrap.querySelector("#mem-win-banner");
      const restartBtn = wrap.querySelector("#mem-restart");

      let flipped = [];
      let matchedCount = 0;
      let moves = 0;
      let locked = false;
      let flipBackTimer = null;

      const startNewGame = () => {
        if (flipBackTimer) {
          window.clearTimeout(flipBackTimer);
          flipBackTimer = null;
        }
        flipped = [];
        matchedCount = 0;
        moves = 0;
        locked = false;
        if (pairsEl) pairsEl.textContent = "PAIRS: 0 / 6";
        if (movesEl) movesEl.textContent = "MOVES: 0";
        if (winEl) {
          winEl.textContent = "";
          winEl.classList.add("hidden");
        }

        // Build & Fisher-Yates shuffle 12 cards (6 pairs)
        const deck = [...CARD_TYPES, ...CARD_TYPES];
        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }

        gridEl.innerHTML = "";
        deck.forEach((card, idx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "memory-card";
          btn.dataset.cardId = card.id;
          btn.dataset.idx = String(idx);
          btn.setAttribute("aria-label", `Memory card ${idx + 1}`);
          btn.innerHTML = `
            <div class="memory-card-inner">
              <div class="memory-card-face memory-card-back">♥</div>
              <div class="memory-card-face memory-card-front">
                <div class="memory-sprite-box" style="background-image:url('${card.img}');background-size:${card.bgSize};background-position:${card.bgPos};"></div>
                <span class="memory-card-label">${escapeHtml(card.label)}</span>
              </div>
            </div>
          `;
          btn.addEventListener("click", () => {
            if (locked || btn.classList.contains("flipped") || btn.classList.contains("matched")) return;
            this.audio.playOpen?.();
            btn.classList.add("flipped");
            flipped.push(btn);

            if (flipped.length === 2) {
              moves += 1;
              if (movesEl) movesEl.textContent = `MOVES: ${moves}`;
              const [a, b] = flipped;
              if (a.dataset.cardId === b.dataset.cardId) {
                a.classList.add("matched");
                b.classList.add("matched");
                flipped = [];
                matchedCount += 1;
                if (pairsEl) pairsEl.textContent = `PAIRS: ${matchedCount} / 6`;
                this.audio.playHeart?.();

                if (matchedCount === CARD_TYPES.length) {
                  if (bestMoves === 0 || moves < bestMoves) {
                    bestMoves = moves;
                    if (bestEl) bestEl.textContent = `BEST: ${bestMoves}`;
                    try {
                      window.localStorage.setItem("pixelWorldMemoryBest", String(bestMoves));
                    } catch (_) {}
                  }
                  this.audio.playSurprise?.();
                  this.callbacks.onNotify?.("interaction", `${this.content.herName || "Iza"} won Couple Memory Match in **${moves} moves**! 🃏🎉`, { key: "memory-win" });
                  if (winEl) {
                    winEl.textContent = `🎉 You matched all 6 pairs in ${moves} moves!! ♥🎆`;
                    winEl.classList.remove("hidden");
                  }
                  onVictory?.(200);
                }
              } else {
                locked = true;
                flipBackTimer = window.setTimeout(() => {
                  a.classList.remove("flipped");
                  b.classList.remove("flipped");
                  flipped = [];
                  locked = false;
                }, 720);
              }
            }
          });
          gridEl.appendChild(btn);
        });
      };

      restartBtn?.addEventListener("click", () => {
        this.audio.playOpen?.();
        startNewGame();
      });

      this._arcadeCleanup = () => {
        if (flipBackTimer) {
          window.clearTimeout(flipBackTimer);
          flipBackTimer = null;
        }
      };

      startNewGame();
    }

    /** Playable 30-second "Tulip & Takoyaki Catch" Pixel Arcade Mini-Game */
    _mountCatchArcadeGame(host, activeChar, onVictory) {
      const isSean = activeChar && activeChar.id === "boy";
      const charName = activeChar ? activeChar.name : "Iza";

      let bestScore = 0;
      try {
        bestScore = Number(window.localStorage.getItem("pixelWorldArcadeBest") || "0") || 0;
      } catch (_) {}

      const wrap = document.createElement("div");
      wrap.className = "arcade-wrap";
      wrap.innerHTML = `
        <div class="arcade-hud">
          <span class="arcade-score" id="arcade-score">SCORE: 0</span>
          <span id="arcade-time">TIME: 30s</span>
          <span class="arcade-best" id="arcade-best">BEST: ${bestScore}</span>
        </div>
        <canvas class="arcade-canvas" width="440" height="330"></canvas>
        <p class="arcade-legend">
          ${
            isSean
              ? `Playing as <strong>${escapeHtml(charName)}</strong>! Catch 🌷 (+10), 🐙 (+20), ♥ (+30) & 💊 Cetirizine shield (+25). Dodge 🦑 Spicy Squid!`
              : `Playing as <strong>${escapeHtml(charName)}</strong>! Catch 🌷 (+10), 🐙 (+20) & ♥ (+30). Dodge 🌧 Rainclouds!`
          }
          <br/>Move with <strong>← / →</strong> or drag directly on the screen!
        </p>
        <div class="arcade-actions">
          <button type="button" class="pixel-btn primary small" id="arcade-restart">▶ Play Again</button>
        </div>
      `;
      host.appendChild(wrap);

      const canvas = wrap.querySelector(".arcade-canvas");
      const ctx = canvas.getContext("2d");
      const scoreEl = wrap.querySelector("#arcade-score");
      const timeEl = wrap.querySelector("#arcade-time");
      const bestEl = wrap.querySelector("#arcade-best");
      const restartBtn = wrap.querySelector("#arcade-restart");

      const W = canvas.width;
      const H = canvas.height;
      let playerX = W / 2;
      let score = 0;
      let timeLeft = 30.0;
      let running = true;
      let spawnTimer = 0.35;
      let shieldTimer = 0;
      let itchTimer = 0;
      let items = [];
      let pops = [];
      let keys = { left: false, right: false };
      let dragging = false;
      let rafId = null;
      let lastTs = performance.now();

      const resetGame = () => {
        playerX = W / 2;
        score = 0;
        timeLeft = 30.0;
        running = true;
        spawnTimer = 0.25;
        shieldTimer = 0;
        itchTimer = 0;
        items = [];
        pops = [];
        scoreEl.textContent = "SCORE: 0";
        timeEl.textContent = "TIME: 30s";
        lastTs = performance.now();
      };

      const spawnItem = () => {
        const roll = Math.random();
        let kind = "tulip";
        let emoji = "🌷";
        let pts = 10;
        let speed = 125 + Math.random() * 65;

        if (roll < 0.42) {
          kind = "tulip";
          emoji = "🌷";
          pts = 10;
        } else if (roll < 0.68) {
          kind = "tako";
          emoji = "🐙";
          pts = 20;
          speed = 148 + Math.random() * 65;
        } else if (roll < 0.80) {
          kind = "heart";
          emoji = "💖";
          pts = 30;
          speed = 168 + Math.random() * 60;
        } else if (isSean && roll < 0.89) {
          kind = "pill";
          emoji = "💊";
          pts = 25;
          speed = 155 + Math.random() * 55;
        } else {
          kind = "hazard";
          emoji = isSean ? "🦑" : "🌧️";
          pts = -15;
          speed = 160 + Math.random() * 75;
        }

        items.push({
          x: 26 + Math.random() * (W - 52),
          y: -18,
          kind,
          emoji,
          pts,
          speed,
        });
      };

      const onKeyDown = (e) => {
        if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
        if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
      };
      const onKeyUp = (e) => {
        if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
        if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
      };
      const movePointer = (clientX) => {
        const rect = canvas.getBoundingClientRect();
        const ratio = (clientX - rect.left) / Math.max(1, rect.width);
        playerX = Math.max(28, Math.min(W - 28, ratio * W));
      };
      const onPointerDown = (e) => {
        dragging = true;
        movePointer(e.clientX);
      };
      const onPointerMove = (e) => {
        if (dragging) movePointer(e.clientX);
      };
      const onPointerUp = () => {
        dragging = false;
      };

      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
      canvas.addEventListener("pointerdown", onPointerDown);
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      restartBtn.addEventListener("click", () => {
        this.audio.playOpen();
        resetGame();
      });

      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
        lastTs = now;

        if (running) {
          timeLeft = Math.max(0, timeLeft - dt);
          if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
          if (itchTimer > 0) itchTimer = Math.max(0, itchTimer - dt);

          const moveDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
          const speed = itchTimer > 0 ? 175 : 300;
          playerX = Math.max(28, Math.min(W - 28, playerX + moveDir * speed * dt));

          spawnTimer -= dt;
          if (spawnTimer <= 0) {
            spawnItem();
            spawnTimer = Math.max(0.32, 0.72 - (30 - timeLeft) * 0.011);
          }

          for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i];
            it.y += it.speed * dt;

            // Catch collision near basket
            if (it.y >= H - 62 && it.y <= H - 22 && Math.abs(it.x - playerX) <= 34) {
              if (it.kind === "hazard") {
                if (shieldTimer > 0) {
                  pops.push({ x: it.x, y: H - 64, text: "Blocked! 💊", color: "#9bf6ff", life: 0.9 });
                  this.audio.playOpen();
                } else {
                  score = Math.max(0, score + it.pts);
                  if (isSean) itchTimer = 1.8;
                  pops.push({
                    x: it.x,
                    y: H - 64,
                    text: isSean ? "Itchy! -15 😖" : "Oops! -15",
                    color: "#ff7597",
                    life: 1.0,
                  });
                  this.audio.playWrong?.();
                }
              } else {
                score += it.pts;
                if (it.kind === "pill") {
                  shieldTimer = 5.0;
                  itchTimer = 0;
                  this.audio.playCure?.();
                  pops.push({ x: it.x, y: H - 64, text: "+25 Shield! 💊", color: "#9bf6ff", life: 1.0 });
                } else {
                  this.audio.playHeart?.();
                  pops.push({ x: it.x, y: H - 64, text: `+${it.pts}`, color: "#ffd166", life: 0.85 });
                }
              }
              scoreEl.textContent = `SCORE: ${score}`;
              items.splice(i, 1);
              continue;
            }
            if (it.y > H + 24) items.splice(i, 1);
          }

          for (let i = pops.length - 1; i >= 0; i--) {
            pops[i].y -= 36 * dt;
            pops[i].life -= dt;
            if (pops[i].life <= 0) pops.splice(i, 1);
          }

          timeEl.textContent = `TIME: ${Math.ceil(timeLeft)}s`;

          if (timeLeft <= 0) {
            running = false;
            if (score > bestScore) {
              bestScore = score;
              bestEl.textContent = `BEST: ${bestScore}`;
              try {
                window.localStorage.setItem("pixelWorldArcadeBest", String(bestScore));
              } catch (_) {}
            }
            this.audio.playSurprise?.();
            onVictory?.(score);
          }
        }

        // Render cozy arcade scene
        ctx.clearRect(0, 0, W, H);
        // Subtle twinkling stars
        ctx.fillStyle = "rgba(255, 245, 220, 0.55)";
        for (let s = 0; s < 14; s++) {
          ctx.fillRect((s * 73) % W, (s * 41) % (H - 90), 2, 2);
        }
        // Pixel grass floor
        ctx.fillStyle = "#4e8075";
        ctx.fillRect(0, H - 30, W, 30);
        ctx.fillStyle = "#74ad9b";
        ctx.fillRect(0, H - 30, W, 5);

        // Falling items
        ctx.font = "24px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let i = 0; i < items.length; i++) {
          ctx.fillText(items[i].emoji, Math.round(items[i].x), Math.round(items[i].y));
        }

        // Player cozy pixel basket
        const wobble = itchTimer > 0 ? Math.sin(now * 0.04) * 3 : 0;
        const bx = Math.round(playerX + wobble);
        const by = H - 46;
        if (shieldTimer > 0) {
          ctx.strokeStyle = "#9bf6ff";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(bx, by + 4, 30, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = isSean ? "#4cc9f0" : "#ff7597";
        ctx.fillRect(bx - 24, by, 48, 16);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(bx - 26, by - 4, 52, 6);
        ctx.fillStyle = "#fff5f8";
        ctx.font = '700 11px "Pixelify Sans", sans-serif';
        ctx.fillText(charName, bx, by + 10);

        // Floating score pops
        ctx.font = '700 13px "Pixelify Sans", sans-serif';
        for (let i = 0; i < pops.length; i++) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, pops[i].life));
          ctx.fillStyle = pops[i].color;
          ctx.fillText(pops[i].text, Math.round(pops[i].x), Math.round(pops[i].y));
          ctx.restore();
        }

        if (!running) {
          ctx.fillStyle = "rgba(18, 10, 32, 0.78)";
          ctx.fillRect(46, H / 2 - 54, W - 92, 108);
          ctx.strokeStyle = "#ffd166";
          ctx.lineWidth = 3;
          ctx.strokeRect(46, H / 2 - 54, W - 92, 108);
          ctx.fillStyle = "#ffd166";
          ctx.font = '700 18px "Pixelify Sans", sans-serif';
          ctx.fillText("Time's Up! ♥", W / 2, H / 2 - 22);
          ctx.fillStyle = "#fff5f8";
          ctx.font = '700 15px "Pixelify Sans", sans-serif';
          ctx.fillText(`Final Score: ${score}  ·  Best: ${bestScore}`, W / 2, H / 2 + 8);
          ctx.fillStyle = "#ffb3c6";
          ctx.font = '700 12px "Pixelify Sans", sans-serif';
          ctx.fillText("Tap Play Again to beat your record!", W / 2, H / 2 + 34);
        }

        rafId = requestAnimationFrame(tick);
      };

      this._arcadeCleanup = () => {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        canvas.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
      };

      rafId = requestAnimationFrame(tick);
    }

    _loadFavoritePhotos() {
      try {
        const raw = window.localStorage.getItem("pixelWorldFavPhotos");
        const arr = raw ? JSON.parse(raw) : [];
        return new Set(Array.isArray(arr) ? arr : []);
      } catch (_) {
        return new Set();
      }
    }

    _saveFavoritePhotos() {
      try {
        window.localStorage.setItem("pixelWorldFavPhotos", JSON.stringify([...this.favoritePhotos]));
      } catch (_) {
        // Ignore storage errors in private mode / file://
      }
    }

    _spawnHeartBurst(anchorEl, count = 6) {
      if (!anchorEl) return;
      const rect = anchorEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      for (let i = 0; i < count; i++) {
        const h = document.createElement("span");
        h.className = "mini-heart-burst";
        h.textContent = "♥";
        const angle = (-Math.PI / 2) + (Math.random() - 0.5) * 1.9;
        const dist = 28 + Math.random() * 34;
        h.style.left = `${cx}px`;
        h.style.top = `${cy}px`;
        h.style.setProperty("--hx", `${Math.round(Math.cos(angle) * dist)}px`);
        h.style.setProperty("--hy", `${Math.round(Math.sin(angle) * dist - 14)}px`);
        h.style.animationDelay = `${i * 25}ms`;
        document.body.appendChild(h);
        window.setTimeout(() => h.remove(), 750);
      }
    }

    _closePhotoLightbox() {
      if (this._lightboxCleanup) {
        this._lightboxCleanup();
        this._lightboxCleanup = null;
      }
      if (this._photoLightbox) {
        this._photoLightbox.remove();
        this._photoLightbox = null;
      }
    }

    _openPhotoLightbox(photos, startIdx, opts = {}) {
      this._closePhotoLightbox();
      const validPhotos = (photos || []).filter((p) => p && p.src);
      if (!validPhotos.length) return;
      let idx = Math.max(0, Math.min(validPhotos.length - 1, startIdx));
      let playing = Boolean(opts.autoPlay && validPhotos.length > 1);
      let slideTimer = null;
      const SLIDE_MS = 4500;

      const overlay = document.createElement("div");
      overlay.className = "photo-lightbox";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");

      const dotsHtml = validPhotos
        .map(
          (_, i) =>
            `<button type="button" class="photo-lightbox-dot" data-idx="${i}" aria-label="Go to photo ${i + 1}"></button>`
        )
        .join("");

      overlay.innerHTML = `
        <div class="photo-lightbox-card">
          <button type="button" class="pixel-btn small photo-lightbox-close" aria-label="Close photo">✕</button>
          <div class="photo-lightbox-stage">
            <button type="button" class="photo-lightbox-nav prev" aria-label="Previous photo">◀</button>
            <img class="photo-lightbox-img" src="" alt="" />
            <canvas class="photo-lightbox-snap-canvas" aria-hidden="true"></canvas>
            <button type="button" class="photo-lightbox-nav next" aria-label="Next photo">▶</button>
            <div class="photo-lightbox-heart-pop" aria-hidden="true">♥</div>
            <div class="photo-lightbox-progress"><span class="photo-lightbox-progress-bar"></span></div>
          </div>
          <div class="photo-lightbox-dots" role="tablist" aria-label="Choose photo">${dotsHtml}</div>
          <div class="photo-lightbox-controls">
            <button type="button" class="pixel-btn small photo-lightbox-play" aria-label="Toggle slideshow"></button>
            <div class="photo-lightbox-meta">
              <span class="photo-lightbox-date"></span>
              <span class="photo-lightbox-count"></span>
            </div>
            <button type="button" class="photo-lightbox-fav" aria-label="Toggle favorite photo">♥</button>
          </div>
        </div>
      `;

      const stageEl = overlay.querySelector(".photo-lightbox-stage");
      const imgEl = overlay.querySelector(".photo-lightbox-img");
      const snapCanvas = overlay.querySelector(".photo-lightbox-snap-canvas");
      const snapCtx = snapCanvas ? snapCanvas.getContext("2d") : null;
      const dateEl = overlay.querySelector(".photo-lightbox-date");
      const countEl = overlay.querySelector(".photo-lightbox-count");
      const playBtn = overlay.querySelector(".photo-lightbox-play");
      const favBtn = overlay.querySelector(".photo-lightbox-fav");
      const heartPopEl = overlay.querySelector(".photo-lightbox-heart-pop");
      const progressBar = overlay.querySelector(".photo-lightbox-progress-bar");
      const dotEls = Array.from(overlay.querySelectorAll(".photo-lightbox-dot"));
      let snapRafId = null;
      let showSeq = 0;

      const syncFavBtn = () => {
        const p = validPhotos[idx];
        const isFav = this.favoritePhotos.has(p.src);
        favBtn.classList.toggle("active", isFav);
        favBtn.setAttribute("aria-pressed", String(isFav));
      };

      const resetProgressAnim = () => {
        progressBar.classList.remove("running");
        void progressBar.offsetWidth;
        if (playing) {
          progressBar.style.setProperty("--slide-ms", `${SLIDE_MS}ms`);
          progressBar.classList.add("running");
        }
      };

      const syncPlayBtn = () => {
        if (validPhotos.length <= 1) {
          playBtn.style.visibility = "hidden";
          return;
        }
        playBtn.textContent = playing ? "⏸ Pause" : "▶ Slideshow";
        playBtn.classList.toggle("primary", playing);
      };

      const stopSlideshow = () => {
        if (slideTimer) {
          window.clearInterval(slideTimer);
          slideTimer = null;
        }
        playing = false;
        syncPlayBtn();
        resetProgressAnim();
      };

      const startSlideshow = () => {
        if (validPhotos.length <= 1) return;
        if (slideTimer) window.clearInterval(slideTimer);
        playing = true;
        syncPlayBtn();
        resetProgressAnim();
        slideTimer = window.setInterval(() => {
          show(idx + 1, { silent: false, fromSlide: true });
        }, SLIDE_MS);
      };

      const stopSnapAnim = () => {
        if (snapRafId) {
          cancelAnimationFrame(snapRafId);
          snapRafId = null;
        }
        if (snapCtx && snapCanvas) {
          snapCtx.clearRect(0, 0, snapCanvas.width, snapCanvas.height);
          snapCanvas.style.display = "none";
        }
      };

      const startThanosPixelSnap = (pixelImg, mySeq) => {
        stopSnapAnim();
        if (!snapCanvas || !snapCtx || !pixelImg || !pixelImg.naturalWidth) return;

        // Wait one frame so imgEl's rendered box inside stageEl is settled
        snapRafId = requestAnimationFrame(() => {
          if (mySeq !== showSeq || !this._photoLightbox) return;

          const stageW = stageEl.clientWidth;
          const stageH = stageEl.clientHeight;
          if (stageW < 10 || stageH < 10) return;

          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          snapCanvas.width = Math.round(stageW * dpr);
          snapCanvas.height = Math.round(stageH * dpr);
          snapCanvas.style.display = "block";
          snapCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          snapCtx.imageSmoothingEnabled = false;

          // Exact painted rectangle of imgEl inside stageEl (object-fit: contain)
          const natW = imgEl.naturalWidth || pixelImg.naturalWidth;
          const natH = imgEl.naturalHeight || pixelImg.naturalHeight;
          const fitScale = Math.min(stageW / natW, stageH / natH);
          const drawW = natW * fitScale;
          const drawH = natH * fitScale;
          const drawX = (stageW - drawW) / 2;
          const drawY = (stageH - drawH) / 2;

          // Break the pixel portrait into crisp chunky tiles that drift & vanish like a Thanos snap
          const cols = stageW < 360 ? 24 : 30;
          const rows = Math.max(16, Math.round(cols * (drawH / drawW)));
          const tileW = drawW / cols;
          const tileH = drawH / rows;
          const srcTileW = pixelImg.naturalWidth / cols;
          const srcTileH = pixelImg.naturalHeight / rows;

          const holdSec = 0.28;
          const waveSec = 1.28;
          const tiles = [];
          let maxEnd = holdSec + waveSec;

          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              // Diagonal wind wave sweeping from top-right to bottom-left + organic scatter
              const nx = 1 - c / Math.max(1, cols - 1); // 0 on right -> 1 on left
              const ny = r / Math.max(1, rows - 1);     // 0 on top -> 1 on bottom
              const wavePos = nx * 0.62 + ny * 0.28 + Math.random() * 0.42;
              const delay = holdSec + Math.max(0, Math.min(1.22, wavePos)) * (waveSec / 1.22);
              const dur = 0.78 + Math.random() * 0.42;
              if (delay + dur > maxEnd) maxEnd = delay + dur;

              tiles.push({
                sx: c * srcTileW,
                sy: r * srcTileH,
                sw: srcTileW,
                sh: srcTileH,
                x: drawX + c * tileW,
                y: drawY + r * tileH,
                w: tileW + 0.5,
                h: tileH + 0.5,
                delay,
                dur,
                // Gentle breeze drifting up and to the right like vanishing dust
                vx: 36 + Math.random() * 68,
                vy: -(24 + Math.random() * 58),
                rot: (Math.random() - 0.5) * 2.4,
                flutter: Math.random() * Math.PI * 2,
              });
            }
          }

          const startTs = performance.now();
          let revealedUnder = false;
          const tick = (now) => {
            if (mySeq !== showSeq || !this._photoLightbox) return;
            const elapsed = (now - startTs) / 1000;

            snapCtx.clearRect(0, 0, stageW, stageH);

            let anyAlive = false;
            for (let i = 0; i < tiles.length; i++) {
              const t = tiles[i];
              if (elapsed < t.delay) {
                // Still intact pixel-art block
                anyAlive = true;
                snapCtx.drawImage(pixelImg, t.sx, t.sy, t.sw, t.sh, t.x, t.y, t.w, t.h);
              } else {
                const u = (elapsed - t.delay) / t.dur;
                if (u >= 1) continue;
                anyAlive = true;

                // Accelerating wind drift + gradual dissolve & shrink
                const ease = u * u;
                const alpha = Math.max(0, 1 - Math.pow(u, 1.35));
                const scale = Math.max(0.25, 1 - u * 0.55);
                const dx = t.x + t.vx * ease + Math.sin(u * 6 + t.flutter) * 4.5 * u;
                const dy = t.y + t.vy * ease + Math.cos(u * 5 + t.flutter) * 2.5 * u;

                snapCtx.save();
                snapCtx.globalAlpha = alpha;
                snapCtx.translate(dx + t.w * 0.5, dy + t.h * 0.5);
                snapCtx.rotate(t.rot * u);
                snapCtx.scale(scale, scale);
                snapCtx.drawImage(pixelImg, t.sx, t.sy, t.sw, t.sh, -t.w * 0.5, -t.h * 0.5, t.w, t.h);
                snapCtx.restore();
              }
            }

            if (!revealedUnder) {
              revealedUnder = true;
              imgEl.style.opacity = "1";
            }

            if (anyAlive && elapsed < maxEnd + 0.1) {
              snapRafId = requestAnimationFrame(tick);
            } else {
              stopSnapAnim();
            }
          };

          snapRafId = requestAnimationFrame(tick);
        });
      };

      const show = (nextIdx, showOpts = {}) => {
        idx = (nextIdx + validPhotos.length) % validPhotos.length;
        const p = validPhotos[idx];
        showSeq += 1;
        const mySeq = showSeq;
        stopSnapAnim();

        imgEl.classList.remove("photo-fade");
        imgEl.style.opacity = p.pixelSrc ? "0" : "1";

        let realLoaded = false;
        let pixelLoaded = !p.pixelSrc;
        let pixelImg = null;

        const maybeStartSnap = () => {
          if (mySeq !== showSeq || !this._photoLightbox) return;
          if (!realLoaded || !pixelLoaded) return;
          if (pixelImg) {
            startThanosPixelSnap(pixelImg, mySeq);
          } else {
            imgEl.style.opacity = "1";
            imgEl.classList.add("photo-fade");
          }
        };

        if (p.pixelSrc) {
          pixelImg = new Image();
          pixelImg.onload = () => {
            pixelLoaded = true;
            maybeStartSnap();
          };
          pixelImg.onerror = () => {
            pixelImg = null;
            pixelLoaded = true;
            maybeStartSnap();
          };
          pixelImg.src = p.pixelSrc;
          if (pixelImg.complete && pixelImg.naturalWidth > 0) {
            pixelLoaded = true;
          }
        }

        imgEl.onload = () => {
          realLoaded = true;
          maybeStartSnap();
        };
        imgEl.src = p.src;
        imgEl.alt = p.date || `Photo ${idx + 1}`;
        if (imgEl.complete && imgEl.naturalWidth > 0) {
          imgEl.onload = null;
          realLoaded = true;
          maybeStartSnap();
        }

        dateEl.textContent = p.date || "";
        dateEl.style.display = p.date ? "" : "none";
        countEl.textContent = `${idx + 1} / ${validPhotos.length}`;
        dotEls.forEach((d, i) => d.classList.toggle("active", i === idx));
        syncFavBtn();
        if (playing) {
          resetProgressAnim();
        }
        if (!showOpts.silent && !showOpts.fromSlide) {
          this.audio.playShutter();
        }
      };

      const triggerBigHeart = () => {
        const p = validPhotos[idx];
        if (!this.favoritePhotos.has(p.src)) {
          this.favoritePhotos.add(p.src);
          this._saveFavoritePhotos();
          syncFavBtn();
          opts.onFavoriteChange?.();
        }
        this.audio.playHeart();
        heartPopEl.classList.remove("pop");
        void heartPopEl.offsetWidth;
        heartPopEl.classList.add("pop");
        this._spawnHeartBurst(favBtn, 7);
      };

      overlay.querySelector(".photo-lightbox-close").addEventListener("click", () => {
        this.audio.playOpen();
        this._closePhotoLightbox();
      });
      overlay.querySelector(".photo-lightbox-nav.prev").addEventListener("click", (e) => {
        e.stopPropagation();
        stopSlideshow();
        show(idx - 1);
      });
      overlay.querySelector(".photo-lightbox-nav.next").addEventListener("click", (e) => {
        e.stopPropagation();
        stopSlideshow();
        show(idx + 1);
      });
      dotEls.forEach((dot) => {
        dot.addEventListener("click", (e) => {
          e.stopPropagation();
          const targetIdx = Number(dot.dataset.idx);
          if (targetIdx !== idx) {
            stopSlideshow();
            show(targetIdx);
          }
        });
      });
      playBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.audio.playOpen();
        if (playing) {
          stopSlideshow();
        } else {
          startSlideshow();
        }
      });
      favBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const p = validPhotos[idx];
        if (this.favoritePhotos.has(p.src)) {
          this.favoritePhotos.delete(p.src);
          this.audio.playOpen();
        } else {
          this.favoritePhotos.add(p.src);
          this.audio.playHeart();
          this._spawnHeartBurst(favBtn, 7);
        }
        this._saveFavoritePhotos();
        syncFavBtn();
        opts.onFavoriteChange?.();
      });

      // Double-click (desktop) & double-tap (mobile) on image to heart!
      let lastTapTime = 0;
      imgEl.addEventListener("dblclick", (e) => {
        e.stopPropagation();
        triggerBigHeart();
      });

      // Touch swipe navigation + double-tap heart
      let touchStartX = 0;
      let touchStartY = 0;
      let touchMoved = false;
      stageEl.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches.length !== 1) return;
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
          touchMoved = false;
        },
        { passive: true }
      );
      stageEl.addEventListener(
        "touchmove",
        (e) => {
          if (e.touches.length !== 1) return;
          if (Math.abs(e.touches[0].clientX - touchStartX) > 12) {
            touchMoved = true;
          }
        },
        { passive: true }
      );
      stageEl.addEventListener(
        "touchend",
        (e) => {
          if (!e.changedTouches.length) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          const dy = e.changedTouches[0].clientY - touchStartY;
          if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            stopSlideshow();
            show(dx < 0 ? idx + 1 : idx - 1);
            return;
          }
          if (!touchMoved && e.target === imgEl) {
            const now = Date.now();
            if (now - lastTapTime < 300) {
              lastTapTime = 0;
              triggerBigHeart();
            } else {
              lastTapTime = now;
            }
          }
        },
        { passive: true }
      );

      // Keyboard navigation: Left/Right (or A/D) to browse, Space to toggle slideshow
      const onKeyDown = (e) => {
        if (!this._photoLightbox) return;
        if (e.code === "ArrowLeft" || e.code === "KeyA") {
          e.preventDefault();
          stopSlideshow();
          show(idx - 1);
        } else if (e.code === "ArrowRight" || e.code === "KeyD") {
          e.preventDefault();
          stopSlideshow();
          show(idx + 1);
        } else if (e.code === "Space") {
          e.preventDefault();
          if (playing) stopSlideshow();
          else startSlideshow();
        }
      };
      window.addEventListener("keydown", onKeyDown);

      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
          this.audio.playOpen();
          this._closePhotoLightbox();
        }
      });

      this._lightboxCleanup = () => {
        if (slideTimer) window.clearInterval(slideTimer);
        stopSnapAnim();
        window.removeEventListener("keydown", onKeyDown);
      };

      document.body.appendChild(overlay);
      this._photoLightbox = overlay;
      syncPlayBtn();
      show(idx, { silent: true });
      this.audio.playShutter();
      if (playing) {
        startSlideshow();
      }
    }

    _clearQuoteTimers() {
      (this.quoteTimers || []).forEach((id) => window.clearTimeout(id));
      this.quoteTimers = [];
    }

    _drawNextRandomQuote(quotes) {
      if (!quotes || !quotes.length) return { idx: 0, quote: { text: "I love you ♥", tag: "For Bebe" } };
      if (!this.quoteDeck.length) {
        // Fisher-Yates shuffle so every paper pull reveals a fresh quote before repeating
        this.quoteDeck = quotes.map((_, i) => i);
        for (let i = this.quoteDeck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [this.quoteDeck[i], this.quoteDeck[j]] = [this.quoteDeck[j], this.quoteDeck[i]];
        }
        // Avoid immediate back-to-back repeat across deck reshuffles
        if (this.quoteDeck.length > 1 && this.quoteDeck[0] === this.quoteLastIndex) {
          const swap = this.quoteDeck.shift();
          this.quoteDeck.push(swap);
        }
      }
      const idx = this.quoteDeck.shift();
      this.quoteLastIndex = idx;
      return { idx, quote: quotes[idx] };
    }

    _renderQuotes(section) {
      const quotes = section.quotes || [];
      this._clearQuoteTimers();
      this._cancelChraLetterWrite();
      this._cancelChraBreath();
      this.quoteAnimating = false;

      const wrap = document.createElement("div");
      wrap.className = "quotes-jar-wrap";

      // Header prompt: "Pick one ♥"
      const heading = document.createElement("div");
      heading.className = "quotes-pick-title";
      heading.textContent = section.intro || "Pick one ♥";

      const sub = document.createElement("p");
      sub.className = "quotes-pick-sub";
      sub.textContent = section.jarHint || "Click any folded paper in the jar to open a little note!";

      // Interactive Pixel Jar Stage with clickable folded papers inside
      const stage = document.createElement("div");
      stage.className = "quotes-jar-stage";

      const jarSprite = document.createElement("div");
      jarSprite.className = "quotes-jar-sprite frame-0";
      jarSprite.setAttribute("role", "button");
      jarSprite.setAttribute("tabindex", "0");
      jarSprite.setAttribute("aria-label", "Little Notes jar — click to pick a random paper");
      jarSprite.title = "Click a paper inside the jar!";

      // 6 clickable folded pastel paper hotspots layered directly over the notes inside the jar
      const paperHotspots = [
        { left: "26%", top: "54%", color: "#ffe082", rot: "-14deg", label: "Yellow note" },
        { left: "51%", top: "55%", color: "#d8b4fe", rot: "10deg", label: "Lavender note" },
        { left: "38%", top: "66%", color: "#ffd166", rot: "-6deg", label: "Gold note" },
        { left: "25%", top: "73%", color: "#ff9ebb", rot: "-12deg", label: "Pink note" },
        { left: "51%", top: "73%", color: "#a7f3d0", rot: "12deg", label: "Mint note" },
        { left: "39%", top: "49%", color: "#ffb3c6", rot: "4deg", label: "Blush note" },
      ];

      paperHotspots.forEach((spot, i) => {
        const paperBtn = document.createElement("button");
        paperBtn.type = "button";
        paperBtn.className = "jar-paper-hotspot";
        paperBtn.style.left = spot.left;
        paperBtn.style.top = spot.top;
        paperBtn.style.setProperty("--paper-color", spot.color);
        paperBtn.style.setProperty("--paper-rot", spot.rot);
        paperBtn.setAttribute("aria-label", `Pick ${spot.label} #${i + 1}`);
        paperBtn.title = "Pick this paper ♥";
        paperBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          pickRandomPaper(paperBtn);
        });
        jarSprite.appendChild(paperBtn);
      });

      jarSprite.addEventListener("click", () => pickRandomPaper(null));
      jarSprite.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pickRandomPaper(null);
        }
      });

      stage.appendChild(jarSprite);

      // Cute clickable folded paper pills underneath (extra easy to tap on mobile too!)
      const papersRow = document.createElement("div");
      papersRow.className = "quotes-papers-row";
      const paperColors = [
        { bg: "#ffcad4", border: "#ff7597", name: "Pink" },
        { bg: "#fff3b0", border: "#f4a261", name: "Yellow" },
        { bg: "#e0c3fc", border: "#c77dff", name: "Lavender" },
        { bg: "#c7f9cc", border: "#52b788", name: "Mint" },
        { bg: "#ffd6a5", border: "#ff8fab", name: "Peach" },
      ];
      paperColors.forEach((pc, idx) => {
        const slip = document.createElement("button");
        slip.type = "button";
        slip.className = "folded-paper-btn";
        slip.style.setProperty("--slip-bg", pc.bg);
        slip.style.setProperty("--slip-border", pc.border);
        slip.setAttribute("aria-label", `Pick ${pc.name} folded paper`);
        slip.innerHTML = `<span class="slip-flap"></span><span class="slip-heart">♥</span>`;
        slip.addEventListener("click", () => pickRandomPaper(slip));
        papersRow.appendChild(slip);
      });

      // Unfolded Quote Paper Display Card
      const quoteCard = document.createElement("div");
      quoteCard.className = "quote-reveal-card empty";
      quoteCard.innerHTML = `<p class="quote-placeholder">✨ Tap a paper in the jar to unfold a little note for you ♥</p>`;

      const setJarFrame = (f) => {
        jarSprite.classList.remove("frame-0", "frame-1", "frame-2", "frame-3");
        jarSprite.classList.add(`frame-${f}`);
      };

      const pickRandomPaper = (clickedEl) => {
        if (this.quoteAnimating || !quotes.length) return;
        this.quoteAnimating = true;
        this._clearQuoteTimers();

        if (clickedEl) {
          clickedEl.classList.add("picked");
          this.quoteTimers.push(window.setTimeout(() => clickedEl.classList.remove("picked"), 650));
        }

        this.audio.playOpen();
        jarSprite.classList.add("animating");

        // 4-frame sprite animation sequence: closed -> cork pop -> note rising -> scroll unfolding!
        setJarFrame(1);
        this.quoteTimers.push(window.setTimeout(() => setJarFrame(2), 180));
        this.quoteTimers.push(window.setTimeout(() => setJarFrame(3), 400));

        this.quoteTimers.push(
          window.setTimeout(() => {
            const { idx, quote } = this._drawNextRandomQuote(quotes);
            this.audio.playKiss();
            quoteCard.classList.remove("empty", "unfold-in");
            void quoteCard.offsetWidth;
            quoteCard.classList.add("unfold-in");
            quoteCard.innerHTML = `
              <blockquote class="quote-text">“${escapeHtml(quote.text)}”</blockquote>
              <div class="quote-counter">Note #${idx + 1} of ${quotes.length} · Pick another paper ♥</div>
            `;
            this.quoteAnimating = false;
          }, 620)
        );

        // Gently settle jar back to closed idle after showing the unfolded scroll
        this.quoteTimers.push(
          window.setTimeout(() => {
            if (!this.quoteAnimating) {
              setJarFrame(0);
              jarSprite.classList.remove("animating");
            }
          }, 1750)
        );
      };

      wrap.appendChild(heading);
      wrap.appendChild(sub);
      wrap.appendChild(stage);
      wrap.appendChild(papersRow);
      wrap.appendChild(quoteCard);
      this.elModalBody.appendChild(wrap);
    }

    _renderStory(section) {
      const list = document.createElement("div");
      list.className = "timeline-list";
      (section.timeline || []).forEach((item) => {
        const card = document.createElement("article");
        card.className = "timeline-item";
        card.innerHTML = `
          <div class="timeline-date">${escapeHtml(item.icon || "✨")} ${escapeHtml(item.date)}</div>
          <h3 class="timeline-heading">${escapeHtml(item.title)}</h3>
          <p class="timeline-desc">${escapeHtml(item.description)}</p>
        `;
        list.appendChild(card);
      });
      this.elModalBody.appendChild(list);
    }

    _renderGallery(section) {
      const allPhotos = section.photos || [];
      const tilts = [-1.6, 1.3, -1.1, 1.7, -0.9, 1.4, -1.5, 1.1, -1.3, 1.5];
      const tapeColors = [
        "rgba(255, 179, 198, 0.78)",
        "rgba(255, 224, 150, 0.78)",
        "rgba(205, 180, 219, 0.78)",
        "rgba(168, 230, 207, 0.78)",
        "rgba(255, 202, 168, 0.78)",
      ];

      const wrapper = document.createElement("div");
      wrapper.className = "gallery-wrapper";

      const toolbar = document.createElement("div");
      toolbar.className = "gallery-toolbar";
      const grid = document.createElement("div");
      grid.className = "gallery-grid";

      const renderContents = (animateDevelop = false) => {
        const favCount = allPhotos.filter((p) => p && p.src && this.favoritePhotos.has(p.src)).length;
        const visiblePhotos =
          this._galleryFilter === "favorites"
            ? allPhotos.filter((p) => p && p.src && this.favoritePhotos.has(p.src))
            : allPhotos;

        toolbar.innerHTML = `
          <div class="gallery-filter-group" role="tablist" aria-label="Filter photos">
            <button type="button" class="pixel-btn small gallery-filter-btn ${this._galleryFilter === "all" ? "primary" : ""}" data-filter="all">
              All (${allPhotos.length})
            </button>
            <button type="button" class="pixel-btn small gallery-filter-btn ${this._galleryFilter === "favorites" ? "primary" : ""}" data-filter="favorites">
              ♥ Favorites (${favCount})
            </button>
          </div>
          <button type="button" class="pixel-btn gold small gallery-slideshow-btn" ${visiblePhotos.length ? "" : "disabled"}>
            ▶ Slideshow
          </button>
        `;

        toolbar.querySelectorAll(".gallery-filter-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            const next = btn.dataset.filter;
            if (next !== this._galleryFilter) {
              this._galleryFilter = next;
              this.audio.playOpen();
              renderContents(true);
            }
          });
        });

        const slideBtn = toolbar.querySelector(".gallery-slideshow-btn");
        slideBtn?.addEventListener("click", () => {
          if (!visiblePhotos.length) return;
          this._openPhotoLightbox(visiblePhotos, 0, {
            autoPlay: true,
            onFavoriteChange: () => renderContents(false),
          });
        });

        grid.innerHTML = "";

        if (!visiblePhotos.length) {
          const empty = document.createElement("div");
          empty.className = "gallery-empty";
          empty.textContent = "Tap ♥ on any Polaroid (or double-tap a photo) to save your favorites ♥";
          grid.appendChild(empty);
          return;
        }

        visiblePhotos.forEach((photo, idx) => {
          const frame = document.createElement("figure");
          frame.className = photo.src
            ? `photo-frame has-photo${animateDevelop ? " photo-develop" : ""}`
            : "photo-frame";
          frame.style.margin = "0";
          frame.style.setProperty("--tilt", `${tilts[idx % tilts.length]}deg`);
          frame.style.setProperty("--delay", `${idx * 45}ms`);

          const [c1, c2] = photo.placeholderGradient || ["#ffcad4", "#f4acb7"];
          const label = photo.date || `Photo ${idx + 1}`;
          const isFav = photo.src ? this.favoritePhotos.has(photo.src) : false;
          const thumbSrc = photo.pixelSrc || photo.src;
          const visualHtml = thumbSrc
            ? `<img class="${photo.pixelSrc ? "photo-pixel-thumb" : ""}" src="${escapeHtml(thumbSrc)}" alt="${escapeHtml(label)}" loading="lazy" />`
            : `<span aria-hidden="true">${escapeHtml(photo.placeholderEmoji || "📷")}</span>`;

          frame.innerHTML = `
            <span class="photo-tape" aria-hidden="true" style="--tape-color: ${tapeColors[idx % tapeColors.length]};"></span>
            <div class="photo-visual" style="background: linear-gradient(135deg, ${c1}, ${c2});">
              ${visualHtml}
            </div>
            <div class="photo-meta">
              ${photo.date ? `<span class="photo-date">${escapeHtml(photo.date)}</span>` : "<span></span>"}
              ${
                photo.src
                  ? `<button type="button" class="photo-fav-btn ${isFav ? "active" : ""}" aria-label="Favorite ${escapeHtml(label)}" aria-pressed="${isFav}">♥</button>`
                  : ""
              }
            </div>
          `;

          const favBtn = frame.querySelector(".photo-fav-btn");
          if (favBtn && photo.src) {
            favBtn.addEventListener("click", (e) => {
              e.stopPropagation();
              if (this.favoritePhotos.has(photo.src)) {
                this.favoritePhotos.delete(photo.src);
                this.audio.playOpen();
              } else {
                this.favoritePhotos.add(photo.src);
                this.audio.playHeart();
                this._spawnHeartBurst(favBtn, 6);
              }
              this._saveFavoritePhotos();
              renderContents(false);
            });
          }

          if (photo.src) {
            frame.setAttribute("role", "button");
            frame.setAttribute("tabindex", "0");
            frame.setAttribute("aria-label", `View ${label} full size`);
            const open = () => {
              this._openPhotoLightbox(visiblePhotos, idx, {
                onFavoriteChange: () => renderContents(false),
              });
            };
            frame.addEventListener("click", open);
            frame.addEventListener("keydown", (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                open();
              }
            });
          }

          grid.appendChild(frame);
        });
      };

      wrapper.appendChild(toolbar);
      wrapper.appendChild(grid);
      this.elModalBody.appendChild(wrapper);
      renderContents(true);
    }

    _renderLetters(section) {
      const letters = section.letters || [];
      if (!letters.length) return;

      const tabs = document.createElement("div");
      tabs.className = "letters-tabs";
      const paper = document.createElement("div");
      paper.className = "letter-paper";

      const showLetter = (idx) => {
        const letter = letters[idx];
        tabs.querySelectorAll(".letter-tab").forEach((b, i) => {
          b.classList.toggle("active", i === idx);
        });
        paper.classList.toggle("compact-list", Boolean(letter.compactList));
        const paragraphs = (letter.body || [])
          .map((line) => `<p>${escapeHtml(line)}</p>`)
          .join("");
        const signOffHtml = letter.signOff
          ? `<div class="letter-signoff">${escapeHtml(letter.signOff).replace(/\n/g, "<br>")}</div>`
          : "";
        paper.innerHTML = `
          <h3>💌 ${escapeHtml(letter.heading || letter.title)}</h3>
          ${paragraphs}
          ${signOffHtml}
        `;
        this.callbacks.onNotify?.(
          "interaction",
          `${this.content.herName || "Iza"} is reading letter "${letter.title}" 💌`,
          { key: `letter-${letter.id || idx}`, cooldownMs: 90000 }
        );
      };

      letters.forEach((letter, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "letter-tab";
        btn.textContent = `✉ ${letter.title}`;
        btn.addEventListener("click", () => {
          this.audio.playOpen();
          showLetter(idx);
        });
        tabs.appendChild(btn);
      });

      this.elModalBody.appendChild(tabs);
      this.elModalBody.appendChild(paper);
      showLetter(0);
    }

    _ensureYouTubeApi(onReady) {
      if (window.YT && window.YT.Player) {
        this._ytApiState = "ready";
        onReady();
        return;
      }
      if (this._ytApiState === "loading") {
        const prevCb = this._ytApiReadyCb;
        this._ytApiReadyCb = () => {
          prevCb?.();
          onReady();
        };
        return;
      }
      this._ytApiState = "loading";
      this._ytApiReadyCb = onReady;

      const prevGlobal = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevGlobal === "function") prevGlobal();
        this._ytApiState = "ready";
        const cb = this._ytApiReadyCb;
        this._ytApiReadyCb = null;
        cb?.();
      };

      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        this._ytApiState = "failed";
      };
      document.head.appendChild(script);
    }

    _playYouTubeTrack(idx) {
      if (!this._ytTracks.length || !this.elYtMini || !this.elYtMiniHost) return;
      const nextIdx = ((idx % this._ytTracks.length) + this._ytTracks.length) % this._ytTracks.length;
      const track = this._ytTracks[nextIdx];
      if (!track || !track.youtubeId) return;

      this._ytActiveIdx = nextIdx;
      this.audio.pauseBgmForExternal?.();
      this.callbacks.onNotify?.(
        "interaction",
        `${this.content.herName || "Iza"} started playing "${track.title}" by ${track.artist} 🎵`,
        { key: `yt-track-${nextIdx}`, cooldownMs: 90000 }
      );

      // Update floating mini-player UI immediately & place cleanly below HUD (or saved spot)
      const wasHidden = this.elYtMini.classList.contains("hidden");
      this.elYtMini.classList.remove("hidden");
      if (wasHidden) {
        window.requestAnimationFrame(() => this._positionYtMiniInitial());
      }
      if (this.elYtMiniTitle) this.elYtMiniTitle.textContent = track.title;
      if (this.elYtMiniArtist) this.elYtMiniArtist.textContent = track.artist || "";
      if (this.elYtMiniLink) {
        this.elYtMiniLink.href =
          track.externalUrl || `https://www.youtube.com/watch?v=${track.youtubeId}`;
      }

      const videoId = track.youtubeId;

      // Prefer official YT.Player API for seamless auto-advance on song end, with clean iframe fallback
      if (this._ytPlayer && typeof this._ytPlayer.loadVideoById === "function") {
        try {
          this._ytPlayer.loadVideoById(videoId);
        } catch (_) {
          this._loadPlainYouTubeIframe(videoId);
        }
      } else if (window.YT && window.YT.Player && window.location.protocol !== "file:") {
        this._mountYouTubeApiPlayer(videoId);
      } else {
        this._loadPlainYouTubeIframe(videoId);
        if (this._ytApiState !== "failed" && window.location.protocol !== "file:") {
          this._ytPendingVideoId = videoId;
          this._ensureYouTubeApi(() => {
            if (this._ytActiveIdx < 0 || !this._ytPendingVideoId) return;
            this._mountYouTubeApiPlayer(this._ytPendingVideoId);
          });
        }
      }

      this._ytModalSync?.();
    }

    _loadPlainYouTubeIframe(videoId) {
      if (!this.elYtMiniHost) return;
      if (!this._ytIframe) {
        this.elYtMiniHost.innerHTML = "";
        const iframe = document.createElement("iframe");
        iframe.className = "yt-mini-iframe";
        iframe.title = "Our Playlist YouTube Player";
        iframe.allow =
          "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        iframe.allowFullscreen = true;
        this.elYtMiniHost.appendChild(iframe);
        this._ytIframe = iframe;
      }
      const params = new URLSearchParams({
        autoplay: "1",
        rel: "0",
        modestbranding: "1",
        playsinline: "1",
      });
      this._ytIframe.src = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
    }

    _mountYouTubeApiPlayer(videoId) {
      if (!this.elYtMiniHost || !window.YT || !window.YT.Player) return;
      // Avoid recreating if already mounted
      if (this._ytPlayer) return;
      this.elYtMiniHost.innerHTML = "";
      this._ytIframe = null;
      const target = document.createElement("div");
      target.id = "yt-api-target";
      this.elYtMiniHost.appendChild(target);

      try {
        this._ytPlayer = new window.YT.Player(target, {
          videoId,
          width: "100%",
          height: "100%",
          playerVars: {
            autoplay: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              try {
                e.target.playVideo();
              } catch (_) {}
            },
            onStateChange: (e) => {
              // Automatically advance to the next song when a track finishes!
              if (e.data === 0 && this._ytActiveIdx >= 0 && this._ytTracks.length) {
                this._playYouTubeTrack(this._ytActiveIdx + 1);
              }
            },
          },
        });
      } catch (_) {
        this._ytPlayer = null;
        this._loadPlainYouTubeIframe(videoId);
      }
    }

    stopBackgroundYouTube() {
      this._ytActiveIdx = -1;
      this._ytPendingVideoId = null;
      if (this._ytPlayer) {
        try {
          this._ytPlayer.stopVideo?.();
          this._ytPlayer.destroy?.();
        } catch (_) {}
        this._ytPlayer = null;
      }
      if (this._ytIframe) {
        this._ytIframe.src = "about:blank";
        this._ytIframe = null;
      }
      if (this.elYtMiniHost) {
        this.elYtMiniHost.innerHTML = "";
      }
      this.elYtMini?.classList.add("hidden");
      this.audio.stopPlaylistTrack();
      this._ytModalSync?.();
    }

    _renderPlaylist(section) {
      const tracks = section.tracks || [];
      if (!tracks.length) return;

      const hasYouTube = tracks.some((t) => Boolean(t.youtubeId));

      if (hasYouTube) {
        this._ytTracks = tracks;
        if (this._ytApiState === "idle" && window.location.protocol !== "file:") {
          this._ensureYouTubeApi(() => {});
        }

        const nowBanner = document.createElement("div");
        nowBanner.className = "yt-modal-status";
        nowBanner.innerHTML = `
          <div class="yt-now-meta">
            <span class="yt-now-badge" id="yt-modal-badge">♫ Ready</span>
            <div class="yt-now-text">
              <div class="yt-now-title" id="yt-modal-title">Pick a song to play while exploring ♥</div>
              <div class="yt-now-artist" id="yt-modal-artist">Music keeps playing in the corner when you close this window</div>
            </div>
          </div>
          <div class="yt-now-controls">
            <button type="button" class="pixel-btn small" id="yt-modal-prev" title="Previous song">⏮</button>
            <button type="button" class="pixel-btn small" id="yt-modal-next" title="Next song">⏭</button>
            <button type="button" class="pixel-btn small" id="yt-modal-stop" title="Stop background music">■ Stop</button>
          </div>
        `;

        const list = document.createElement("div");
        list.className = "playlist-list yt-playlist-list";

        const badgeEl = nowBanner.querySelector("#yt-modal-badge");
        const titleEl = nowBanner.querySelector("#yt-modal-title");
        const artistEl = nowBanner.querySelector("#yt-modal-artist");
        const prevBtn = nowBanner.querySelector("#yt-modal-prev");
        const nextBtn = nowBanner.querySelector("#yt-modal-next");
        const stopBtn = nowBanner.querySelector("#yt-modal-stop");

        const syncModalUI = () => {
          const active = this._ytActiveIdx;
          const isPlaying = active >= 0 && active < tracks.length;
          if (isPlaying) {
            const t = tracks[active];
            if (badgeEl) badgeEl.textContent = `♪ ${active + 1} / ${tracks.length}`;
            if (titleEl) titleEl.textContent = t.title;
            if (artistEl) {
              artistEl.textContent = `${t.artist}${t.duration ? ` · ${t.duration}` : ""} · Playing in background ♥`;
            }
          } else {
            if (badgeEl) badgeEl.textContent = `♫ ${tracks.length} Songs`;
            if (titleEl) titleEl.textContent = "Choose a song to play ♥";
            if (artistEl) artistEl.textContent = "Keeps playing in a tiny corner player as you walk around!";
          }
          if (stopBtn) stopBtn.style.display = isPlaying ? "inline-block" : "none";

          list.querySelectorAll(".track-row").forEach((row, i) => {
            const isRowActive = i === active;
            row.classList.toggle("playing", isRowActive);
            const btn = row.querySelector(".btn-track-play");
            if (btn) btn.textContent = isRowActive ? "♪ Playing" : "▶ Play";
          });
        };

        this._ytModalSync = syncModalUI;

        prevBtn?.addEventListener("click", () => {
          this.audio.playOpen?.();
          this._playYouTubeTrack(this._ytActiveIdx >= 0 ? this._ytActiveIdx - 1 : tracks.length - 1);
        });
        nextBtn?.addEventListener("click", () => {
          this.audio.playOpen?.();
          this._playYouTubeTrack(this._ytActiveIdx >= 0 ? this._ytActiveIdx + 1 : 0);
        });
        stopBtn?.addEventListener("click", () => {
          this.audio.playOpen?.();
          this.stopBackgroundYouTube();
        });

        tracks.forEach((track, idx) => {
          const row = document.createElement("div");
          row.className = "track-row yt-track-row";
          const num = String(idx + 1).padStart(2, "0");
          const thumbUrl = track.youtubeId
            ? `https://i.ytimg.com/vi/${encodeURIComponent(track.youtubeId)}/mqdefault.jpg`
            : "";
          const watchUrl =
            track.externalUrl || `https://www.youtube.com/watch?v=${encodeURIComponent(track.youtubeId)}`;

          row.innerHTML = `
            <span class="yt-track-num">${num}</span>
            ${
              thumbUrl
                ? `<img class="yt-track-thumb" src="${thumbUrl}" alt="${escapeHtml(track.title)}" loading="lazy" />`
                : ""
            }
            <div class="track-info">
              <div class="track-title">${escapeHtml(track.title)}</div>
              <div class="track-artist">${escapeHtml(track.artist)}${track.duration ? ` · ${escapeHtml(track.duration)}` : ""}</div>
              ${track.note ? `<div class="track-note">${escapeHtml(track.note)}</div>` : ""}
            </div>
            <div class="track-actions">
              <button type="button" class="pixel-btn primary small btn-track-play">▶ Play</button>
              <a class="pixel-btn small" href="${escapeHtml(watchUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;" title="Open on YouTube">↗</a>
            </div>
          `;

          row.addEventListener("click", (e) => {
            if (e.target.closest("a")) return;
            this._playYouTubeTrack(idx);
          });
          const playBtn = row.querySelector(".btn-track-play");
          playBtn?.addEventListener("click", (e) => {
            e.stopPropagation();
            if (this._ytActiveIdx === idx) {
              this.stopBackgroundYouTube();
            } else {
              this._playYouTubeTrack(idx);
            }
          });

          list.appendChild(row);
        });

        this.elModalBody.appendChild(nowBanner);

        if (window.location.protocol === "file:") {
          const tip = document.createElement("div");
          tip.className = "yt-file-tip";
          tip.textContent =
            'Tip: YouTube embeds require a web server (localhost or GitHub Pages/Netlify). If the corner player shows an error on file://, tap "↗" on any song!';
          this.elModalBody.appendChild(tip);
        }

        this.elModalBody.appendChild(list);
        syncModalUI();
        return;
      }

      // Fallback for non-YouTube tracks
      const list = document.createElement("div");
      list.className = "playlist-list";

      const syncRows = (activeIdx) => {
        list.querySelectorAll(".track-row").forEach((row, i) => {
          const isPlaying = i === activeIdx;
          row.classList.toggle("playing", isPlaying);
          const btn = row.querySelector(".btn-track-play");
          if (btn) btn.textContent = isPlaying ? "■ Stop" : "▶ Play";
        });
      };

      tracks.forEach((track, idx) => {
        const row = document.createElement("div");
        row.className = "track-row";
        row.innerHTML = `
          <div class="track-info">
            <div class="track-title">♪ ${escapeHtml(track.title)}</div>
            <div class="track-artist">${escapeHtml(track.artist)} · ${escapeHtml(track.duration || "")}</div>
            <div class="track-note">${escapeHtml(track.note || "")}</div>
          </div>
          <div class="track-actions">
            <button type="button" class="pixel-btn primary small btn-track-play">▶ Play</button>
            ${
              track.externalUrl
                ? `<a class="pixel-btn small" href="${escapeHtml(track.externalUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">${escapeHtml(track.platformLabel || "Open")}</a>`
                : ""
            }
          </div>
        `;
        const playBtn = row.querySelector(".btn-track-play");
        playBtn.addEventListener("click", () => {
          this.audio.togglePlaylistTrack(idx, track, syncRows);
        });
        list.appendChild(row);
      });

      this.elModalBody.appendChild(list);

      if (section.embedUrl) {
        const iframe = document.createElement("iframe");
        iframe.className = "playlist-embed";
        iframe.src = section.embedUrl;
        iframe.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
        iframe.loading = "lazy";
        this.elModalBody.appendChild(iframe);
      }
    }

    _renderSurprise(section) {
      const ul = document.createElement("ul");
      ul.className = "plans-list";
      (section.futurePlans || []).forEach((plan) => {
        const li = document.createElement("li");
        li.innerHTML = `<span>${escapeHtml(plan.icon || "✨")}</span><span>${escapeHtml(plan.text)}</span>`;
        ul.appendChild(li);
      });
      this.elModalBody.appendChild(ul);

      const area = document.createElement("div");
      area.className = "surprise-area";
      const box = section.surpriseBox || {};

      const renderRevealed = () => {
        area.innerHTML = `
          <div class="surprise-revealed">
            <h3>${escapeHtml(box.revealedTitle || "Surprise! ♥")}</h3>
            <p>${escapeHtml(box.revealedMessage || "")}</p>
            ${box.couponCode ? `<div class="coupon-code">CODE: ${escapeHtml(box.couponCode)}</div>` : ""}
          </div>
        `;
      };

      if (this.surpriseRevealed) {
        renderRevealed();
      } else {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pixel-btn gold";
        btn.textContent = box.buttonLabel || "Open Your Surprise 🎁";
        btn.addEventListener("click", () => {
          this.surpriseRevealed = true;
          this.audio.playSurprise();
          this.callbacks.onSurpriseReveal?.();
          renderRevealed();
        });
        area.appendChild(btn);
      }

      this.elModalBody.appendChild(area);
    }

    /** Show dramatic letterbox cutscene UI for the CHRA Stork Delivery (matches Intro & Closing Cutscenes!) */
    showChraCutscene({ onSkip, onContinue } = {}) {
      const wrap = document.getElementById("chra-cutscene-ui");
      const textEl = document.getElementById("chra-cutscene-text");
      const skipBtn = document.getElementById("btn-chra-skip");
      const contBtn = document.getElementById("btn-chra-continue");
      if (!wrap) return;
      this._cancelChraTypewriter();
      if (textEl) {
        textEl.innerHTML = "";
        textEl.classList.remove("fade-in");
      }
      contBtn?.classList.add("hidden");
      skipBtn?.classList.remove("hidden");
      if (skipBtn) skipBtn.onclick = typeof onSkip === "function" ? onSkip : null;
      if (contBtn) contBtn.onclick = typeof onContinue === "function" ? onContinue : null;

      wrap.classList.remove("hidden", "bars-in");
      window.requestAnimationFrame(() => {
        wrap.classList.add("bars-in");
      });
    }

    _cancelChraTypewriter() {
      if (this._chraTypeTimer) {
        window.clearInterval(this._chraTypeTimer);
        this._chraTypeTimer = null;
      }
    }

    setChraCutsceneLine(speaker, text, tone = "sean") {
      const textEl = document.getElementById("chra-cutscene-text");
      if (!textEl) return;
      this._cancelChraTypewriter();

      const safeSpeaker = escapeHtml(speaker);
      const fullText = String(text || "");
      const isGirl = tone === "iza";

      textEl.innerHTML = `<span class="explosion-speaker ${tone}">${safeSpeaker}:</span> "<span class="intro-typed"></span>"`;
      const typedEl = textEl.querySelector(".intro-typed");
      textEl.classList.remove("fade-in");
      void textEl.offsetWidth;
      textEl.classList.add("fade-in");

      let idx = 0;
      let nonSpaceCount = 0;
      this._chraTypeTimer = window.setInterval(() => {
        idx += 1;
        if (typedEl) {
          typedEl.textContent = fullText.slice(0, idx);
        }
        const ch = fullText[idx - 1];
        if (ch && ch !== " ") {
          nonSpaceCount += 1;
          if (nonSpaceCount % 3 === 1) {
            this.audio?.playTypeBlip?.(isGirl);
          }
        }
        if (idx >= fullText.length) {
          this._cancelChraTypewriter();
        }
      }, 32);
    }

    showChraContinueButton() {
      const contBtn = document.getElementById("btn-chra-continue");
      contBtn?.classList.remove("hidden");
    }

    hideChraCutscene() {
      this._cancelChraTypewriter();
      const wrap = document.getElementById("chra-cutscene-ui");
      const textEl = document.getElementById("chra-cutscene-text");
      const skipBtn = document.getElementById("btn-chra-skip");
      const contBtn = document.getElementById("btn-chra-continue");
      skipBtn?.classList.add("hidden");
      contBtn?.classList.add("hidden");
      if (textEl) {
        textEl.innerHTML = "";
        textEl.classList.remove("fade-in");
      }
      if (!wrap) return;
      wrap.classList.remove("bars-in");
      window.setTimeout(() => {
        if (!wrap.classList.contains("bars-in")) {
          wrap.classList.add("hidden");
        }
      }, 380);
    }

    _cancelChraBreath() {
      if (this._chraBreathTimer) {
        window.clearInterval(this._chraBreathTimer);
        this._chraBreathTimer = null;
      }
    }

    _cancelChraLetterWrite() {
      if (this._chraLetterRaf) {
        window.cancelAnimationFrame(this._chraLetterRaf);
        this._chraLetterRaf = null;
      }
      if (this._chraLetterTimer) {
        window.clearTimeout(this._chraLetterTimer);
        this._chraLetterTimer = null;
      }
    }

    /** Interactive 3-Step Pixel Envelope Modal: Break Seal -> Flap Opens -> Pull Out Clean Letter */
    openChraMailModal({
      countdownInfo,
      alreadyOpened = false,
      luckyCharmActive = false,
      onSealBroken,
      onLetterPulled,
      onToggleCharm,
      onFinaleHug,
    } = {}) {
      if (this.modalOpen) return;
      this._cancelChraLetterWrite();
      const cfg = (this.content && this.content.chraExam) || {};
      this.modalOpen = true;
      this.elModalIcon.textContent = "✉";
      this.elModalTitle.textContent = cfg.letterTitle || "A Letter for You";
      this.elModalBody.innerHTML = "";

      const stageWrap = document.createElement("div");
      stageWrap.className = "chra-mail-stage";

      const envelopeScene = document.createElement("div");
      envelopeScene.className = "chra-envelope-scene";

      const hintEl = document.createElement("p");
      hintEl.className = "chra-mail-hint";
      hintEl.textContent = "Tap the wax seal to open";

      const env = document.createElement("div");
      env.className = "chra-px-envelope state-sealed";
      env.innerHTML = `
        <div class="px-env-pocket"></div>
        <button type="button" class="px-env-paper" aria-label="Pull out letter">
          <span class="px-paper-line w45"></span>
          <span class="px-paper-line w90"></span>
          <span class="px-paper-line w78"></span>
          <span class="px-paper-line w60"></span>
        </button>
        <div class="px-env-front" aria-hidden="true">
          <svg viewBox="0 0 170 108" preserveAspectRatio="none" shape-rendering="crispEdges">
            <!-- Left side fold -->
            <polygon points="0,0 85,58 0,108" fill="#efd8b8" />
            <!-- Right side fold -->
            <polygon points="170,0 85,58 170,108" fill="#e8cdA8" />
            <!-- Bottom triangle fold -->
            <polygon points="0,108 85,50 170,108" fill="#f7e7cf" />
            <!-- Pixel crease lines -->
            <line x1="0" y1="108" x2="85" y2="50" stroke="#b38862" stroke-width="2" />
            <line x1="170" y1="108" x2="85" y2="50" stroke="#b38862" stroke-width="2" />
            <line x1="0" y1="0" x2="66" y2="46" stroke="#c59b74" stroke-width="1.5" />
            <line x1="170" y1="0" x2="104" y2="46" stroke="#c59b74" stroke-width="1.5" />
          </svg>
        </div>
        <div class="px-env-flap" aria-hidden="true">
          <svg viewBox="0 0 170 64" preserveAspectRatio="none" shape-rendering="crispEdges">
            <!-- Soft shadow beneath closed flap -->
            <polygon points="2,2 168,2 85,63" fill="#c9a17a" />
            <!-- Main cream top triangular flap -->
            <polygon points="0,0 170,0 85,59" fill="#fbf0de" />
            <!-- Pixel edge outline along V of flap -->
            <polyline points="0,0 85,59 170,0" fill="none" stroke="#8a5a3c" stroke-width="2.5" />
          </svg>
        </div>
        <button type="button" class="px-wax-seal" aria-label="Break wax seal">
          <svg class="px-seal-svg px-seal-left" viewBox="0 0 24 24" shape-rendering="crispEdges">
            <rect x="6" y="2" width="6" height="2" fill="#8f1d32" />
            <rect x="4" y="4" width="8" height="2" fill="#b82542" />
            <rect x="2" y="6" width="10" height="12" fill="#c92b49" />
            <rect x="4" y="18" width="8" height="2" fill="#9e1f37" />
            <rect x="6" y="20" width="6" height="2" fill="#731426" />
            <rect x="4" y="6" width="8" height="2" fill="#e64966" />
            <rect x="4" y="8" width="2" height="6" fill="#e64966" />
            <!-- Left half of embossed pixel heart -->
            <rect x="8" y="9" width="2" height="2" fill="#f5a3b5" />
            <rect x="7" y="10" width="5" height="3" fill="#f5a3b5" />
            <rect x="9" y="13" width="3" height="2" fill="#f5a3b5" />
            <rect x="11" y="15" width="1" height="1" fill="#f5a3b5" />
          </svg>
          <svg class="px-seal-svg px-seal-right" viewBox="0 0 24 24" shape-rendering="crispEdges">
            <rect x="12" y="2" width="6" height="2" fill="#8f1d32" />
            <rect x="12" y="4" width="8" height="2" fill="#b82542" />
            <rect x="12" y="6" width="10" height="12" fill="#b82542" />
            <rect x="12" y="18" width="8" height="2" fill="#8f1d32" />
            <rect x="12" y="20" width="6" height="2" fill="#731426" />
            <rect x="12" y="6" width="6" height="2" fill="#d93856" />
            <!-- Right half of embossed pixel heart -->
            <rect x="14" y="9" width="2" height="2" fill="#f5a3b5" />
            <rect x="12" y="10" width="5" height="3" fill="#f5a3b5" />
            <rect x="12" y="13" width="3" height="2" fill="#f5a3b5" />
            <rect x="12" y="15" width="1" height="1" fill="#f5a3b5" />
          </svg>
          <span class="px-seal-crack" aria-hidden="true"></span>
        </button>
      `;

      envelopeScene.appendChild(env);
      envelopeScene.appendChild(hintEl);
      stageWrap.appendChild(envelopeScene);

      // Stage 3: Clean, genuine cream letter paper with smooth line-by-line handwriting transition
      const letterCard = document.createElement("div");
      letterCard.className = "chra-letter-card hidden";

      const salutationText = cfg.letterSalutation !== undefined ? String(cfg.letterSalutation) : "Dear Baby,";
      const bodyParagraphs = Array.isArray(cfg.letterBody)
        ? cfg.letterBody.map((p) => String(p))
        : [String(cfg.letterBody || "You've got this.")];
      const signLines = String(cfg.letterSignOff || "— Sean").split("\n");

      letterCard.innerHTML = `
        <div class="chra-letter-frame">
          ${salutationText ? `<h3 class="chra-letter-salutation chra-fade-block">${escapeHtml(salutationText)}</h3>` : ""}
          <div class="chra-letter-body">
            ${bodyParagraphs.map((p) => `<p class="chra-fade-block">${escapeHtml(p)}</p>`).join("")}
          </div>
          <p class="chra-letter-sign chra-fade-block">${signLines.map((l) => `<span class="chra-sign-line">${escapeHtml(l)}</span>`).join("")}</p>
          <div class="chra-letter-actions chra-fade-block">
            <button type="button" class="pixel-btn chra-charm-btn${luckyCharmActive ? " active" : ""}">
              ${luckyCharmActive ? "Lucky Charm On" : "Wear Lucky Charm"}
            </button>
            <button type="button" class="pixel-btn gold chra-finale-btn">
              ${escapeHtml(cfg.finaleButtonLabel || "I got this ♥")}
            </button>
          </div>
        </div>
      `;
      stageWrap.appendChild(letterCard);
      this.elModalBody.appendChild(stageWrap);

      const sealBtn = env.querySelector(".px-wax-seal");
      const peekBtn = env.querySelector(".px-env-paper");
      const charmBtn = letterCard.querySelector(".chra-charm-btn");
      const finaleBtn = letterCard.querySelector(".chra-finale-btn");
      const fadeBlocks = Array.from(letterCard.querySelectorAll(".chra-fade-block"));

      let isFadingIn = false;

      const revealAllImmediately = () => {
        this._cancelChraLetterWrite();
        isFadingIn = false;
        fadeBlocks.forEach((el) => {
          el.classList.remove("fade-pending");
          el.classList.add("fade-shown");
        });
      };

      const startSoftParagraphFadeIn = () => {
        this._cancelChraLetterWrite();
        isFadingIn = true;
        fadeBlocks.forEach((el) => {
          el.classList.remove("fade-shown");
          el.classList.add("fade-pending");
        });

        let idx = 0;
        const showNext = () => {
          if (!this.modalOpen || !isFadingIn) {
            this._cancelChraLetterWrite();
            return;
          }
          if (idx >= fadeBlocks.length) {
            isFadingIn = false;
            return;
          }
          const el = fadeBlocks[idx];
          el.classList.remove("fade-pending");
          el.classList.add("fade-shown");
          idx += 1;
          if (idx < fadeBlocks.length) {
            this._chraLetterTimer = window.setTimeout(showNext, 340);
          } else {
            isFadingIn = false;
          }
        };

        this._chraLetterTimer = window.setTimeout(showNext, 140);
      };

      // Tapping the paper while paragraphs are fading in shows all remaining paragraphs immediately
      letterCard.addEventListener("click", (e) => {
        if (!isFadingIn) return;
        if (e.target.closest("button")) return;
        revealAllImmediately();
      });

      let step = alreadyOpened ? "letter" : "sealed";
      if (alreadyOpened) {
        envelopeScene.classList.add("hidden");
        letterCard.classList.remove("hidden");
        letterCard.classList.add("chra-letter-enter");
        revealAllImmediately();
      }

      // Step 1: Natural crack -> seal pops apart -> flap smoothly opens & letter peeks out
      sealBtn.addEventListener("click", () => {
        if (step !== "sealed") return;
        step = "cracking";
        this.audio.playWaxCrack?.();
        env.classList.add("seal-cracking");
        onSealBroken?.();
        window.setTimeout(() => {
          env.classList.add("seal-broken");
        }, 160);
        window.setTimeout(() => {
          step = "opened";
          env.classList.remove("state-sealed");
          env.classList.add("state-opened");
          hintEl.textContent = "Tap the paper to pull it out";
        }, 520);
      });

      // Step 2: Tap peeking paper -> slides smoothly out of the envelope -> quiet soft paragraph fade-in
      peekBtn.addEventListener("click", () => {
        if (step !== "opened") return;
        step = "pulling";
        this.audio.playPaperSlide?.();
        env.classList.add("state-pulled");
        onLetterPulled?.();
        window.setTimeout(() => {
          step = "letter";
          envelopeScene.classList.add("hidden");
          letterCard.classList.remove("hidden");
          letterCard.classList.add("chra-letter-enter");
          startSoftParagraphFadeIn();
        }, 480);
      });

      charmBtn.addEventListener("click", () => {
        const nowActive = onToggleCharm ? onToggleCharm() : !charmBtn.classList.contains("active");
        charmBtn.classList.toggle("active", Boolean(nowActive));
        charmBtn.textContent = nowActive ? "Lucky Charm On" : "Wear Lucky Charm";
      });

      finaleBtn.addEventListener("click", () => {
        this._cancelChraLetterWrite();
        this.closeModal();
        onFinaleHug?.();
      });

      this.elModalBackdrop.classList.remove("hidden");
      this.audio.playOpen?.();
    }

    /** Cozy Pixel Corkboard Bulletin Modal ("X Days before CHRA EXAM", Pinned Notes & Simple Breathing Break) */
    openChraStickyNoteModal({ countdownInfo, specialNote, initialNote, onNextNote, onBreathStart } = {}) {
      if (this.modalOpen) return;
      this._cancelChraBreath();
      this.modalOpen = true;
      this.elModalIcon.textContent = "";
      this.elModalTitle.textContent = "Bulletin Board";
      this.elModalBody.innerHTML = "";

      const cd = countdownInfo || { fullText: "2 Days before CHRA EXAM" };
      const wrap = document.createElement("div");
      wrap.className = "chra-corkboard";

      const specialHtml = specialNote
        ? `
          <div class="chra-special-card">
            <span class="chra-pin pin-gold" aria-hidden="true"></span>
            <div class="chra-special-label">${escapeHtml(specialNote.label || "")}</div>
            <p class="chra-special-text">${escapeHtml(specialNote.text || "")}</p>
          </div>
        `
        : "";

      wrap.innerHTML = `
        <div class="chra-cork-inner">
          <div class="chra-countdown-slip">
            <span class="chra-pin pin-red" aria-hidden="true"></span>
            <div class="chra-cb-big">${escapeHtml(cd.fullText || "2 Days before CHRA EXAM")}</div>
          </div>
          ${specialHtml}
          <div class="chra-notes-pane">
            <div class="chra-sticky-note note-yellow">
              <span class="chra-pin pin-red" aria-hidden="true"></span>
              <p class="chra-sticky-text">${escapeHtml(initialNote || "You got this, baby.")}</p>
              <span class="chra-sticky-from">— Sean</span>
            </div>
            <div class="chra-sticky-actions">
              <button type="button" class="pixel-btn primary chra-next-note-btn">Next Note</button>
              <button type="button" class="pixel-btn chra-breath-open-btn">Breathe</button>
            </div>
          </div>
          <div class="chra-breath-pane hidden">
            <div class="chra-breath-card">
              <div class="chra-breath-ring" aria-live="polite">
                <div class="chra-breath-orb"></div>
                <div class="chra-breath-center">
                  <div class="chra-breath-phase">Breathe in</div>
                  <div class="chra-breath-count">4</div>
                </div>
              </div>
            </div>
            <div class="chra-sticky-actions">
              <button type="button" class="pixel-btn chra-breath-back-btn">Back</button>
            </div>
          </div>
        </div>
      `;
      this.elModalBody.appendChild(wrap);

      const notesPane = wrap.querySelector(".chra-notes-pane");
      const breathPane = wrap.querySelector(".chra-breath-pane");
      const noteEl = wrap.querySelector(".chra-sticky-note");
      const textEl = wrap.querySelector(".chra-sticky-text");
      const nextBtn = wrap.querySelector(".chra-next-note-btn");
      const breathOpenBtn = wrap.querySelector(".chra-breath-open-btn");
      const breathBackBtn = wrap.querySelector(".chra-breath-back-btn");
      const breathOrb = wrap.querySelector(".chra-breath-orb");
      const breathPhaseEl = wrap.querySelector(".chra-breath-phase");
      const breathCountEl = wrap.querySelector(".chra-breath-count");

      const noteColors = ["note-yellow", "note-pink", "note-mint"];
      let colorIdx = 0;

      nextBtn.addEventListener("click", () => {
        this.audio.playPaperSlide?.();
        const nextText = onNextNote ? onNextNote() : initialNote;
        colorIdx = (colorIdx + 1) % noteColors.length;
        noteEl.classList.remove("pop", "note-yellow", "note-pink", "note-mint");
        void noteEl.offsetWidth;
        noteEl.classList.add(noteColors[colorIdx], "pop");
        textEl.textContent = nextText;
      });

      const startBreathing = () => {
        this._cancelChraBreath();
        const phases = [
          { label: "Breathe in", cls: "phase-inhale", sec: 4 },
          { label: "Hold", cls: "phase-hold", sec: 4 },
          { label: "Breathe out", cls: "phase-exhale", sec: 4 },
        ];
        let pIdx = 0;
        let secLeft = phases[0].sec;

        const applyPhase = () => {
          const ph = phases[pIdx];
          if (breathPhaseEl) breathPhaseEl.textContent = ph.label;
          if (breathCountEl) breathCountEl.textContent = String(secLeft);
          if (breathOrb) {
            breathOrb.classList.remove("phase-inhale", "phase-hold", "phase-exhale");
            void breathOrb.offsetWidth;
            breathOrb.classList.add(ph.cls);
          }
        };

        applyPhase();
        this.audio.playParachuteChime?.();
        this._chraBreathTimer = window.setInterval(() => {
          if (!this.modalOpen) {
            this._cancelChraBreath();
            return;
          }
          secLeft -= 1;
          if (secLeft <= 0) {
            pIdx = (pIdx + 1) % phases.length;
            secLeft = phases[pIdx].sec;
            applyPhase();
            if (pIdx === 0) this.audio.playParachuteChime?.();
          } else if (breathCountEl) {
            breathCountEl.textContent = String(secLeft);
          }
        }, 1000);
      };

      breathOpenBtn.addEventListener("click", () => {
        notesPane.classList.add("hidden");
        breathPane.classList.remove("hidden");
        onBreathStart?.();
        startBreathing();
      });

      breathBackBtn.addEventListener("click", () => {
        this._cancelChraBreath();
        breathPane.classList.add("hidden");
        notesPane.classList.remove("hidden");
        this.audio.playOpen?.();
      });

      this.elModalBackdrop.classList.remove("hidden");
      this.audio.playOpen?.();
    }
  }

  PW.UIManager = UIManager;
})(window.PixelWorld);
