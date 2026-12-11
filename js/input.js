/**
 * ============================================================================
 *  INPUT.JS — Unified Keyboard & Mobile Touch Input Handler
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  class InputManager {
    constructor() {
      // Continuous directional state
      this.left = false;
      this.right = false;

      // Edge-triggered one-frame actions (cleared at end of each tick)
      this.jumpPressed = false;
      this.actionPressed = false;
      this.switchPressed = false;
      this.timePressed = false;
      this.weatherPressed = false;
      this.followPressed = false;
      this.ballPressed = false;
      this.zoomPressed = false;
      this.snapPressed = false;
      this.mutePressed = false;
      this.escapePressed = false;

      // Internal key sets to separate keyboard from touch
      this._keys = new Set();
      this._touchLeft = false;
      this._touchRight = false;

      this._bindKeyboard();
      this._detectTouchDevice();
      this._bindTouchButtons();
    }

    _detectTouchDevice() {
      const hasTouch =
        "ontouchstart" in window ||
        navigator.maxTouchPoints > 0 ||
        (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
      if (hasTouch) {
        document.body.classList.add("touch-device");
      }
    }

    _bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        // Never intercept typing when a text input or textarea is focused (e.g. intro quiz)
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;

        const code = e.code;

        // Prevent page scrolling with game keys
        if (
          code === "ArrowLeft" ||
          code === "ArrowRight" ||
          code === "ArrowUp" ||
          code === "ArrowDown" ||
          code === "Space"
        ) {
          e.preventDefault();
        }

        const wasDown = this._keys.has(code);
        this._keys.add(code);

        if (!wasDown) {
          if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
            this.jumpPressed = true;
          }
          if (code === "KeyE" || code === "Enter") {
            this.actionPressed = true;
          }
          if (code === "KeyC") {
            this.switchPressed = true;
          }
          if (code === "KeyT") {
            this.timePressed = true;
          }
          if (code === "KeyR") {
            this.weatherPressed = true;
          }
          if (code === "KeyF") {
            this.followPressed = true;
          }
          if (code === "KeyB") {
            this.ballPressed = true;
          }
          if (code === "KeyZ") {
            this.zoomPressed = true;
          }
          if (code === "KeyP") {
            this.snapPressed = true;
          }
          if (code === "KeyM") {
            this.mutePressed = true;
          }
          if (code === "Escape") {
            this.escapePressed = true;
          }
        }
        this._syncDirections();
      });

      window.addEventListener("keyup", (e) => {
        this._keys.delete(e.code);
        this._syncDirections();
      });
    }

    _bindTouchButtons() {
      const bindHold = (elId, setter) => {
        const el = document.getElementById(elId);
        if (!el) return;

        const onDown = (e) => {
          e.preventDefault();
          el.classList.add("pressed");
          setter(true);
          this._syncDirections();
        };
        const onUp = (e) => {
          e.preventDefault();
          el.classList.remove("pressed");
          setter(false);
          this._syncDirections();
        };

        el.addEventListener("pointerdown", onDown);
        el.addEventListener("pointerup", onUp);
        el.addEventListener("pointercancel", onUp);
        el.addEventListener("pointerleave", onUp);
      };

      const bindTap = (elId, onTap) => {
        const el = document.getElementById(elId);
        if (!el) return;
        const down = (e) => {
          e.preventDefault();
          el.classList.add("pressed");
          onTap();
        };
        const up = (e) => {
          e.preventDefault();
          el.classList.remove("pressed");
        };
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointerup", up);
        el.addEventListener("pointercancel", up);
        el.addEventListener("pointerleave", up);
      };

      bindHold("touch-left", (v) => (this._touchLeft = v));
      bindHold("touch-right", (v) => (this._touchRight = v));
      bindTap("touch-jump", () => (this.jumpPressed = true));
      bindTap("touch-action", () => (this.actionPressed = true));
    }

    _syncDirections() {
      const keyLeft = this._keys.has("ArrowLeft") || this._keys.has("KeyA");
      const keyRight = this._keys.has("ArrowRight") || this._keys.has("KeyD");
      this.left = keyLeft || this._touchLeft;
      this.right = keyRight || this._touchRight;
    }

    /** Clear one-frame edge triggers after each game tick */
    endFrame() {
      this.jumpPressed = false;
      this.actionPressed = false;
      this.switchPressed = false;
      this.timePressed = false;
      this.weatherPressed = false;
      this.followPressed = false;
      this.ballPressed = false;
      this.zoomPressed = false;
      this.snapPressed = false;
      this.mutePressed = false;
      this.escapePressed = false;
    }

    /** Release all inputs (used on window blur, modal open, or interaction lock) */
    resetAll() {
      this._keys.clear();
      this._touchLeft = false;
      this._touchRight = false;
      this.left = false;
      this.right = false;
      this.endFrame();
      document.querySelectorAll(".touch-btn.pressed").forEach((el) => {
        el.classList.remove("pressed");
      });
    }
  }

  PW.InputManager = InputManager;
})(window.PixelWorld);
