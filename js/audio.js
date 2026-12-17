/**
 * ============================================================================
 *  AUDIO.JS — Cozy Web Audio Music-Box Synth + Optional Custom Audio Loader
 * ============================================================================
 *  - Respects browser autoplay policy (stays silent until Start / first tap).
 *  - Uses custom audio files from SITE_CONTENT.audio if configured, and falls
 *    back cleanly to gentle synthesized music-box sounds with zero asset errors.
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  // Soft cozy pentatonic / major-7th music-box melodies (Hz frequencies)
  const BGM_NOTES = [
    523.25, 659.25, 783.99, 987.77, 783.99, 659.25, 587.33, 739.99,
    493.88, 659.25, 783.99, 987.77, 880.0, 659.25, 523.25, 659.25,
    440.0, 523.25, 659.25, 783.99, 659.25, 523.25, 392.0, 493.88,
    349.23, 440.0, 523.25, 659.25, 587.33, 493.88, 392.0, 493.88,
  ];

  const PLAYLIST_MELODIES = [
    // Track 0: Sunset Walk Together
    [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0, 493.88, 587.33, 659.25, 523.25],
    // Track 1: Starlight & Fireflies
    [659.25, 783.99, 987.77, 880.0, 783.99, 659.25, 587.33, 659.25, 783.99, 1046.5, 987.77, 783.99],
    // Track 2: Sunday Morning Coffee
    [392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0, 523.25, 659.25, 587.33, 493.88, 392.0],
  ];

  class AudioManager {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.unlocked = false;
      this.muted = false;
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.bgmPausedForTrack = false;

      // Custom audio file elements (optional)
      this.customBgm = null;
      this.customSfx = {};

      // Playlist preview player state
      this.activeTrackIndex = -1;
      this.trackTimer = null;
      this.trackStep = 0;
      this.trackAudioEl = null;
    }

    initFromContent(audioCfg) {
      if (!audioCfg) return;
      if (audioCfg.bgm) {
        this.customBgm = new Audio(audioCfg.bgm);
        this.customBgm.loop = true;
        this.customBgm.volume = 0.35;
      }
      const sfxMap = {
        jump: audioCfg.sfxJump,
        hug: audioCfg.sfxHug,
        kiss: audioCfg.sfxKiss,
        carry: audioCfg.sfxCarry,
        open: audioCfg.sfxOpen,
      };
      for (const [key, src] of Object.entries(sfxMap)) {
        if (src) {
          const el = new Audio(src);
          el.volume = 0.55;
          this.customSfx[key] = el;
        }
      }
    }

    /** Attempt immediate BGM start on load, with automatic unlock on first user interaction */
    enableAutoStart() {
      this.unlock();

      const onFirstGesture = () => {
        this.unlock();
        const ctxRunning = !this.ctx || this.ctx.state === "running";
        const bgmPlaying = !this.customBgm || !this.customBgm.paused;
        if (ctxRunning && bgmPlaying) {
          window.removeEventListener("pointerdown", onFirstGesture, true);
          window.removeEventListener("touchstart", onFirstGesture, true);
          window.removeEventListener("keydown", onFirstGesture, true);
          window.removeEventListener("click", onFirstGesture, true);
        }
      };

      window.addEventListener("pointerdown", onFirstGesture, { capture: true, passive: true });
      window.addEventListener("touchstart", onFirstGesture, { capture: true, passive: true });
      window.addEventListener("keydown", onFirstGesture, { capture: true });
      window.addEventListener("click", onFirstGesture, { capture: true });
    }

    /** Call on load or first user click/tap/keypress to satisfy browser autoplay rules */
    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = this.muted ? 0 : 0.45;
          this.masterGain.connect(this.ctx.destination);
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      if (!this.unlocked) {
        this.unlocked = true;
        this.startBgm();
      } else if (this.customBgm && this.customBgm.paused && !this.bgmPausedForTrack && !this.muted) {
        this.customBgm.play().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime, 0.03);
      }
      if (this.customBgm) {
        this.customBgm.muted = this.muted;
      }
      if (this.trackAudioEl) {
        this.trackAudioEl.muted = this.muted;
      }
      return this.muted;
    }

    setPaused(paused) {
      if (!this.unlocked) return;
      if (paused) {
        if (this.customBgm) this.customBgm.pause();
        if (this.ctx && this.ctx.state === "running") {
          this.ctx.suspend().catch(() => {});
        }
      } else {
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        if (this.customBgm && !this.bgmPausedForTrack) {
          this.customBgm.play().catch(() => {});
        }
      }
    }

    startBgm() {
      if (this.customBgm) {
        this.customBgm.muted = this.muted;
        this.customBgm.play().catch(() => {});
        return;
      }
      if (this.bgmTimer) return;
      this.bgmTimer = window.setInterval(() => {
        if (this.muted || this.bgmPausedForTrack || !this.ctx || this.ctx.state !== "running") {
          return;
        }
        const freq = BGM_NOTES[this.bgmStep % BGM_NOTES.length];
        this.bgmStep += 1;
        this._playTone(freq, 0.36, "triangle", 0.075, 0.02);
        // Gentle bass note every 4 steps
        if (this.bgmStep % 4 === 1) {
          this._playTone(freq * 0.5, 0.7, "sine", 0.055, 0.04);
        }
      }, 420);
    }

    _playTone(freq, duration, type = "sine", volume = 0.16, attack = 0.01, delay = 0) {
      if (!this.ctx || !this.masterGain || this.muted) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    }

    _playCustomOrSynth(key, synthFn) {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();

      if (this.customSfx[key]) {
        try {
          const clone = this.customSfx[key].cloneNode();
          clone.volume = 0.55;
          clone.play().catch(() => {});
          return;
        } catch (_) {
          // Fall back to synth
        }
      }
      synthFn();
    }

    playJump() {
      this._playCustomOrSynth("jump", () => {
        if (!this.ctx || !this.masterGain) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.13);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.18);
      });
    }

    playHug() {
      this._playCustomOrSynth("hug", () => {
        // Warm ascending major chord arpeggio
        [392.0, 493.88, 587.33, 783.99].forEach((f, idx) => {
          this._playTone(f, 0.55, "sine", 0.14, 0.02, idx * 0.09);
        });
      });
    }

    playKiss() {
      this._playCustomOrSynth("kiss", () => {
        // Cute sparkly chime burst
        [659.25, 880.0, 1046.5, 1318.5].forEach((f, idx) => {
          this._playTone(f, 0.4, "triangle", 0.13, 0.01, idx * 0.07);
        });
      });
    }

    playCarry() {
      this._playCustomOrSynth("carry", () => {
        // Bouncy two-note hop chime
        this._playTone(440, 0.16, "triangle", 0.16, 0.01, 0);
        this._playTone(659.25, 0.24, "triangle", 0.16, 0.01, 0.09);
      });
    }

    playOpen() {
      this._playCustomOrSynth("open", () => {
        this._playTone(523.25, 0.18, "sine", 0.13, 0.01, 0);
        this._playTone(783.99, 0.25, "sine", 0.13, 0.01, 0.07);
      });
    }

    playShutter() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      // Soft retro Polaroid mechanical shutter click (gentle filtered noise + crisp double tap)
      const len = Math.floor(this.ctx.sampleRate * 0.045);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1600, now);
      filter.Q.setValueAtTime(1.4, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);

      this._playTone(980, 0.035, "triangle", 0.05, 0.003, 0);
      this._playTone(620, 0.04, "triangle", 0.04, 0.003, 0.03);
    }

    playHeart() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      this._playTone(880.0, 0.14, "triangle", 0.11, 0.008, 0);
      this._playTone(1318.5, 0.22, "sine", 0.12, 0.01, 0.055);
    }

    /** Ultra-gentle warm RPG typewriter speech pip */
    playTypeBlip(isGirl = false) {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      const base = isGirl ? 660 : 510;
      const jitter = (Math.random() - 0.5) * 44;
      this._playTone(base + jitter, 0.045, "sine", 0.032, 0.004, 0);
    }

    /** Dramatic glowing light-swell & magical white explosion sound for the Surprise gift box */
    playLightExplosion(durationSec = 8.6) {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const total = Math.max(3.0, durationSec);
      const peakT = total * 0.78;

      // 1. Sustained low cinematic tremor rumble synced with escalating screen shake
      const rumbleOsc = this.ctx.createOscillator();
      const rumbleGain = this.ctx.createGain();
      rumbleOsc.type = "triangle";
      rumbleOsc.frequency.setValueAtTime(48, now);
      rumbleOsc.frequency.exponentialRampToValueAtTime(112, now + peakT);
      rumbleOsc.frequency.exponentialRampToValueAtTime(62, now + total);
      rumbleGain.gain.setValueAtTime(0.001, now);
      rumbleGain.gain.linearRampToValueAtTime(0.11, now + total * 0.25);
      rumbleGain.gain.linearRampToValueAtTime(0.24, now + peakT);
      rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + total + 0.1);
      rumbleOsc.connect(rumbleGain);
      rumbleGain.connect(this.masterGain);
      rumbleOsc.start(now);
      rumbleOsc.stop(now + total + 0.15);

      // 2. Long rising filtered white-noise energy whoosh & blinding burst peak
      const dur = total + 0.15;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const p = i / len;
        const env = p < 0.78 ? Math.pow(p / 0.78, 2.3) : Math.pow(1 - (p - 0.78) / 0.22, 1.3);
        data[i] = (Math.random() * 2 - 1) * env * 0.72;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const sweepFilter = this.ctx.createBiquadFilter();
      sweepFilter.type = "bandpass";
      sweepFilter.Q.setValueAtTime(1.15, now);
      sweepFilter.frequency.setValueAtTime(220, now);
      sweepFilter.frequency.exponentialRampToValueAtTime(3400, now + peakT);
      sweepFilter.frequency.exponentialRampToValueAtTime(1200, now + total);
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.24, now);
      noise.connect(sweepFilter);
      sweepFilter.connect(noiseGain);
      noiseGain.connect(this.masterGain);
      noise.start(now);

      // 3. Long ascending ethereal synth shimmer sweep
      [261.63, 392.0, 523.25].forEach((baseFreq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx === 2 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 2.0, now + peakT);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.055, now + total * 0.35);
        g.gain.linearRampToValueAtTime(0.105, now + peakT);
        g.gain.exponentialRampToValueAtTime(0.0008, now + total + 0.1);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + total + 0.15);
      });

      // 4. Sparkling white-light flash burst chime right as the blinding light fills the screen
      const burstStart = Math.max(0.5, peakT - 0.35);
      [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98].forEach((f, idx) => {
        this._playTone(f, 1.35, "sine", 0.085, 0.03, burstStart + idx * 0.065);
      });
    }

    playSizzle() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      // Gentle cozy griddle sizzle (soft high-passed white noise fade)
      const dur = 0.52;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.sin((i / len) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(3400, now);
      filter.Q.setValueAtTime(1.1, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
    }

    playBell() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      // Cheerful Japanese street stall "order ready!" counter bell chime
      this._playTone(1046.5, 0.42, "sine", 0.15, 0.005, 0);
      this._playTone(1567.98, 0.5, "triangle", 0.12, 0.005, 0.09);
      this._playTone(2093.0, 0.35, "sine", 0.07, 0.008, 0.14);
    }

    playNom() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      // Cute soft pixel bite / nom pop
      this._playTone(420, 0.09, "triangle", 0.11, 0.006, 0);
      this._playTone(580, 0.11, "sine", 0.09, 0.006, 0.065);
    }

    playAllergy() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      // Funny cartoonish "uh-oh!" descending wobble when Sean's allergy kicks in
      this._playTone(440, 0.14, "triangle", 0.12, 0.008, 0);
      this._playTone(370, 0.15, "triangle", 0.12, 0.008, 0.11);
      this._playTone(293.66, 0.24, "sine", 0.13, 0.01, 0.22);
    }

    playCure() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      // Refreshing sparkling RPG-style cure arpeggio when Cetirizine heals Sean!
      [587.33, 739.99, 880.0, 1174.66, 1479.98].forEach((f, idx) => {
        this._playTone(f, 0.36, "triangle", 0.13, 0.008, idx * 0.065);
      });
    }

    playRelief() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      // Soft anime "phew~" sigh exhale breeze + gentle warm relief chime
      const dur = 0.42;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.sin((i / len) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.35;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(620, now + dur);
      filter.Q.setValueAtTime(2.0, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);

      this._playTone(587.33, 0.24, "sine", 0.09, 0.015, 0.14);
      this._playTone(783.99, 0.34, "sine", 0.1, 0.015, 0.24);
    }

    playWrong() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      // Gentle playful two-note boop (never harsh)
      this._playTone(310, 0.14, "sine", 0.11, 0.01, 0);
      this._playTone(255, 0.20, "sine", 0.11, 0.01, 0.09);
    }

    playMeow() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(860, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.26);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }

    playBark(pitch = 1.0) {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      // Cute cheerful soft pixel puppy "arf!" bark
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(340 * pitch, now);
      osc.frequency.exponentialRampToValueAtTime(540 * pitch, now + 0.045);
      osc.frequency.exponentialRampToValueAtTime(250 * pitch, now + 0.13);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.145);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.16);
    }

    playFirework() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      // Soft sparkly pixel firework pop + ascending chime twinkle
      const len = Math.floor(this.ctx.sampleRate * 0.18);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1200, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);

      this._playTone(783.99, 0.22, "triangle", 0.09, 0.005, 0.02);
      this._playTone(1046.5, 0.28, "sine", 0.1, 0.005, 0.07);
      this._playTone(1318.5, 0.34, "sine", 0.08, 0.008, 0.13);
    }

    playTulipCollect() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      [587.33, 880.0, 1174.66].forEach((f, idx) => {
        this._playTone(f, 0.24, "triangle", 0.13, 0.006, idx * 0.055);
      });
    }

    playSurprise() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5].forEach((f, idx) => {
        this._playTone(f, 0.45, "triangle", 0.15, 0.01, idx * 0.09);
      });
    }

    playBirdChirp() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const chirp = (offset, fStart, fEnd, dur) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(fStart, now + offset);
        osc.frequency.exponentialRampToValueAtTime(fEnd, now + offset + dur);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.linearRampToValueAtTime(0.11, now + offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.02);
      };
      chirp(0, 1420, 2180, 0.085);
      chirp(0.11, 1650, 2450, 0.095);
    }

    playParachuteChime() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      [783.99, 987.77, 1174.66, 1567.98].forEach((f, idx) => {
        this._playTone(f, 0.36, "sine", 0.08, 0.01, idx * 0.065);
      });
    }

    playWaxCrack() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const bufSize = Math.floor(this.ctx.sampleRate * 0.09);
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 2.2);
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1600, now);
      filter.Q.setValueAtTime(1.4, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
      this._playTone(620, 0.14, "triangle", 0.09, 0.004, 0.03);
      this._playTone(930, 0.18, "sine", 0.07, 0.004, 0.06);
    }

    playPaperSlide() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const bufSize = Math.floor(this.ctx.sampleRate * 0.24);
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        const env = Math.sin((i / bufSize) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2400, now);
      filter.frequency.exponentialRampToValueAtTime(3400, now + 0.22);
      filter.Q.setValueAtTime(1.1, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
      this._playTone(659.25, 0.24, "sine", 0.07, 0.01, 0.05);
      this._playTone(880.0, 0.28, "sine", 0.07, 0.01, 0.12);
    }

    playCharmEquip() {
      if (this.muted) return;
      if (!this.unlocked) this.unlock();
      [659.25, 880.0, 1046.5, 1318.5, 1567.98].forEach((f, idx) => {
        this._playTone(f, 0.26, "triangle", 0.1, 0.006, idx * 0.05);
      });
    }

    /** Play or stop a track inside the "Our Playlist" modal */
    togglePlaylistTrack(index, trackObj, onStateChange) {
      if (!this.unlocked) this.unlock();

      // Clicking the already-playing track stops it
      if (this.activeTrackIndex === index) {
        this.stopPlaylistTrack(onStateChange);
        return false;
      }

      this.stopPlaylistTrack();
      this.activeTrackIndex = index;
      this.bgmPausedForTrack = true;
      if (this.customBgm) this.customBgm.pause();

      if (trackObj && trackObj.audioSrc) {
        this.trackAudioEl = new Audio(trackObj.audioSrc);
        this.trackAudioEl.muted = this.muted;
        this.trackAudioEl.volume = 0.6;
        this.trackAudioEl.onended = () => this.stopPlaylistTrack(onStateChange);
        this.trackAudioEl.play().catch(() => {});
      } else {
        const melody = PLAYLIST_MELODIES[(trackObj && trackObj.melodyId) || 0] || PLAYLIST_MELODIES[0];
        this.trackStep = 0;
        const playStep = () => {
          if (this.activeTrackIndex !== index) return;
          const note = melody[this.trackStep % melody.length];
          this.trackStep += 1;
          this._playTone(note, 0.42, "triangle", 0.16, 0.015);
          if (this.trackStep % 3 === 1) {
            this._playTone(note * 0.5, 0.65, "sine", 0.1, 0.02);
          }
        };
        playStep();
        this.trackTimer = window.setInterval(playStep, 340);
      }

      if (onStateChange) onStateChange(this.activeTrackIndex);
      return true;
    }

    pauseBgmForExternal() {
      this.bgmPausedForTrack = true;
      if (this.customBgm) this.customBgm.pause();
    }

    stopPlaylistTrack(onStateChange) {
      this.activeTrackIndex = -1;
      this.bgmPausedForTrack = false;
      if (this.trackTimer) {
        window.clearInterval(this.trackTimer);
        this.trackTimer = null;
      }
      if (this.trackAudioEl) {
        this.trackAudioEl.pause();
        this.trackAudioEl = null;
      }
      if (this.customBgm && this.unlocked && !this.muted) {
        this.customBgm.play().catch(() => {});
      }
      if (onStateChange) onStateChange(-1);
    }
  }

  PW.AudioManager = AudioManager;
})(window.PixelWorld);
