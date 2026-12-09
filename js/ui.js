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

      // DOM References
      this.elIntro = document.getElementById("intro-overlay");
      this.elIntroTitle = document.getElementById("intro-title");
      this.elIntroDate = document.getElementById("intro-date");
      this.elIntroTagline = document.getElementById("intro-tagline");
      this.elBtnStart = document.getElementById("btn-start");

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
      const her = this.content.herName || "My Love";
      if (this.elIntroTitle) this.elIntroTitle.textContent = `For ${her} ♥`;
      if (this.elHudTitle) this.elHudTitle.textContent = `FOR ${her.toUpperCase()}`;
      if (this.elIntroDate) this.elIntroDate.textContent = this.content.specialDate || "";
      if (this.elIntroTagline) this.elIntroTagline.textContent = this.content.introTagline || "";
      if (this.elBtnStart && this.content.introStartLabel) {
        this.elBtnStart.textContent = this.content.introStartLabel;
      }
      document.title = `For ${her} ♥ — Our Pixel World`;
    }

    _bindEvents() {
      this.elBtnStart?.addEventListener("click", () => {
        this.hideIntro();
        this.callbacks.onStart?.();
      });

      this.elBtnHug?.addEventListener("click", () => this.callbacks.onHug?.());
      this.elBtnKiss?.addEventListener("click", () => this.callbacks.onKiss?.());
      this.elBtnGetDown?.addEventListener("click", () => this.callbacks.onGetDown?.());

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

    /** Update visibility of the Hug / Kiss / Get Down floating menu */
    updateCouplePrompt({ showProximity, isCarrying, isInteracting, nearSection }) {
      if (!this.elCoupleMenu) return;

      if (this.modalOpen || this.introVisible || isInteracting) {
        this.elCoupleMenu.classList.add("hidden");
        return;
      }

      if (isCarrying) {
        this.elCoupleMenu.classList.remove("hidden");
        this.elCoupleLabel.textContent = "Piggyback Ride! Walk around or hop down:";
        this.elBtnHug.style.display = "none";
        this.elBtnKiss.style.display = "none";
        this.elBtnGetDown.style.display = "inline-block";
        if (this.elTouchActionLabel) this.elTouchActionLabel.textContent = "DOWN";
      } else if (showProximity) {
        this.elCoupleMenu.classList.remove("hidden");
        this.elCoupleLabel.textContent = "Press E / tap ♥ to interact";
        this.elBtnHug.style.display = "inline-block";
        this.elBtnKiss.style.display = "inline-block";
        this.elBtnGetDown.style.display = "none";
        if (this.elTouchActionLabel) this.elTouchActionLabel.textContent = nearSection ? "OPEN" : "LOVE";
      } else {
        this.elCoupleMenu.classList.add("hidden");
        if (this.elTouchActionLabel) this.elTouchActionLabel.textContent = nearSection ? "OPEN" : "ACT";
      }
    }

    /** Open the styled modal for a visited world section */
    openSectionModal(section) {
      if (!section || !this.elModalBackdrop) return;
      this.modalOpen = true;
      this.elModalIcon.textContent = section.icon || "♥";
      this.elModalTitle.textContent = section.title || "";
      this.elModalBody.innerHTML = "";

      if (section.intro) {
        const p = document.createElement("p");
        p.className = "modal-intro";
        p.textContent = section.intro;
        this.elModalBody.appendChild(p);
      }

      switch (section.theme) {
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
      this.modalOpen = false;
      this.elModalBackdrop?.classList.add("hidden");
      this.audio.stopPlaylistTrack();
      this.callbacks.onModalToggle?.(false);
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
      const grid = document.createElement("div");
      grid.className = "gallery-grid";
      (section.photos || []).forEach((photo) => {
        const frame = document.createElement("figure");
        frame.className = "photo-frame";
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
