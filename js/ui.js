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
      this.elMinimapFill = document.getElementById("minimap-fill");
      this.elMinimapNodes = document.getElementById("minimap-nodes");
      this.elMinimapPlayer = document.getElementById("minimap-player");

      this.elBtnSwitch = document.getElementById("btn-switch-char");
      this.elBtnTime = document.getElementById("btn-time");
      this.elBtnMute = document.getElementById("btn-mute");
      this.elBanner = document.getElementById("status-banner");

      this.elCoupleMenu = document.getElementById("couple-menu");
      this.elCoupleLabel = document.getElementById("couple-menu-label");
      this.elBtnHug = document.getElementById("btn-hug");
      this.elBtnKiss = document.getElementById("btn-kiss");
      this.elBtnGetDown = document.getElementById("btn-get-down");
      this.elBtnSit = document.getElementById("btn-sit");
      this.elBtnCallPartner = document.getElementById("btn-call-partner");
      this.elBtnBenchChat = document.getElementById("btn-bench-chat");
      this.elBtnStandUp = document.getElementById("btn-stand-up");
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

      this._hydrateIntro();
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
      document.title = `${heading} — Our Pixel World`;
      this._renderQuizStep(false);
    }

    _renderQuizStep(animate = true) {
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
          window.setTimeout(() => this.elQuizInput?.focus(), 60);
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
        this.audio.playOpen();
        this.quizStepIdx += 1;
        this._renderQuizStep(true);
      } else {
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

      if (this.celebration) {
        this.celebration.play({
          onMidFade: () => {
            // Smoothly fade the intro card & backdrop while radial flowers/hearts cover the screen
            this.elIntro?.classList.add("fading-card");
            window.setTimeout(() => {
              this.elIntro?.classList.add("hidden");
            }, 350);
          },
          onComplete: () => {
            this.hideIntro();
            this.callbacks.onStart?.();
          },
        });
      } else {
        this.hideIntro();
        this.callbacks.onStart?.();
      }
    }

    _bindEvents() {
      this.elQuizForm?.addEventListener("submit", (e) => this._handleQuizSubmit(e));
      this.elQuizInput?.addEventListener("input", () => {
        if (this.elQuizError && this.elQuizError.textContent) {
          this.elQuizError.textContent = "";
        }
      });

      this.elBtnHug?.addEventListener("click", () => this.callbacks.onHug?.());
      this.elBtnKiss?.addEventListener("click", () => this.callbacks.onKiss?.());
      this.elBtnGetDown?.addEventListener("click", () => this.callbacks.onGetDown?.());
      this.elBtnSit?.addEventListener("click", () => this.callbacks.onSitBench?.());
      this.elBtnCallPartner?.addEventListener("click", () => this.callbacks.onCallPartnerBench?.());
      this.elBtnBenchChat?.addEventListener("click", () => this.callbacks.onBenchChat?.());
      this.elBtnStandUp?.addEventListener("click", () => this.callbacks.onStandUp?.());
      this.elCoupleMenu?.addEventListener("pointerdown", () => this._wakeCoupleMenu());
      this.elCoupleMenu?.addEventListener("mouseenter", () => this._wakeCoupleMenu());

      this.elBtnSwitch?.addEventListener("click", () => this.callbacks.onSwitchChar?.());
      this.elBtnTime?.addEventListener("click", () => this.callbacks.onCycleTime?.());

      this.elBtnMute?.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.updateMuteButton(muted);
      });

      this.elBtnCloseModal?.addEventListener("click", () => this.closeModal());
      this.elModalBackdrop?.addEventListener("click", (e) => {
        if (e.target === this.elModalBackdrop) this.closeModal();
      });

      this.elBtnResume?.addEventListener("click", () => this.callbacks.onResume?.());

      this.elBtnDismissRotate?.addEventListener("click", () => {
        this.elRotateHint?.classList.add("dismissed");
      });
    }

    hideIntro() {
      this.introVisible = false;
      this.elIntro?.classList.add("hidden");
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

    /** Update visibility of the Hug / Kiss / Get Down / Bench floating menu */
    updateCouplePrompt({
      showProximity,
      isCarrying,
      isInteracting,
      nearSection,
      nearBench,
      activeSitting,
      bothSitting,
      partnerName,
      partnerWalkingToBench,
    }) {
      if (!this.elCoupleMenu) return;

      const setVis = (el, show) => {
        if (el) el.style.display = show ? "inline-block" : "none";
      };

      if (this.modalOpen || this.introVisible || isInteracting) {
        this.elCoupleMenu.classList.add("hidden");
        this.elCoupleMenu.classList.remove("faded");
        this.lastCoupleMenuKey = "hidden";
        if (this.coupleMenuFadeTimer) window.clearTimeout(this.coupleMenuFadeTimer);
        return;
      }

      // Reset all buttons hidden first
      setVis(this.elBtnHug, false);
      setVis(this.elBtnKiss, false);
      setVis(this.elBtnGetDown, false);
      setVis(this.elBtnSit, false);
      setVis(this.elBtnCallPartner, false);
      setVis(this.elBtnBenchChat, false);
      setVis(this.elBtnStandUp, false);

      let nextKey = "hidden";

      if (isCarrying) {
        nextKey = "carrying";
        this.elCoupleMenu.classList.remove("hidden");
        this.elCoupleLabel.textContent = "Piggyback Ride! Walk around or hop down:";
        setVis(this.elBtnGetDown, true);
        if (this.elTouchActionLabel) this.elTouchActionLabel.textContent = "DOWN";
      } else if (bothSitting) {
        nextKey = "bothSitting";
        this.elCoupleMenu.classList.remove("hidden");
        this.elCoupleLabel.textContent = "Sitting together on our bench ♥";
        setVis(this.elBtnBenchChat, true);
        setVis(this.elBtnStandUp, true);
        if (this.elTouchActionLabel) this.elTouchActionLabel.textContent = "CHAT";
      } else if (activeSitting) {
        nextKey = partnerWalkingToBench ? "sittingCalling" : "activeSitting";
        this.elCoupleMenu.classList.remove("hidden");
        this.elCoupleLabel.textContent = partnerWalkingToBench
          ? `${partnerName} is walking over ♥`
          : "Cozy bench! Call your partner over:";
        if (!partnerWalkingToBench && this.elBtnCallPartner) {
          this.elBtnCallPartner.textContent = `♥ Call ${partnerName} Over`;
          setVis(this.elBtnCallPartner, true);
        }
        setVis(this.elBtnStandUp, true);
        if (this.elTouchActionLabel) this.elTouchActionLabel.textContent = "UP";
      } else if (showProximity || nearBench) {
        nextKey = `${showProximity ? "prox" : ""}_${nearBench ? "bench" : ""}`;
        this.elCoupleMenu.classList.remove("hidden");
        this.elCoupleLabel.textContent = nearBench && !showProximity
          ? "Press E / tap ♥ to sit on the bench"
          : "Press E / tap ♥ to interact";
        setVis(this.elBtnHug, showProximity);
        setVis(this.elBtnKiss, showProximity);
        setVis(this.elBtnSit, nearBench);
        if (this.elTouchActionLabel) {
          this.elTouchActionLabel.textContent = nearSection ? "OPEN" : nearBench ? "SIT" : "LOVE";
        }
      } else {
        this.elCoupleMenu.classList.add("hidden");
        this.elCoupleMenu.classList.remove("faded");
        if (this.coupleMenuFadeTimer) window.clearTimeout(this.coupleMenuFadeTimer);
        if (this.elTouchActionLabel) this.elTouchActionLabel.textContent = nearSection ? "OPEN" : "ACT";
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
      this.modalOpen = false;
      this.elModalBackdrop?.classList.add("hidden");
      this.audio.stopPlaylistTrack();
      this._clearQuoteTimers();
      this.quoteAnimating = false;
      this.callbacks.onModalToggle?.(false);
    }

    _closePhotoLightbox() {
      if (this._photoLightbox) {
        this._photoLightbox.remove();
        this._photoLightbox = null;
      }
    }

    _openPhotoLightbox(photos, startIdx) {
      this._closePhotoLightbox();
      const validPhotos = (photos || []).filter((p) => p && p.src);
      if (!validPhotos.length) return;
      let idx = Math.max(0, Math.min(validPhotos.length - 1, startIdx));

      const overlay = document.createElement("div");
      overlay.className = "photo-lightbox";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");

      overlay.innerHTML = `
        <div class="photo-lightbox-card">
          <button type="button" class="pixel-btn small photo-lightbox-close" aria-label="Close photo">✕</button>
          <div class="photo-lightbox-stage">
            <button type="button" class="photo-lightbox-nav prev" aria-label="Previous photo">◀</button>
            <img class="photo-lightbox-img" src="" alt="" />
            <button type="button" class="photo-lightbox-nav next" aria-label="Next photo">▶</button>
          </div>
          <div class="photo-lightbox-info">
            <div class="photo-lightbox-head">
              <span class="photo-lightbox-title"></span>
              <span class="photo-lightbox-count"></span>
            </div>
            <p class="photo-lightbox-caption"></p>
          </div>
        </div>
      `;

      const imgEl = overlay.querySelector(".photo-lightbox-img");
      const titleEl = overlay.querySelector(".photo-lightbox-title");
      const countEl = overlay.querySelector(".photo-lightbox-count");
      const capEl = overlay.querySelector(".photo-lightbox-caption");

      const show = (nextIdx) => {
        idx = (nextIdx + validPhotos.length) % validPhotos.length;
        const p = validPhotos[idx];
        imgEl.src = p.src;
        imgEl.alt = p.title || "Photo";
        titleEl.textContent = p.title || "";
        countEl.textContent = `${idx + 1} / ${validPhotos.length}`;
        capEl.textContent = p.caption || "";
      };

      overlay.querySelector(".photo-lightbox-close").addEventListener("click", () => {
        this.audio.playOpen();
        this._closePhotoLightbox();
      });
      overlay.querySelector(".photo-lightbox-nav.prev").addEventListener("click", (e) => {
        e.stopPropagation();
        this.audio.playOpen();
        show(idx - 1);
      });
      overlay.querySelector(".photo-lightbox-nav.next").addEventListener("click", (e) => {
        e.stopPropagation();
        this.audio.playOpen();
        show(idx + 1);
      });
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
          this.audio.playOpen();
          this._closePhotoLightbox();
        }
      });

      show(idx);
      document.body.appendChild(overlay);
      this._photoLightbox = overlay;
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
      this.quoteAnimating = false;

      const wrap = document.createElement("div");
      wrap.className = "quotes-jar-wrap";

      // Header prompt: "Pick one ♥"
      const heading = document.createElement("div");
      heading.className = "quotes-pick-title";
      heading.textContent = section.intro || "Pick one ♥";

      const sub = document.createElement("p");
      sub.className = "quotes-pick-sub";
      sub.textContent = section.jarHint || "Click any folded paper in the jar to open a random quote!";

      // Interactive Pixel Jar Stage with clickable folded papers inside
      const stage = document.createElement("div");
      stage.className = "quotes-jar-stage";

      const jarSprite = document.createElement("div");
      jarSprite.className = "quotes-jar-sprite frame-0";
      jarSprite.setAttribute("role", "button");
      jarSprite.setAttribute("tabindex", "0");
      jarSprite.setAttribute("aria-label", "Quotes jar — click to pick a random paper");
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
      quoteCard.innerHTML = `<p class="quote-placeholder">✨ Tap a paper in the jar to unfold a quote for you ♥</p>`;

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
      const photos = section.photos || [];
      const grid = document.createElement("div");
      grid.className = "gallery-grid";
      photos.forEach((photo, idx) => {
        const frame = document.createElement("figure");
        frame.className = photo.src ? "photo-frame has-photo" : "photo-frame";
        frame.style.margin = "0";

        const [c1, c2] = photo.placeholderGradient || ["#ffcad4", "#f4acb7"];
        const visualHtml = photo.src
          ? `<img src="${escapeHtml(photo.src)}" alt="${escapeHtml(photo.title)}" loading="lazy" />`
          : `<span aria-hidden="true">${escapeHtml(photo.placeholderEmoji || "📷")}</span>`;

        frame.innerHTML = `
          <div class="photo-visual" style="background: linear-gradient(135deg, ${c1}, ${c2});">
            ${visualHtml}
          </div>
          <div class="photo-meta">
            <span class="photo-title">${escapeHtml(photo.title)}</span>
            <span class="photo-date">${escapeHtml(photo.date)}</span>
          </div>
          <p class="photo-caption">${escapeHtml(photo.caption)}</p>
        `;

        if (photo.src) {
          frame.setAttribute("role", "button");
          frame.setAttribute("tabindex", "0");
          frame.setAttribute("aria-label", `View ${photo.title} full size`);
          const open = () => {
            this.audio.playOpen();
            this._openPhotoLightbox(photos, idx);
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
      this.elModalBody.appendChild(grid);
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
        const paragraphs = (letter.body || [])
          .map((line) => `<p>${escapeHtml(line)}</p>`)
          .join("");
        paper.innerHTML = `
          <h3>💌 ${escapeHtml(letter.title)}</h3>
          ${paragraphs}
          <div class="letter-signoff">${escapeHtml(letter.signOff || "")}</div>
        `;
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

    _renderPlaylist(section) {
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

      (section.tracks || []).forEach((track, idx) => {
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
  }

  PW.UIManager = UIManager;
})(window.PixelWorld);
