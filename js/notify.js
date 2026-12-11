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
      const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || window.innerWidth < 768;
      const orient = window.innerWidth >= window.innerHeight ? "Landscape" : "Portrait";
      return isMobile ? `📱 Phone (${orient})` : `💻 Desktop (${window.innerWidth}×${window.innerHeight})`;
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

    /** Send a one-time-per-session ping when she opens the website */
    notifyVisit() {
      this.notify("visit", `${this.herName} just opened Pixel Love World! 🌸`, {
        title: "💌 Website Opened",
        key: "site-visit",
        once: true,
        color: 0xff7597,
      });
    }

    /**
     * Queue a rate-limit-safe Discord webhook embed notification.
     * @param {string} category - "visit" | "quiz_step" | "quiz_complete" | "interaction" | "milestone"
     * @param {string} description - Human-readable message
     * @param {Object} opts - { title, key, once, cooldownMs, color }
     */
    notify(category, description, opts = {}) {
      if (!this.enabled || !description) return;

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
                name: "Time",
                value: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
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
