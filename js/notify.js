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
      this._bindReturnListener();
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

    _getDeviceLabel() {
      const ua = navigator.userAgent || "";
      const orient = window.innerWidth >= window.innerHeight ? "Landscape" : "Portrait";
      const minSide = Math.min(window.innerWidth || 0, window.innerHeight || 0);
      const hasCoarse = Boolean(
        window.matchMedia && window.matchMedia("(pointer: coarse)").matches
      );
      const isIPad =
        /iPad/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
      const isAndroidTablet =
        (/Android/i.test(ua) && !/Mobile/i.test(ua)) ||
        /Tablet|PlayBook|Silk/i.test(ua) ||
        (hasCoarse && minSide >= 600);
      const isPhone = /iPhone|iPod|Android.*Mobile|Mobile/i.test(ua) || (hasCoarse && minSide < 600);

      if (isIPad) return `📱 iPad (${orient})`;
      if (isAndroidTablet) return `📱 Tablet (${orient})`;
      if (isPhone) return `📱 Phone (${orient})`;
      return `💻 Desktop`;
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

    /** Send a ping on a new session OR after >= 30 minutes of inactivity on this device */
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
            once: true,
            color: 0xff7597,
          }
        );
      } else {
        if (this.visitCount < 1) {
          this.visitCount = Math.max(1, this._readVisitCount());
        }
        this._touchLastActive();
      }
    }

    /**
     * Queue a rate-limit-safe Discord webhook embed notification.
     * @param {string} category - "visit" | "quiz_step" | "quiz_complete" | "interaction" | "milestone"
     * @param {string} description - Human-readable message
     * @param {Object} opts - { title, key, once, cooldownMs, color }
     */
    notify(category, description, opts = {}) {
      if (!this.enabled || !description) return;
      this._touchLastActive();

      const key = opts.key || `${category}:${description}`;
      if (opts.once) {
        if (this._onceSent.has(key) || this._hasSessionFlag(key)) return;
        this._setSessionFlag(key);
      } else {
        const cd = opts.cooldownMs != null ? opts.cooldownMs : 45000;
        const now = Date.now();
        const prev = this._cooldowns.get(key) || 0;
        if (now - prev < cd) return;
        this._cooldowns.set(key, now);
      }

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

      this._queue.push(payload);
      if (this._queue.length > 12) {
        this._queue.shift(); // Keep queue bounded cleanly
      }
      this._drain();
    }

    _drain() {
      if (this._draining || this._queue.length === 0) return;
      this._draining = true;

      const waitMs = Math.max(0, 1400 - (Date.now() - this._lastSendTs));
      window.setTimeout(() => {
        const next = this._queue.shift();
        if (!next) {
          this._draining = false;
          return;
        }
        this._lastSendTs = Date.now();
        try {
          fetch(this.webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(next),
            keepalive: true,
          })
            .catch(() => {})
            .finally(() => {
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
