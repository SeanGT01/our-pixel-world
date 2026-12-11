/**
 * ============================================================================
 *  CUTSCENE.JS — Fullscreen Fireworks & 110+ Languages "I Love You" Cutscene
 * ============================================================================
 *  Choreographed video-game cutscene triggered when Iza opens the Surprise
 *  gift box with the Magic Scissors:
 *    1. Matches the world's exact sky, clouds, mountains, hills & pixel meadow
 *       ground (cleanly without trees, lamps, stalls, or signs) at +20% zoom!
 *    2. White-gold explosion fades gently into the open meadow (0.0s .. 1.5s)
 *    3. Sean & Iza walk slowly & dramatically toward each other (1.5s .. 8.3s)
 *    4. They stop at center and hold hands warmly (8.3s .. 10.8s)
 *    5. Fireworks light up the sky -> they turn around (back view) gazing up
 *       at the fireworks while STILL holding hands (10.8s+)
 *    6. Sean says "I love you, Baby ♥" (12.6s) -> Iza gently tilts her head
 *       onto Sean's shoulder (13.9s+)
 *    7. 112 authentic "I love you" phrases in different languages shimmer across
 *       the starry sky in glowing constellations (15.2s+)
 *    8. "← Go Back" button fades in to return to the world beside the open box
 * ============================================================================
 */

window.PixelWorld = window.PixelWorld || {};

