/**
 * ============================================================================
 *  NOTIFY.JS — Rate-Limit-Safe Discord Webhook Notifications
 * ============================================================================
 *  Sends clean, cozy Discord embeds when she opens the site, answers the
 *  3 intro questions, and interacts with landmarks/activities in the world.
 *  - Automatically skips localhost / file:// unless notifyOnLocalhost is true.
 *  - Deduplicates per session and applies cooldowns + a send queue so Discord
 *    rate limits are never hit and gameplay never lags.
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const SESSION_PREFIX = "pixelLoveWorld_notify_";
  const VISIT_COUNT_KEY = "pixelLoveWorld_visitCount";
  const LAST_ACTIVE_KEY = "pixelLoveWorld_lastActiveTs";
  const DEVICE_ID_KEY = "pixelLoveWorld_deviceId";
  const VISIT_WINDOW_MS = 30 * 60 * 1000; // 30 minutes of inactivity counts as a new visit!

  function formatOrdinal(n) {
    const num = Math.max(1, Math.floor(n || 1));
    const mod100 = num % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${num}th`;
    const mod10 = num % 10;
    if (mod10 === 1) return `${num}st`;
    if (mod10 === 2) return `${num}nd`;
    if (mod10 === 3) return `${num}rd`;
    return `${num}th`;
  }

  class DiscordNotifier {
    constructor(content) {
      const cfg = (content && content.notifications) || {};
      this.webhookUrl = String(cfg.webhookUrl || "")
        .trim()
        .replace(/^https:\/\/discordapp\.com\//i, "https://discord.com/");
      this.notifyOnLocalhost = Boolean(cfg.notifyOnLocalhost);
      this.herName = (content && content.herName) || "Iza";
      this.enabled = this._computeEnabled();

      this._cooldowns = new Map();
      this._onceSent = new Set();
      this._queue = [];
      this._draining = false;
      this._lastSendTs = 0;
      this.visitCount = this._readVisitCount();
      this.deviceId = this._getOrCreateDeviceId();
      this._bindReturnListener();
    }

    _getOrCreateDeviceId() {
      try {
        const existing = window.localStorage.getItem(DEVICE_ID_KEY);
        if (existing && /^DEV-[A-Z0-9]{4,8}$/.test(existing)) {
          return existing;
        }
      } catch (_) {}

      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let code = "";
      try {
        const buf = new Uint8Array(4);
        window.crypto.getRandomValues(buf);
        for (let i = 0; i < 4; i++) {
          code += chars[buf[i] % chars.length];
        }
      } catch (_) {
        for (let i = 0; i < 4; i++) {
          code += chars[Math.floor(Math.random() * chars.length)];
        }
      }
      const id = `DEV-${code}`;
      try {
        window.localStorage.setItem(DEVICE_ID_KEY, id);
      } catch (_) {}
      return id;
    }

    _readLastActiveTs() {
      try {
        const raw = parseInt(window.localStorage.getItem(LAST_ACTIVE_KEY) || "0", 10);
        return Number.isFinite(raw) && raw > 0 ? raw : 0;
      } catch (_) {
        return 0;
      }
    }

    _touchLastActive() {
      try {
        window.localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
      } catch (_) {}
    }

    _bindReturnListener() {
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          this._touchLastActive();
          return;
        }
        // She brought an already-open tab back to the foreground — if >= 30 mins passed, log a return visit!
        const lastTs = this._readLastActiveTs();
        if (lastTs > 0 && Date.now() - lastTs >= VISIT_WINDOW_MS) {
          const count = this._bumpVisitCount();
          this._touchLastActive();
          this.notify(
            "visit",
            `${this.herName} returned to Pixel Love World! 🌸 (${formatOrdinal(count)} time on this device)`,
            {
              title: "💌 Returned to Website",
              key: `site-return-${count}`,
              once: true,
              color: 0xff7597,
            }
          );
        } else {
          this._touchLastActive();
        }
      });
    }

    _bumpVisitCount() {
      const next = this._readVisitCount() + 1;
      this.visitCount = next;
      try {
        window.localStorage.setItem(VISIT_COUNT_KEY, String(next));
      } catch (_) {}
      return next;
    }

    _readVisitCount() {
      try {
        const raw = parseInt(window.localStorage.getItem(VISIT_COUNT_KEY) || "0", 10);
        return Number.isFinite(raw) && raw > 0 ? raw : 0;
      } catch (_) {
        return 0;
      }
    }

    _incrementVisitCountOncePerSession() {
      if (!this._hasSessionFlag("visit-counted")) {
        const next = this._readVisitCount() + 1;
        this.visitCount = next;
        try {
          window.localStorage.setItem(VISIT_COUNT_KEY, String(next));
        } catch (_) {}
        this._setSessionFlag("visit-counted");
      } else if (this.visitCount < 1) {
        this.visitCount = Math.max(1, this._readVisitCount());
      }
      return this.visitCount;
    }

    _computeEnabled() {
      if (!this.webhookUrl) return false;
      if (!/^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\//i.test(this.webhookUrl) &&
          !/^https:\/\//i.test(this.webhookUrl)) {
        return false;
      }
      const proto = window.location.protocol;
      const host = (window.location.hostname || "").toLowerCase();
      const isLocal =
        proto === "file:" ||
        host === "localhost" ||
        host === "127.0.0.1" ||
        host === "::1" ||
        host === "";
      if (isLocal && !this.notifyOnLocalhost) return false;
      return true;
    }

    _getBrowserName(ua) {
      if (/FBAN|FBAV|FB_IAB|Messenger/i.test(ua)) return "Messenger";
      if (/Instagram/i.test(ua)) return "Instagram";
      if (/EdgA?|EdgiOS/i.test(ua)) return "Edge";
      if (/OPR|Opera/i.test(ua)) return "Opera";
      if (/FxiOS|Firefox/i.test(ua)) return "Firefox";
      if (/CriOS|Chrome/i.test(ua)) return "Chrome";
      if (/Safari/i.test(ua)) return "Safari";
      return "Browser";
    }

    _getDeviceLabel() {
      const ua = navigator.userAgent || "";
      const browser = this._getBrowserName(ua);
      const orient = window.innerWidth >= window.innerHeight ? "Landscape" : "Portrait";
      const minSide = Math.min(window.innerWidth || 0, window.innerHeight || 0);
      const hasCoarse = Boolean(
        window.matchMedia && window.matchMedia("(pointer: coarse)").matches
      );
      const isIPad =
        /iPad/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
      const isIPhone = /iPhone|iPod/i.test(ua);
      const isAndroid = /Android/i.test(ua);
      const isAndroidTablet =
        (isAndroid && !/Mobile/i.test(ua)) ||
        /Tablet|PlayBook|Silk/i.test(ua) ||
        (hasCoarse && minSide >= 600);

      if (isIPad) return `📱 iPad · ${browser} (${orient})`;
      if (isIPhone) return `📱 iPhone · ${browser} (${orient})`;
      if (isAndroidTablet) return `📱 Android Tablet · ${browser} (${orient})`;
      if (isAndroid) return `📱 Android · ${browser} (${orient})`;
      if (hasCoarse && minSide < 600) return `📱 Phone · ${browser} (${orient})`;

      const os = /Windows/i.test(ua)
        ? "Windows"
        : /Macintosh|Mac OS/i.test(ua)
        ? "Mac"
        : /Linux/i.test(ua)
        ? "Linux"
        : "Desktop";
      return `💻 ${os} · ${browser}`;
    }

    _getScreenSizeLabel() {
      const vw = Math.round(window.innerWidth || 0);
      const vh = Math.round(window.innerHeight || 0);
      const sw = Math.round((window.screen && window.screen.width) || vw);
      const sh = Math.round((window.screen && window.screen.height) || vh);
      return `${vw}×${vh} (Screen ${sw}×${sh})`;
    }

    _hasSessionFlag(key) {
      try {
        return window.sessionStorage.getItem(SESSION_PREFIX + key) === "1";
      } catch (_) {
        return this._onceSent.has(key);
      }
    }

    _setSessionFlag(key) {
      this._onceSent.add(key);
      try {
        window.sessionStorage.setItem(SESSION_PREFIX + key, "1");
      } catch (_) {}
    }

    /** Send a ping on every open (new session / >=30m increments Opens; same-session refresh logs as Page Refreshed) */
    notifyVisit() {
      const lastTs = this._readLastActiveTs();
      const timedOut = lastTs > 0 && Date.now() - lastTs >= VISIT_WINDOW_MS;
      const isNewSession = !this._hasSessionFlag("visit-counted");

      if (isNewSession || timedOut) {
        const count = this._bumpVisitCount();
        this._setSessionFlag("visit-counted");
        this._touchLastActive();
        this.notify(
          "visit",
          `${this.herName} just opened Pixel Love World! 🌸 (${formatOrdinal(count)} time on this device)`,
          {
            title: "💌 Website Opened",
            key: `site-visit-${count}`,
            color: 0xff7597,
          }
        );
      } else {
        if (this.visitCount < 1) {
          this.visitCount = Math.max(1, this._readVisitCount());
        }
        this._touchLastActive();
        this.notify(
          "visit",
          `${this.herName} refreshed Pixel Love World 🔄 (${formatOrdinal(this.visitCount)} visit on this device)`,
          {
            title: "🔄 Page Refreshed",
            key: `site-refresh-${Date.now()}`,
            color: 0xffb3c6,
          }
        );
      }
    }

    /**
     * Queue every action/interaction cleanly so repeated opens & post-refresh actions are ALWAYS logged.
     * Uses a spaced FIFO queue + 429 retry so Discord rate limits never drop an event.
     * @param {string} category - "visit" | "quiz_step" | "quiz_complete" | "interaction" | "milestone"
     * @param {string} description - Human-readable message
     * @param {Object} opts - { title, key, color }
     */
    notify(category, description, opts = {}) {
      if (!this.enabled || !description) return;
      this._touchLastActive();

      // Tiny 400ms double-click hardware bounce guard only — intentional repeats & refreshes ALWAYS record!
      const key = opts.key || `${category}:${description}`;
      const now = Date.now();
      const prev = this._cooldowns.get(key) || 0;
      if (now - prev < 400) return;
      this._cooldowns.set(key, now);

      const defaultTitles = {
        visit: "💌 Website Opened",
        quiz_step: "✨ Intro Quiz Progress",
        quiz_complete: "🔓 She Unlocked the World!",
        interaction: "💖 World Interaction",
        milestone: "🎆 Big Milestone!",
      };
      const defaultColors = {
        visit: 0xff7597,
        quiz_step: 0xffb3c6,
        quiz_complete: 0xff4d7d,
        interaction: 0xffd166,
        milestone: 0xc77dff,
      };

      const visits = Math.max(1, this.visitCount || this._readVisitCount() || 1);
      const payload = {
        username: "Pixel Love World ♥",
        embeds: [
          {
            title: opts.title || defaultTitles[category] || "♥ Activity Update",
            description,
            color: opts.color || defaultColors[category] || 0xff7597,
            fields: [
              {
                name: "Device",
                value: this._getDeviceLabel(),
                inline: true,
              },
              {
                name: "Device ID",
                value: `\`${this.deviceId}\``,
                inline: true,
              },
              {
                name: "Screen Size",
                value: this._getScreenSizeLabel(),
                inline: true,
              },
              {
                name: "Opens (This Device)",
                value: `${visits} (${formatOrdinal(visits)} visit)`,
                inline: true,
              },
            ],
            timestamp: new Date().toISOString(),
          },
        ],
      };

      this._queue.push({ payload, retried: false });
      if (this._queue.length > 40) {
        this._queue.shift(); // Keep queue bounded cleanly
      }
      this._drain();
    }

    _drain(extraDelayMs = 0) {
      if (this._draining || this._queue.length === 0) return;
      this._draining = true;

      const waitMs = Math.max(extraDelayMs, 1100 - (Date.now() - this._lastSendTs));
      window.setTimeout(() => {
        const item = this._queue.shift();
        if (!item) {
          this._draining = false;
          return;
        }
        this._lastSendTs = Date.now();
        try {
          fetch(this.webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(item.payload),
            keepalive: true,
          })
            .then((res) => {
              if (res && res.status === 429 && !item.retried) {
                return res
                  .json()
                  .then((data) => {
                    const retryMs = Math.min(8000, Math.ceil(((data && data.retry_after) || 1.5) * 1000) + 250);
                    item.retried = true;
                    this._queue.unshift(item);
                    this._draining = false;
                    this._drain(retryMs);
                  })
                  .catch(() => {
                    this._draining = false;
                    if (this._queue.length > 0) this._drain(2000);
                  });
              }
              this._draining = false;
              if (this._queue.length > 0) this._drain();
            })
            .catch(() => {
              this._draining = false;
              if (this._queue.length > 0) this._drain();
            });
        } catch (_) {
          this._draining = false;
        }
      }, waitMs);
    }
  }

  PW.DiscordNotifier = DiscordNotifier;
})(window.PixelWorld);