(function (PW) {
  const HEART_OFFSETS = [
    [-2, -2], [-1, -2], [1, -2], [2, -2],
    [-3, -1], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [3, -1],
    [-3, 0], [-2, 0], [2, 0], [3, 0],
    [-2, 1], [2, 1],
    [-1, 2], [1, 2],
    [0, 3],
  ];

  const TEXT_COLORS = [
    "#fff5f8",
    "#ffd166",
    "#ffb3c6",
    "#c8f4ff",
    "#ffd6e5",
    "#ffe599",
    "#ffc8dd",
    "#fff3b0",
    "#bde0fe",
    "#ffafcc",
    "#e0fbff",
    "#f7d6ff",
  ];

  // 12 Hero spotlight phrases (glow slightly larger in front constellation layer)
  const HERO_LANGUAGES = [
    { text: "I love you",     sub: "English",    nx: 0.50, ny: 0.12, color: "#fff5f8", delay: 15.2 },
    { text: "Mahal kita",     sub: "Tagalog",    nx: 0.24, ny: 0.19, color: "#ffd166", delay: 15.6 },
    { text: "Gihigugma tika", sub: "Bisaya",     nx: 0.76, ny: 0.19, color: "#ffb3c6", delay: 16.0 },
    { text: "愛してる",         sub: "Japanese",   nx: 0.17, ny: 0.32, color: "#c8f4ff", delay: 16.4 },
    { text: "사랑해",           sub: "Korean",     nx: 0.83, ny: 0.32, color: "#ffd6e5", delay: 16.8 },
    { text: "Je t'aime",      sub: "French",     nx: 0.37, ny: 0.28, color: "#ffe599", delay: 17.2 },
    { text: "Te amo",         sub: "Spanish",    nx: 0.63, ny: 0.28, color: "#ffc8dd", delay: 17.6 },
    { text: "Ti amo",         sub: "Italian",    nx: 0.23, ny: 0.44, color: "#fff3b0", delay: 18.0 },
    { text: "Ich liebe dich", sub: "German",     nx: 0.77, ny: 0.44, color: "#bde0fe", delay: 18.4 },
    { text: "我爱你",           sub: "Chinese",    nx: 0.42, ny: 0.41, color: "#ffafcc", delay: 18.8 },
    { text: "Eu te amo",      sub: "Portuguese", nx: 0.59, ny: 0.41, color: "#ffd166", delay: 19.2 },
    { text: "ฉันรักคุณ",         sub: "Thai",       nx: 0.50, ny: 0.23, color: "#e0fbff", delay: 19.6 },
  ];

  // 100 Additional authentic "I love you" phrases from around the Philippines & the world (112 total!)
  const CONSTELLATION_LANGUAGES = [
    // Philippine regional languages
    ["Ay-ayaten ka", "Ilocano"],
    ["Palangga ta ikaw", "Hiligaynon"],
    ["Kaluguran daka", "Kapampangan"],
    ["Namumutan ta ka", "Bicolano"],
    ["Hinigugma ko ikaw", "Waray"],
    ["Inaro taka", "Pangasinan"],
    ["Ta ama yo contigo", "Chavacano"],
    ["Pekabayaan aken seka", "Maranao"],
    ["Kalasahan ta kaw", "Tausug"],
    ["Pinalangga ko ikaw", "Karay-a"],
    ["Iniirog kita", "Old Tagalog"],
    // East, Southeast & South Asia
    ["Anh yêu em", "Vietnamese"],
    ["Aku cinta kamu", "Indonesian"],
    ["Saya cinta padamu", "Malay"],
    ["Ngo oi nei", "Cantonese"],
    ["Góa ài lí", "Hokkien"],
    ["मैं तुमसे प्यार करता हूँ", "Hindi"],
    ["আমি তোমায় ভালোবাসি", "Bengali"],
    ["நான் உன்னை காதலிக்கிறேன்", "Tamil"],
    ["నేను నిన్ను ప్రేమిస్తున్నాను", "Telugu"],
    ["मी तुझ्यावर प्रेम करतो", "Marathi"],
    ["ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ", "Punjabi"],
    ["હું તને પ્રેમ કરું છું", "Gujarati"],
    ["ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ", "Kannada"],
    ["ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു", "Malayalam"],
    ["म तिमीलाई माया गर्छु", "Nepali"],
    ["මම ඔයාට ආදරෙයි", "Sinhala"],
    ["မင်းကိုချစ်တယ်", "Burmese"],
    ["ខ្ញុំស្រឡាញ់អ្នក", "Khmer"],
    ["ຂ້ອຍຮັກເຈົ້າ", "Lao"],
    ["Би чамд хайртай", "Mongolian"],
    ["ངས་ཁྱེད་རང་ལ་དགའ་པོ་ཡོད།", "Tibetan"],
    ["Мен сені жақсы көремін", "Kazakh"],
    ["Men seni sevaman", "Uzbek"],
    ["Мен сени сүйөм", "Kyrgyz"],
    ["مەن سىزنى سۆيىمەن", "Uyghur"],
    ["Kulo tresno sampeyan", "Javanese"],
    ["Abdi bogoh ka anjeun", "Sundanese"],
    // Middle East & Caucasus
    ["أحبك", "Arabic"],
    ["دوستت دارم", "Persian"],
    ["אני אוהב אותך", "Hebrew"],
    ["Seni seviyorum", "Turkish"],
    ["Ez ji te hez dikim", "Kurdish"],
    ["Ես քեզ սիրում եմ", "Armenian"],
    ["მიყვარხარ", "Georgian"],
    ["Mən səni sevirəm", "Azerbaijani"],
    ["زه تا سره مینه لرم", "Pashto"],
    ["میں تم سے پیار کرتا ہوں", "Urdu"],
    // Western, Northern & Southern Europe
    ["Ik hou van jou", "Dutch"],
    ["Jag älskar dig", "Swedish"],
    ["Jeg elsker deg", "Norwegian"],
    ["Jeg elsker dig", "Danish"],
    ["Minä rakastan sinua", "Finnish"],
    ["Ég elska þig", "Icelandic"],
    ["T'estimo", "Catalan"],
    ["Maite zaitut", "Basque"],
    ["Quérote", "Galician"],
    ["Tá grá agam duit", "Irish"],
    ["Tha gaol agam ort", "Scottish Gaelic"],
    ["Rwy'n dy garu di", "Welsh"],
    ["Me da gar", "Cornish"],
    ["Ech hunn dech gär", "Luxembourgish"],
    ["Inħobbok", "Maltese"],
    ["Σ' αγαπώ", "Greek"],
    ["Te amo", "Latin"],
    ["Ego te amo", "Classical Latin"],
    ["Mi amas vin", "Esperanto"],
    // Central & Eastern Europe
    ["Kocham cię", "Polish"],
    ["Miluji tě", "Czech"],
    ["Ľúbim ťa", "Slovak"],
    ["Szeretlek", "Hungarian"],
    ["Te iubesc", "Romanian"],
    ["Обичам те", "Bulgarian"],
    ["Я тебя люблю", "Russian"],
    ["Я тебе кохаю", "Ukrainian"],
    ["Я цябе кахаю", "Belarusian"],
    ["Volim te", "Croatian"],
    ["Волим те", "Serbian"],
    ["Ljubim te", "Slovenian"],
    ["Те сакам", "Macedonian"],
    ["Të dua", "Albanian"],
    ["Aš tave myliu", "Lithuanian"],
    ["Es tevi mīlu", "Latvian"],
    ["Ma armastan sind", "Estonian"],
    ["T'amu", "Corsican"],
    ["Ti tengu caru", "Sicilian"],
    // Africa
    ["Nakupenda", "Swahili"],
    ["Ngiyakuthanda", "Zulu"],
    ["Ndiyakuthanda", "Xhosa"],
    ["Ek is lief vir jou", "Afrikaans"],
    ["Mo nifẹ rẹ", "Yoruba"],
    ["A hụrụ m gị n'anya", "Igbo"],
    ["Ina son ka", "Hausa"],
    ["እወድሻለሁ", "Amharic"],
    ["Waan ku jeclahay", "Somali"],
    ["Tiako ianao", "Malagasy"],
    ["Ndinokuda", "Shona"],
    ["Ndagukunda", "Kinyarwanda"],
    ["Ke a go rata", "Setswana"],
    // Pacific & Indigenous Americas
    ["Aloha au iā ʻoe", "Hawaiian"],
    ["Aroha ahau ki a koe", "Māori"],
    ["Ou te alofa ia te oe", "Samoan"],
    ["ʻOku ou ʻofa atu", "Tongan"],
    ["Au domoni iko", "Fijian"],
    ["Ua here vau ia oe", "Tahitian"],
    ["Hu guaiya hao", "Chamorro"],
    ["Kuyayki", "Quechua"],
    ["Rohayhu", "Guaraní"],
    ["Nimitznequi", "Nahuatl"],
    ["Ayóóʼánííníshʼní", "Navajo"],
    ["Gvgeyu", "Cherokee"],
  ];

  const FW_PALETTES = [
    ["#ff4d7d", "#ffb3c6", "#fff0f5"],
    ["#ffd166", "#ff9ebb", "#fff8d6"],
    ["#9bf6ff", "#c77dff", "#ffffff"],
    ["#ff7597", "#ffd166", "#ffe5ec"],
  ];

  class SurpriseCutscene {
    constructor(audio, sprites, world, notifier) {
      this.audio = audio;
      this.sprites = sprites;
      this.world = world || null;
      this.notifier = notifier || null;

      this.overlay = document.getElementById("cutscene-overlay");
      this.canvas = document.getElementById("cutscene-canvas");
      this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
      this.elCaption = document.getElementById("cutscene-caption");
      this.elActions = document.getElementById("cutscene-actions");
      this.elBtnSnap = document.getElementById("btn-cutscene-snap");
      this.elBtnBack = document.getElementById("btn-cutscene-back");

      this.active = false;
      this.elapsed = 0;
      this.lastTs = 0;
      this.rafId = null;
      this.onExit = null;
      this.exiting = false;
      this.exitFade = 0;
      this._typeTimer = null;
      this._snapResetTimer = null;

      // 20% closer cinematic zoom across the entire cutscene!
      this.zoom = 1.20;
      this.viewW = window.innerWidth / this.zoom;
      this.viewH = window.innerHeight / this.zoom;
      this.stars = [];
      this.fireflies = [];
      this.lanterns = [];
      this.rockets = [];
      this.sparks = [];
      this.hearts = [];
      this.constellationItems = [];
      this.fireworkTimer = 0;
      this.lanternTimer = 0;
      this.heartTimer = 0;
      this.dialogueStage = 0;
      this.petSettledHearts = { cloud: false, chope: false, panda: false };
      this.showedActions = false;

      // Preload Cloud (left), Chope & Panda (right) walk + back-view tail-wagging sprites
      const loadImg = (src) => {
        const img = new Image();
        img.decoding = "async";
        img.src = src;
        if (typeof img.decode === "function") img.decode().catch(() => {});
        return img;
      };
      this.petAssets = {
        cloud: {
          walk: { img: loadImg("assets/sprites/cat_walk.png?v=6"), fw: 80, fh: 72, frames: 4, fps: 8.5 },
          back: { img: loadImg("assets/sprites/cat_back_watch.png?v=2"), fw: 80, fh: 72, frames: 4, fps: 3.4 },
          drawW: 76,
          drawH: 68,
        },
        chope: {
          walk: { img: loadImg("assets/sprites/chope_walk.png?v=1"), fw: 112, fh: 100, frames: 4, fps: 8.2 },
          back: { img: loadImg("assets/sprites/chope_back_watch.png?v=2"), fw: 112, fh: 100, frames: 4, fps: 5.4 },
          drawW: 86,
          drawH: 77,
        },
        panda: {
          walk: { img: loadImg("assets/sprites/panda_walk.png?v=1"), fw: 112, fh: 100, frames: 4, fps: 8.2 },
          back: { img: loadImg("assets/sprites/panda_back_watch.png?v=2"), fw: 112, fh: 100, frames: 4, fps: 5.9 },
          drawW: 86,
          drawH: 77,
        },
      };

      this._onResizeBound = () => this._resize();
      this._initStars();
      this._initFireflies();
      this._initConstellationLanguages();

      this.elBtnSnap?.addEventListener("click", () => {
        if (!this.active || this.exiting) return;
        this._savePolaroidMoment();
      });

      this.elBtnBack?.addEventListener("click", () => {
        if (!this.active || this.exiting) return;
        this.audio?.playOpen?.();
        this.exiting = true;
        this.exitFade = 0;
      });
    }

    _initStars() {
      this.stars = [];
      for (let i = 0; i < 110; i++) {
        this.stars.push({
          nx: Math.random(),
          ny: Math.random() * 0.72,
          size: i % 5 === 0 ? 3 : 2,
          phase: Math.random() * Math.PI * 2,
          speed: 1.8 + Math.random() * 2.4,
        });
      }
    }

    _initFireflies() {
      this.fireflies = [];
      for (let i = 0; i < 28; i++) {
        this.fireflies.push({
          nx: Math.random(),
          ny: 0.68 + Math.random() * 0.30,
          phase: Math.random() * Math.PI * 2,
          speed: 0.7 + Math.random() * 1.1,
          driftX: (Math.random() - 0.5) * 14,
          color: i % 3 === 0 ? "#ffb3c6" : "#ffe599",
          size: i % 4 === 0 ? 3 : 2,
        });
      }
    }

    /** Arrange all 100 drifting constellation languages cleanly into stratified sky bands */
    _initConstellationLanguages() {
      const rows = 8;
      const perRow = Math.ceil(CONSTELLATION_LANGUAGES.length / rows);
      this.constellationItems = CONSTELLATION_LANGUAGES.map(([text, sub], idx) => {
        const row = idx % rows;
        const col = Math.floor(idx / rows);
        const dir = row % 2 === 0 ? 1 : -1;
        // Stagger rows across upper sky (7%..61% of groundY) so they float like a starry river above Sean & Iza
        const ny = 0.075 + (row / (rows - 1)) * 0.525 + ((col % 3) - 1) * 0.011;
        const nx = (col + (row % 2) * 0.48 + ((idx * 7) % 10) * 0.018) / perRow;
        return {
          text,
          sub,
          nx,
          ny,
          dir,
          speed: (7.5 + (row % 3) * 3.2) * dir,
          color: TEXT_COLORS[(idx * 5 + row) % TEXT_COLORS.length],
          delay: 15.8 + (idx / CONSTELLATION_LANGUAGES.length) * 6.8,
          phase: idx * 0.73,
          depth: 0.62 + ((idx * 13) % 5) * 0.07,
        };
      });
    }

    _resize() {
      if (!this.canvas || !this.ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rawW = Math.max(280, window.innerWidth);
      const rawH = Math.max(240, window.innerHeight);

      // Apply +20% cinematic zoom cleanly while keeping short landscape phones well-framed
      this.zoom = rawH < 400 ? 1.12 : 1.20;
      this.viewW = rawW / this.zoom;
      this.viewH = rawH / this.zoom;
      this.canvas.width = Math.floor(rawW * dpr);
      this.canvas.height = Math.floor(rawH * dpr);
      this.ctx.setTransform(dpr * this.zoom, 0, 0, dpr * this.zoom, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
    }

    start(onExit) {
      if (!this.overlay || !this.canvas || !this.ctx) {
        onExit?.();
        return;
      }
      this._cancelTypewriter();
      this.onExit = onExit || null;
      this.active = true;
      this.exiting = false;
      this.exitFade = 0;
      this.elapsed = 0;
      this.lastTs = 0;
      this.rockets = [];
      this.sparks = [];
      this.hearts = [];
      this.lanterns = [];
      this.fireworkTimer = 0;
      this.lanternTimer = 0;
      this.heartTimer = 0;
      this.dialogueStage = 0;
      this.petSettledHearts = { cloud: false, chope: false, panda: false };
      this.fadedLastCaption = false;
      this.showedActions = false;

      this.elCaption?.classList.add("hidden");
      this.elCaption?.classList.remove("fading-out");
      if (this.elCaption) this.elCaption.textContent = "";
      this.elActions?.classList.add("hidden");
      if (this.elBtnSnap) this.elBtnSnap.textContent = "📸 Save Moment";

      this.overlay.classList.remove("hidden", "bars-in");
      this._resize();
      window.requestAnimationFrame(() => {
        this.overlay?.classList.add("bars-in");
      });
      window.addEventListener("resize", this._onResizeBound);
      window.addEventListener("orientationchange", this._onResizeBound);

      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }

    stop() {
      this.active = false;
      this._cancelTypewriter();
      if (this._snapResetTimer) {
        window.clearTimeout(this._snapResetTimer);
        this._snapResetTimer = null;
      }
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      window.removeEventListener("resize", this._onResizeBound);
      window.removeEventListener("orientationchange", this._onResizeBound);
      this.overlay?.classList.remove("bars-in");
      this.overlay?.classList.add("hidden");
      this.elCaption?.classList.add("hidden");
      this.elActions?.classList.add("hidden");
    }

    _cancelTypewriter() {
      if (this._typeTimer) {
        window.clearInterval(this._typeTimer);
        this._typeTimer = null;
      }
    }

    _setSubtitle(speaker, text, speakerCls = "sean") {
      if (!this.elCaption) return;
      this._cancelTypewriter();

      const safeSpeaker = String(speaker || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const fullText = String(text || "");
      const isGirl = speakerCls === "iza";

      this.elCaption.innerHTML = `<span class="explosion-speaker ${speakerCls}">${safeSpeaker}:</span> "<span class="cutscene-typed"></span>"`;
      const typedEl = this.elCaption.querySelector(".cutscene-typed");
      this.elCaption.classList.remove("hidden", "fade-in", "fading-out");
      void this.elCaption.offsetWidth;
      this.elCaption.classList.add("fade-in");

      let idx = 0;
      let nonSpace = 0;
      this._typeTimer = window.setInterval(() => {
        if (!this.active) {
          this._cancelTypewriter();
          return;
        }
        idx += 1;
        if (typedEl) typedEl.textContent = fullText.slice(0, idx);
        const ch = fullText[idx - 1];
        if (ch && ch !== " ") {
          nonSpace += 1;
          if (nonSpace % 3 === 1) {
            this.audio?.playTypeBlip?.(isGirl);
          }
        }
        if (idx >= fullText.length) {
          this._cancelTypewriter();
        }
      }, 34);
    }

    /** Save a clean Polaroid souvenir PNG of the live fireworks & 112-language cutscene! */
    _savePolaroidMoment() {
      if (!this.canvas) return;
      this.audio?.playShutter?.();

      const srcW = this.canvas.width || 1280;
      const srcH = this.canvas.height || 720;
      const pad = Math.round(Math.min(srcW, srcH) * 0.045);
      const bottomPad = Math.round(Math.min(srcW, srcH) * 0.16);
      const outW = srcW + pad * 2;
      const outH = srcH + pad + bottomPad;

      const polaroid = document.createElement("canvas");
      polaroid.width = outW;
      polaroid.height = outH;
      const pctx = polaroid.getContext("2d");

      // Warm cream Polaroid paper frame
      pctx.fillStyle = "#fff9f2";
      pctx.fillRect(0, 0, outW, outH);
      pctx.drawImage(this.canvas, pad, pad, srcW, srcH);

      // Subtle inner photo border
      pctx.strokeStyle = "rgba(42, 24, 58, 0.22)";
      pctx.lineWidth = Math.max(2, Math.round(pad * 0.08));
      pctx.strokeRect(pad, pad, srcW, srcH);

      // Sweet Polaroid handwritten-style caption & date
      const his = (window.SITE_CONTENT && window.SITE_CONTENT.hisName) || "Sean";
      const her = (window.SITE_CONTENT && window.SITE_CONTENT.herName) || "Iza";
      const today = new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      const captionSize = Math.max(18, Math.round(bottomPad * 0.28));
      const dateSize = Math.max(12, Math.round(bottomPad * 0.17));

      pctx.textAlign = "center";
      pctx.textBaseline = "middle";
      pctx.fillStyle = "#3a1e46";
      pctx.font = `700 ${captionSize}px "Pixelify Sans", "Quicksand", sans-serif`;
      pctx.fillText(`${his} & ${her} ♥ Forever Under the Sky`, outW / 2, pad + srcH + bottomPad * 0.42);

      pctx.fillStyle = "#9b6b88";
      pctx.font = `600 ${dateSize}px "Quicksand", sans-serif`;
      pctx.fillText(today, outW / 2, pad + srcH + bottomPad * 0.74);

      try {
        const link = document.createElement("a");
        link.download = "sean-and-iza-surprise-moment.png";
        link.href = polaroid.toDataURL("image/png");
        document.body.appendChild(link);
        link.click();
        link.remove();
      } catch (_) {}
      this.notifier?.notify("milestone", `${her} downloaded the fireworks Polaroid keepsake! 📸🎆`, { key: "cutscene-save-moment" });

      if (this.elBtnSnap) {
        this.elBtnSnap.textContent = "✓ Saved! ♥";
        if (this._snapResetTimer) window.clearTimeout(this._snapResetTimer);
        this._snapResetTimer = window.setTimeout(() => {
          if (this.elBtnSnap) this.elBtnSnap.textContent = "📸 Save Moment";
        }, 2200);
      }
    }

    _spawnSkyLantern() {
      const W = this.viewW;
      const groundY = this.viewH - this._getGroundHeight();
      this.lanterns.push({
        x: W * (0.06 + Math.random() * 0.88),
        y: groundY - 8 - Math.random() * 24,
        vy: -(14 + Math.random() * 14),
        vx: (Math.random() - 0.5) * 8,
        swayPhase: Math.random() * Math.PI * 2,
        scale: 0.75 + Math.random() * 0.55,
        alpha: 0,
      });
    }

    _getGroundHeight() {
      return this.viewH < 420 ? 64 : 88;
    }

    _launchFirework(isHeart = true, forcedNx = null) {
      const W = this.viewW;
      const H = this.viewH;
      const groundY = H - this._getGroundHeight();
      const nx = forcedNx !== null ? forcedNx : 0.12 + Math.random() * 0.76;
      const x = W * nx;
      const startY = groundY - 4;
      const targetY = groundY * (0.14 + Math.random() * 0.34);
      const pal = FW_PALETTES[Math.floor(Math.random() * FW_PALETTES.length)];
      this.rockets.push({
        x,
        y: startY,
        vx: (Math.random() - 0.5) * 26,
        vy: -(320 + Math.random() * 120),
        targetY,
        isHeart,
        palette: pal,
      });
    }

    _explodeFirework(rocket) {
      this.audio?.playFirework?.();
      const scale = Math.min(0.95, Math.max(0.58, this.viewW / 800));
      if (rocket.isHeart) {
        for (let i = 0; i < HEART_OFFSETS.length; i++) {
          const [ox, oy] = HEART_OFFSETS[i];
          const spd = (24 + Math.random() * 7) * scale;
          this.sparks.push({
            x: rocket.x,
            y: rocket.y,
            vx: ox * spd + (Math.random() - 0.5) * 6,
            vy: oy * spd + (Math.random() - 0.5) * 6,
            color: rocket.palette[i % rocket.palette.length],
            size: this.viewW < 460 ? 2.5 : 3.5,
            life: 1.5 + Math.random() * 0.45,
            maxLife: 1.95,
          });
        }
      } else {
        const count = 24;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + Math.random() * 0.18;
          const spd = (48 + Math.random() * 64) * scale;
          this.sparks.push({
            x: rocket.x,
            y: rocket.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            color: rocket.palette[i % rocket.palette.length],
            size: this.viewW < 460 ? 2.5 : 3.5,
            life: 1.25 + Math.random() * 0.45,
            maxLife: 1.7,
          });
        }
      }
      for (let j = 0; j < 10; j++) {
        const a = Math.random() * Math.PI * 2;
        const spd = (28 + Math.random() * 48) * scale;
        this.sparks.push({
          x: rocket.x,
          y: rocket.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          color: "#fff8d6",
          size: 2.5,
          life: 0.8 + Math.random() * 0.35,
          maxLife: 1.15,
        });
      }
    }

    _spawnCutsceneHeart(x, y) {
      const cols = ["#ff4d7d", "#ff7597", "#ffb3c6", "#ffd166"];
      this.hearts.push({
        x: x + (Math.random() - 0.5) * 30,
        y,
        vx: (Math.random() - 0.5) * 16,
        vy: -(20 + Math.random() * 20),
        life: 1.9 + Math.random() * 0.8,
        maxLife: 2.7,
        size: this.viewW < 460 ? 1.8 : 2.2,
        color: cols[Math.floor(Math.random() * cols.length)],
      });
    }

    _update(dt) {
      this.elapsed += dt;
      const t = this.elapsed;

      // Fireworks begin rising at 9.6s right before they turn around (10.8s)
      if (t >= 9.6) {
        this.fireworkTimer -= dt;
        if (this.fireworkTimer <= 0) {
          const isEarly = t < 15.0;
          this._launchFirework(Math.random() < 0.62);
          if (isEarly && Math.random() < 0.45) {
            this._launchFirework(Math.random() < 0.5);
          }
          this.fireworkTimer = isEarly ? 0.82 + Math.random() * 0.42 : 1.15 + Math.random() * 0.72;
        }
      }

      // Floating golden sky lanterns begin drifting gently behind the hills at 6.5s!
      if (t >= 6.5) {
        this.lanternTimer -= dt;
        if (this.lanternTimer <= 0 && this.lanterns.length < 18) {
          this._spawnSkyLantern();
          this.lanternTimer = 1.35 + Math.random() * 1.1;
        }
      }
      for (let i = this.lanterns.length - 1; i >= 0; i--) {
        const l = this.lanterns[i];
        l.y += l.vy * dt;
        l.x += (l.vx + Math.sin(t * 1.1 + l.swayPhase) * 6) * dt;
        l.alpha = Math.min(1, l.alpha + dt * 0.7);
        if (l.y < -40) {
          this.lanterns.splice(i, 1);
        }
      }

      // 4-Beat Emotional Two-Way Dialogue Arc (Typewriter + Soft Speech Pips!)
      const his = (window.SITE_CONTENT && window.SITE_CONTENT.hisName) || "Sean";
      const her = (window.SITE_CONTENT && window.SITE_CONTENT.herName) || "Iza";
      if (this.dialogueStage === 0 && t >= 3.2) {
        this.dialogueStage = 1;
        this._setSubtitle(her, "Where are we...? Everything feels so peaceful...", "iza");
      } else if (this.dialogueStage === 1 && t >= 8.6) {
        this.dialogueStage = 2;
        this._setSubtitle(his, "Just you and me under the sky, Baby.", "sean");
      } else if (this.dialogueStage === 2 && t >= 12.6) {
        this.dialogueStage = 3;
        this.audio?.playHeart?.();
        this._setSubtitle(his, "I love you, Baby ♥", "sean");
      } else if (this.dialogueStage === 3 && t >= 15.1) {
        this.dialogueStage = 4;
        this.audio?.playHeart?.();
        this._setSubtitle(his, "I love you, Baby... in every language, forever ♥", "sean");
      }

      // Floating cozy pixel hearts once they hold hands (8.3s+) + gentle family hearts when pets settle!
      if (t >= 8.3) {
        this.heartTimer -= dt;
        if (this.heartTimer <= 0) {
          const groundY = this.viewH - this._getGroundHeight();
          const sc = this._getCharScale();
          this._spawnCutsceneHeart(this.viewW * 0.5, groundY - 128 * sc);
          // Occasional tiny family heart from Cloud, Chope, or Panda after they arrive
          if (t >= 20.0 && Math.random() < 0.45) {
            const offsets = [-Math.min(this.viewW * 0.255, 114 * sc), Math.min(this.viewW * 0.235, 108 * sc), Math.min(this.viewW * 0.395, 178 * sc)];
            const ox = offsets[Math.floor(Math.random() * offsets.length)];
            this._spawnCutsceneHeart(this.viewW * 0.5 + ox, groundY - 68 * sc);
          }
          this.heartTimer = t >= 13.9 ? 0.58 : 0.95;
        }
      }

      // Gently fade out the final subtitle (~22.3s) right before opening up the full-bleed sky
      if (t >= 22.3 && !this.fadedLastCaption) {
        this.fadedLastCaption = true;
        this.elCaption?.classList.add("fading-out");
      }

      // Smoothly slide the top & bottom letterbox bars back out and reveal "📸 Save Moment" & "← Go Back" (~23.0s)
      if (t >= 23.0 && !this.showedActions) {
        this.showedActions = true;
        this.elCaption?.classList.add("hidden");
        this.elCaption?.classList.remove("fading-out");
        this.overlay?.classList.remove("bars-in");
        this.elActions?.classList.remove("hidden");
      }

      // Update firework rockets
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 105 * dt;
        if (r.y <= r.targetY || r.vy >= -20) {
          this._explodeFirework(r);
          this.rockets.splice(i, 1);
        }
      }

      // Update firework sparks
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.life -= dt;
        if (sp.life <= 0) {
          this.sparks.splice(i, 1);
          continue;
        }
        sp.vx *= 0.965;
        sp.vy = sp.vy * 0.965 + 40 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
      }

      // Update floating hearts
      for (let i = this.hearts.length - 1; i >= 0; i--) {
        const h = this.hearts[i];
        h.life -= dt;
        if (h.life <= 0) {
          this.hearts.splice(i, 1);
          continue;
        }
        h.x += h.vx * dt;
        h.y += h.vy * dt;
      }

      // Smooth fade back to main world when user clicks "Go Back"
      if (this.exiting) {
        this.exitFade += dt * 1.65;
        if (this.exitFade >= 1) {
          const cb = this.onExit;
          this.stop();
          cb?.();
        }
      }
    }

    _getCharScale() {
      const W = this.viewW;
      const H = this.viewH;
      // Note: canvas itself is already zoomed +20%, so scale stays crisp & balanced!
      if (H < 360) return 0.80;
      if (W < 420) return 0.94;
      if (W >= 950 && H >= 580) return 1.12;
      return 1.0;
    }

    /** Smooth cinematic camera push-in (>= 1.00 so full-bleed sky & ground never show edge gaps!) */
    _getCameraPush(t) {
      const smooth = (a, b, u) => {
        const c = Math.max(0, Math.min(1, u));
        const s = c * c * (3 - 2 * c);
        return a + (b - a) * s;
      };
      if (t < 8.3) return smooth(1.00, 1.03, t / 8.3);
      if (t < 14.5) return smooth(1.03, 1.11, (t - 8.3) / 6.2);
      if (t < 19.5) return smooth(1.11, 1.00, (t - 14.5) / 5.0);
      return 1.00;
    }

    _drawSkyLanterns(ctx) {
      for (let i = 0; i < this.lanterns.length; i++) {
        const l = this.lanterns[i];
        const x = Math.round(l.x);
        const y = Math.round(l.y);
        const s = l.scale;
        ctx.save();
        ctx.globalAlpha = l.alpha * 0.92;
        const glowR = 20 * s;
        const grad = ctx.createRadialGradient(x, y, 2, x, y, glowR);
        grad.addColorStop(0, "rgba(255, 224, 130, 0.58)");
        grad.addColorStop(0.5, "rgba(255, 166, 77, 0.22)");
        grad.addColorStop(1, "rgba(255, 140, 60, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, glowR, 0, Math.PI * 2);
        ctx.fill();

        const lw = Math.round(8 * s);
        const lh = Math.round(11 * s);
        ctx.fillStyle = "#ff9f43";
        ctx.fillRect(x - lw / 2, y - lh / 2, lw, lh);
        ctx.fillStyle = "#ffeaa7";
        ctx.fillRect(x - lw * 0.3, y - lh * 0.25, Math.max(2, lw * 0.6), Math.max(3, lh * 0.55));
        ctx.fillStyle = "#7a3b18";
        ctx.fillRect(x - lw / 2, y - lh / 2, lw, Math.max(1, Math.round(1.5 * s)));
        ctx.restore();
      }
    }

    _drawMeadowFireflies(ctx, W, groundY, t) {
      for (let i = 0; i < this.fireflies.length; i++) {
        const f = this.fireflies[i];
        const fx = ((f.nx * W + Math.sin(t * f.speed + f.phase) * 18 + t * f.driftX * 0.25) % W + W) % W;
        const fy = f.ny * groundY + Math.cos(t * f.speed * 1.2 + f.phase) * 8;
        const pulse = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(t * 2.8 + f.phase));
        ctx.save();
        ctx.globalAlpha = pulse * 0.85;
        ctx.fillStyle = f.color;
        ctx.fillRect(Math.round(fx), Math.round(fy), f.size, f.size);
        ctx.globalAlpha = pulse * 0.28;
        ctx.beginPath();
        ctx.arc(fx + f.size * 0.5, fy + f.size * 0.5, f.size * 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _render() {
      const ctx = this.ctx;
      const W = this.viewW;
      const H = this.viewH;
      const t = this.elapsed;
      const groundH = this._getGroundHeight();
      const groundY = H - groundH;
      const sc = this._getCharScale();
      const camX = 1800 + Math.sin(t * 0.08) * 14;
      const push = this._getCameraPush(t);

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      // Apply slow cinematic camera push-in anchored smoothly at center-horizon around Sean & Iza!
      const anchorX = W * 0.5;
      const anchorY = groundY - 24 * sc;
      ctx.translate(anchorX, anchorY);
      ctx.scale(push, push);
      ctx.translate(-anchorX, -anchorY);

      // 1. Exact World Background (sky gradient, stars, sun/moon, clouds, far mountains, mid hills)
      //    Cleanly WITHOUT trees, lamp posts, stalls, signs, or benches!
      if (this.world && typeof this.world.drawBackground === "function") {
        this.world.drawBackground(ctx, camX, W, H, t, groundH, { noProps: true });
      } else {
        const sky = ctx.createLinearGradient(0, 0, 0, groundY);
        sky.addColorStop(0, "#241942");
        sky.addColorStop(0.5, "#4a2c6b");
        sky.addColorStop(1, "#9c4d7e");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, groundY);
      }

      // 1b. Gentle starry twilight sky veil once fireworks & 112-language sky bloom
      //     (makes fireworks & glowing languages pop even if world is in bright Morning/Sunset!)
      if (t >= 9.2) {
        const mode = this.world?.timeOfDay || "sunset";
        const maxVeil = mode === "morning" ? 0.56 : mode === "sunset" ? 0.34 : 0.14;
        const veilProgress = Math.min(1, (t - 9.2) / 3.4);
        const veilAlpha = maxVeil * veilProgress;
        if (veilAlpha > 0.005) {
          const veil = ctx.createLinearGradient(0, 0, 0, groundY);
          veil.addColorStop(0, `rgba(10, 8, 28, ${(veilAlpha * 1.15).toFixed(3)})`);
          veil.addColorStop(0.75, `rgba(22, 14, 46, ${(veilAlpha * 0.85).toFixed(3)})`);
          veil.addColorStop(1, `rgba(30, 16, 52, ${(veilAlpha * 0.35).toFixed(3)})`);
          ctx.fillStyle = veil;
          ctx.fillRect(0, 0, W, groundY);
        }

        // Extra twinkling starlight across the upper sky during the fireworks finale
        for (let i = 0; i < this.stars.length; i++) {
          const st = this.stars[i];
          const tw = (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase))) * veilProgress * 0.85;
          ctx.fillStyle = `rgba(255, 248, 224, ${tw.toFixed(2)})`;
          ctx.fillRect(Math.round(st.nx * W), Math.round(st.ny * groundY), st.size, st.size);
        }
      }

      // 2. Floating golden sky lanterns + fireworks rockets & sparkling pixel bursts across the sky
      this._drawSkyLanterns(ctx);
      for (let i = 0; i < this.rockets.length; i++) {
        const r = this.rockets[i];
        ctx.fillStyle = "#fff8d6";
        ctx.fillRect(Math.round(r.x - 2), Math.round(r.y - 4), 4, 8);
        ctx.fillStyle = "rgba(255, 209, 102, 0.55)";
        ctx.fillRect(Math.round(r.x - 1), Math.round(r.y + 4), 2, 12);
      }
      for (let i = 0; i < this.sparks.length; i++) {
        const sp = this.sparks[i];
        const a = Math.max(0, Math.min(1, sp.life / (sp.maxLife * 0.5)));
        ctx.globalAlpha = a;
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
      }
      ctx.globalAlpha = 1;

      // 3. 112 Authentic "I Love You" phrases shimmering in layered starry constellations!
      if (t >= 15.2) {
        this._drawMultilingualSky(ctx, W, groundY, t);
      }

      // 4. Exact World Pixel Ground & Blooming Meadow Flowers
      if (this.world && typeof this.world.drawGround === "function") {
        this.world.drawGround(ctx, camX, W, H, groundH);
      } else {
        ctx.fillStyle = "#4e8075";
        ctx.fillRect(0, groundY, W, groundH);
      }

      // 5. Sean & Iza Slow Dramatic Choreography + Cloud (left), Chope & Panda (right) joining to watch fireworks!
      this._drawCoupleActors(ctx, W, groundY, t, sc);
      this._drawPetSpectators(ctx, W, groundY, t, sc);

      // 5b. Warm glowing meadow fireflies drifting softly around the couple & pets
      this._drawMeadowFireflies(ctx, W, groundY, t);

      // 6. Soft rising pixel hearts above Sean, Iza & their pet family
      if (PW.drawPixelHeart) {
        for (let i = 0; i < this.hearts.length; i++) {
          const h = this.hearts[i];
          const a = Math.max(0, Math.min(1, h.life / (h.maxLife * 0.45)));
          PW.drawPixelHeart(ctx, h.x, h.y, h.size, h.color, a);
        }
      }

      // 7. Opening white-gold explosion fade-in (0.0s .. 1.5s) & exit fade-out
      if (t < 1.5) {
        const alpha = Math.max(0, 1 - t / 1.5);
        ctx.fillStyle = `rgba(255, 250, 238, ${alpha.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }
      if (this.exiting && this.exitFade > 0) {
        ctx.fillStyle = `rgba(12, 8, 24, ${Math.min(1, this.exitFade).toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
    }

    _drawMultilingualSky(ctx, W, groundY, t) {
      const isSmall = W < 480 || groundY < 320;
      const skySpan = Math.max(W * 2.5, 1950);

      // Layer A: 100 drifting starry constellation phrases softly gliding across the upper sky
      const smallFont = isSmall ? 9.5 : W >= 900 ? 12.5 : 11;
      const smallSub = isSmall ? 6.5 : 7.5;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < this.constellationItems.length; i++) {
        const item = this.constellationItems[i];
        if (t < item.delay) continue;
        const age = t - item.delay;
        const fadeIn = Math.min(1, age / 1.4);

        // Seamless wrapping starry drift across the sky dome
        const rawX = (item.nx * skySpan + (t - 15.0) * item.speed) % skySpan;
        const wrappedX = ((rawX + skySpan) % skySpan) - (skySpan - W) * 0.5;
        if (wrappedX < -95 || wrappedX > W + 95) continue;

        const floatY = Math.sin(t * 1.15 + item.phase) * 3.0;
        const ly = Math.round(item.ny * groundY + floatY);
        const twinkle = 0.72 + 0.28 * Math.sin(t * 2.1 + item.phase);

        // Gentle fade near screen edges so phrases glide softly in and out
        const edgeFade = Math.min(1, Math.min(wrappedX + 40, W + 40 - wrappedX) / 70);
        if (edgeFade <= 0.02) continue;

        ctx.save();
        ctx.globalAlpha = fadeIn * twinkle * item.depth * edgeFade;
        ctx.shadowColor = item.color;
        ctx.shadowBlur = 7;
        ctx.fillStyle = item.color;
        ctx.font = `700 ${smallFont}px "Pixelify Sans", "Noto Sans", sans-serif`;
        ctx.fillText(item.text, Math.round(wrappedX), ly);

        ctx.shadowBlur = 0;
        ctx.globalAlpha = fadeIn * 0.45 * item.depth * edgeFade;
        ctx.fillStyle = "#efe2ff";
        ctx.font = `600 ${smallSub}px "Pixelify Sans", sans-serif`;
        ctx.fillText(item.sub, Math.round(wrappedX), ly + smallFont * 0.74);
        ctx.restore();
      }

      // Layer B: 12 Hero spotlight "I love you" phrases glowing clearly in front!
      const heroFont = isSmall ? 13 : W >= 900 ? 19 : 16;
      const heroSub = isSmall ? 7.5 : 9.5;
      for (let i = 0; i < HERO_LANGUAGES.length; i++) {
        const item = HERO_LANGUAGES[i];
        if (t < item.delay) continue;
        const age = t - item.delay;
        const fadeIn = Math.min(1, age / 1.25);
        const floatY = Math.sin(t * 1.4 + i * 0.85) * 3.5;
        const twinkle = 0.84 + 0.16 * Math.sin(t * 2.5 + i * 1.2);

        const lx = Math.round(Math.max(54, Math.min(W - 54, item.nx * W)));
        const ly = Math.round(item.ny * groundY + floatY);

        ctx.save();
        ctx.globalAlpha = fadeIn * twinkle;
        ctx.shadowColor = item.color;
        ctx.shadowBlur = 13;
        ctx.fillStyle = item.color;
        ctx.font = `700 ${heroFont}px "Pixelify Sans", "Noto Sans", sans-serif`;
        ctx.fillText(item.text, lx, ly);

        ctx.shadowBlur = 0;
        ctx.globalAlpha = fadeIn * 0.72;
        ctx.fillStyle = "#fff1fa";
        ctx.font = `600 ${heroSub}px "Pixelify Sans", sans-serif`;
        ctx.fillText(item.sub, lx, ly + heroFont * 0.72);
        ctx.restore();
      }
    }

    _drawCoupleActors(ctx, W, groundY, t, sc) {
      const centerX = W * 0.5;
      const singleW = 77 * sc;
      const singleH = 158 * sc;
      const coupleW = 153 * sc;
      const coupleH = 158 * sc;

      const drawShadow = (cx, rx) => {
        ctx.fillStyle = "rgba(10, 6, 22, 0.38)";
        ctx.beginPath();
        ctx.ellipse(Math.round(cx), groundY + 3, rx * sc, 5.5 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
      };

      if (t < 8.3) {
        // Beat 1: Slow, tender, dramatic walk toward each other (1.5s .. 8.3s = 6.8 seconds!)
        const walkProgress = Math.max(0, Math.min(1, (t - 1.5) / 6.8));
        // Gentle cinematic ease-in-out
        const ease =
          walkProgress < 0.5
            ? 2 * walkProgress * walkProgress
            : 1 - Math.pow(-2 * walkProgress + 2, 2) / 2;

        const startSpread = Math.min(W * 0.37, 250 * sc);
        const endGap = 24 * sc;
        const boyX = centerX - (startSpread - (startSpread - endGap) * ease);
        const girlX = centerX + (startSpread - (startSpread - endGap) * ease);

        const isWalking = walkProgress > 0.01 && walkProgress < 0.985;
        const boySheet = isWalking ? this.sprites?.sheets?.boy?.walk : this.sprites?.sheets?.boy?.idle;
        const girlSheet = isWalking ? this.sprites?.sheets?.girl?.walk : this.sprites?.sheets?.girl?.idle;

        // Deliberately slow dramatic footstep cadence (4.4 fps instead of 7.5 fps)
        const frameIdx = isWalking ? Math.floor(t * 4.4) % 8 : Math.floor(t * 3.0) % 4;
        const bob = isWalking ? -Math.abs(Math.sin(t * 5.6)) * 1.8 * sc : 0;

        drawShadow(boyX, 22);
        drawShadow(girlX, 22);

        if (boySheet && boySheet.img && boySheet.img.complete) {
          ctx.save();
          ctx.translate(Math.round(boyX), Math.round(groundY + bob));
          ctx.drawImage(
            boySheet.img,
            (frameIdx % boySheet.frames) * boySheet.frameWidth,
            0,
            boySheet.frameWidth,
            boySheet.frameHeight,
            -singleW / 2,
            -singleH,
            singleW,
            singleH
          );
          ctx.restore();
        }
        if (girlSheet && girlSheet.img && girlSheet.img.complete) {
          ctx.save();
          ctx.translate(Math.round(girlX), Math.round(groundY + bob));
          ctx.scale(-1, 1);
          ctx.drawImage(
            girlSheet.img,
            (frameIdx % girlSheet.frames) * girlSheet.frameWidth,
            0,
            girlSheet.frameWidth,
            girlSheet.frameHeight,
            -singleW / 2,
            -singleH,
            singleW,
            singleH
          );
          ctx.restore();
        }
      } else if (t < 10.8) {
        // Beat 2: Holding hands warmly together facing front as first fireworks soar!
        drawShadow(centerX, 34);
        const hugSheet = this.sprites?.coupleSheets?.hug;
        if (hugSheet && hugSheet.img && hugSheet.img.complete) {
          const breath = Math.sin(t * 2.4) * 0.01;
          ctx.save();
          ctx.translate(Math.round(centerX), groundY);
          ctx.scale(1 - breath * 0.5, 1 + breath);
          ctx.drawImage(
            hugSheet.img,
            1 * hugSheet.frameWidth,
            0,
            hugSheet.frameWidth,
            hugSheet.frameHeight,
            -coupleW / 2,
            -coupleH,
            coupleW,
            coupleH
          );
          ctx.restore();
        }
      } else {
        // Beat 3 & 4: Back view gazing up at the fireworks while STILL holding hands!
        // Frame 0 (10.8s .. 13.9s): Looking up together holding hands
        // Frame 1 (13.9s+): Iza tenderly tilts her head onto Sean's shoulder!
        drawShadow(centerX, 36);
        const backSheet = this.sprites?.coupleSheets?.backFireworks;
        if (backSheet && backSheet.img && backSheet.img.complete) {
          const frameIdx = t >= 13.9 ? 1 : 0;
          const breath = Math.sin(t * 2.1) * 0.008;
          ctx.save();
          ctx.translate(Math.round(centerX), groundY);
          ctx.scale(1 - breath * 0.4, 1 + breath);
          ctx.drawImage(
            backSheet.img,
            frameIdx * backSheet.frameWidth,
            0,
            backSheet.frameWidth,
            backSheet.frameHeight,
            -coupleW / 2,
            -coupleH,
            coupleW,
            coupleH
          );
          ctx.restore();
        }
      }
    }

    /** Cloud (1 on the left), Chope & Panda (2 on the right) trot in a few seconds later & sit in back view wagging tails! */
    _drawPetSpectators(ctx, W, groundY, t, sc) {
      if (t < 15.5) return;
      const centerX = W * 0.5;
      // 1 animal on the left (Cloud), 2 animals on the right (Chope & Panda) — responsive for narrow phones too!
      const leftGap = Math.min(W * 0.255, 114 * sc);
      const rightGap1 = Math.min(W * 0.235, 108 * sc);
      const rightGap2 = Math.min(W * 0.395, 178 * sc);

      const specs = [
        {
          key: "cloud",
          fromSide: -1, // enters from left -> sits left of Sean
          enterT: 15.6,
          arriveT: 18.2,
          targetX: centerX - leftGap,
          phaseOffset: 0.0,
        },
        {
          key: "chope",
          fromSide: 1, // enters from right -> sits right of Iza
          enterT: 16.1,
          arriveT: 18.8,
          targetX: centerX + rightGap1,
          phaseOffset: 0.45,
        },
        {
          key: "panda",
          fromSide: 1, // enters from right -> sits beside Chope
          enterT: 16.7,
          arriveT: 19.7,
          targetX: centerX + rightGap2,
          phaseOffset: 1.35,
        },
      ];

      const wagCycle = [0, 1, 2, 3, 2, 1];

      for (let i = 0; i < specs.length; i++) {
        const sp = specs[i];
        if (t < sp.enterT) continue;
        const asset = this.petAssets[sp.key];
        if (!asset) continue;

        const drawW = asset.drawW * sc;
        const drawH = asset.drawH * sc;
        const startX = sp.fromSide < 0 ? -drawW * 0.8 : W + drawW * 0.8;

        const arrived = t >= sp.arriveT;
        let x = sp.targetX;
        let bob = 0;
        let flipX = 1;
        let strip = asset.back;
        let frameIdx = 0;

        if (!arrived) {
          const u = Math.max(0, Math.min(1, (t - sp.enterT) / (sp.arriveT - sp.enterT)));
          // Smooth eager trot slowing gently as they reach their spot beside Sean & Iza
          const ease = 1 - Math.pow(1 - u, 2.0);
          x = startX + (sp.targetX - startX) * ease;
          strip = asset.walk;
          flipX = sp.fromSide < 0 ? 1 : -1; // walk sprites default face right
          frameIdx = Math.floor((t - sp.enterT) * strip.fps) % strip.frames;
          bob = -Math.abs(Math.sin((t - sp.enterT) * 10.5)) * 2.4 * sc;
        } else {
          // Settled in back view gazing up at the fireworks while wagging tail happily!
          if (!this.petSettledHearts[sp.key]) {
            this.petSettledHearts[sp.key] = true;
            this._spawnCutsceneHeart(sp.targetX, groundY - drawH * 0.92);
            this._spawnCutsceneHeart(sp.targetX + (sp.fromSide < 0 ? 8 : -8), groundY - drawH * 1.04);
          }
          const watchT = t - sp.arriveT + sp.phaseOffset;
          const idx = Math.floor(watchT * strip.fps) % wagCycle.length;
          frameIdx = wagCycle[idx];
          // Tiny excited bounce/breathing settle when looking up at the bursting fireworks
          const settleHop = t - sp.arriveT < 0.22 ? -Math.sin(((t - sp.arriveT) / 0.22) * Math.PI) * 4 * sc : 0;
          bob = settleHop;
        }

        // Soft ground shadow
        ctx.fillStyle = "rgba(10, 6, 22, 0.34)";
        ctx.beginPath();
        ctx.ellipse(Math.round(x), groundY + 2, drawW * 0.28, 4.2 * sc, 0, 0, Math.PI * 2);
        ctx.fill();

        if (strip && strip.img && strip.img.complete && strip.img.naturalWidth > 0) {
          const breath = arrived ? Math.sin(t * 2.5 + sp.phaseOffset) * 0.015 : 0;
          ctx.save();
          ctx.translate(Math.round(x), Math.round(groundY + 2 + bob));
          ctx.scale(flipX * (1 - breath * 0.5), 1 + breath);
          ctx.drawImage(
            strip.img,
            frameIdx * strip.fw,
            0,
            strip.fw,
            strip.fh,
            -drawW / 2,
            -drawH,
            drawW,
            drawH
          );
          ctx.restore();
        }
      }
    }

    _loop(ts) {
      if (!this.active) return;
      if (!this.lastTs) this.lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this._update(dt);
      this._render();
      if (this.active) {
        this.rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
      }
    }
  }

  PW.SurpriseCutscene = SurpriseCutscene;
})(window.PixelWorld);
