# Our Pixel World ♥

A cozy, mobile-friendly pixel-art side-scrolling interactive website built as a romantic gift. Built with **100% static HTML, CSS, and vanilla JavaScript (HTML5 Canvas)** — no backend, no build step, and ready for free hosting on **GitHub Pages**.

---

## Features

- **Crisp Pixel-Art Characters**: Custom sliced transparent sprites (`assets/boy.png` & `assets/girl.png`) rendered with `image-rendering: pixelated` and `imageSmoothingEnabled = false`.
- **Smooth Controls (Desktop & Mobile)**:
  - Move: `A` / `D` or `←` / `→` (or on-screen touch buttons on phones/tablets)
  - Jump: `Space`, `W`, or `↑`
  - Interact: `E` / `Enter` or tap `♥`
  - Switch Character (optional): `C` or click **Play: Girl / Boy** in the top bar
  - Mute/Unmute Audio: `M` or click **♪ ON / OFF**
- **Couple Interactions**: Walk close together to trigger a **Hug** or **Kiss** (~3s animation with rosy blush, locked controls, floating messages, and heart bursts).
- **Piggyback Carry Mechanic**: Jump and land on top of the boy's head/back to hop on for a piggyback ride! Control transfers to him at a cozy bouncy pace. Press **Jump** (`Space`), **E**, or tap **Get Down** to hop safely back onto the ground.
- **5 Editable World Sections + Mini-Map**:
  1. **Our Story** — timeline of favorite memories
  2. **Photo Gallery** — framed Polaroid photo wall
  3. **Love Letters** — interactive openable notes
  4. **Our Playlist** — built-in music-box previews + Spotify/YouTube links or local MP3s
  5. **Future Plans & Surprise** — bucket list + interactive revealable gift voucher
- **Cozy Sunset Atmosphere & Audio**: Multi-layer parallax twilight sky, stars, drifting clouds, hills, sakura trees, warm lamps, fireflies, falling petals, and Web Audio music-box BGM/SFX (unlocked after clicking **Start**).

---

## How to Run Locally

Because this is a pure static site with relative asset paths and no ES-module CORS blockers:

1. **Easiest way**: Simply double-click `index.html` to open it in any modern browser!
2. **Optional local server** (nice for testing mobile devices on the same Wi-Fi):
   ```bash
   python -m http.server 8000
   ```
   Then visit `http://localhost:8000` in your browser.

> Note: Python is **never** required for the website itself to run — it is only an optional convenience for a local preview server or re-running `tools/slice_assets.py`.

---

## How to Personalize Everything

Open **`data/content.js`** in any text editor. Everything you need to customize lives in that single file:

- **Her name & special date**: Edit `herName`, `hisName`, `specialDate`, and `introTagline` at the top.
- **Our Story**: Edit the `timeline` array inside the `story` section.
- **Photo Gallery**:
  1. Copy your photos into `assets/photos/` (e.g., `assets/photos/photo1.jpg`).
  2. In `data/content.js`, set `src: "assets/photos/photo1.jpg"` on each photo card and update its title, date, and caption.
- **Love Letters**: Edit or add objects inside the `letters` array.
- **Our Playlist**:
  - Update track titles, artists, notes, and `externalUrl` (Spotify / YouTube links).
  - Optionally drop `.mp3` files into `assets/audio/` and set `audioSrc: "assets/audio/song1.mp3"`.
  - Or paste a Spotify/YouTube embed URL into `embedUrl`.
- **Custom Background Music & Sound Effects**:
  - Drop audio files into `assets/audio/` and update the `audio` block at the top of `data/content.js` (`bgm`, `sfxJump`, `sfxHug`, `sfxKiss`, `sfxCarry`, `sfxOpen`). Leave any entry as `null` to keep the built-in soft music-box synthesizer.
- **Future Plans & Surprise**: Edit `futurePlans` and `surpriseBox` (title, message, and coupon code).

---

## Upgrading to Real Sprite Sheets Later

Right now, `js/sprites.js` simulates animations (breathing, walk bounce, jump squash/stretch, hug/kiss lean, blush) from `assets/boy.png` and `assets/girl.png`.

When you have custom pixel-art sprite sheets ready:

1. Export each animation as a **horizontal strip PNG** with transparent background, placed in `assets/sprites/`.
2. Recommended frame spec (matching the sliced base sprites):
   - **Frame size**: `280 × 640` px (or any uniform `W × H` aspect ratio ~`7:16`)
   - **Feet alignment**: Character's shoes should touch the bottom edge of every frame, horizontally centered.
   - **Recommended file names & frame counts**:

| File Name | Action | Suggested Frames | FPS |
| :--- | :--- | :---: | :---: |
| `assets/sprites/girl_idle.png` | Girl idle breathing | 4 | 6 |
| `assets/sprites/girl_walk.png` | Girl walking cycle | 6 | 10 |
| `assets/sprites/girl_jump.png` | Girl jump (launch / air / fall) | 3 | 8 |
| `assets/sprites/girl_hug.png` | Girl hug animation | 4 | 6 |
| `assets/sprites/girl_kiss.png` | Girl kiss animation | 4 | 6 |
| `assets/sprites/girl_carried.png` | Girl riding piggyback | 4 | 8 |
| `assets/sprites/boy_idle.png` | Boy idle breathing | 4 | 6 |
| `assets/sprites/boy_walk.png` | Boy walking cycle | 6 | 10 |
| `assets/sprites/boy_jump.png` | Boy jump cycle | 3 | 8 |
| `assets/sprites/boy_hug.png` | Boy hug animation | 4 | 6 |
| `assets/sprites/boy_kiss.png` | Boy kiss animation | 4 | 6 |
| `assets/sprites/boy_carry.png` | Boy walking while carrying girl | 6 | 9 |

3. Open **`js/sprites.js`** and replace `null` in `SPRITE_SHEETS` for any animation you added, for example:
   ```js
   walk: {
     src: "assets/sprites/girl_walk.png",
     frameWidth: 280,
     frameHeight: 640,
     frames: 6,
     fps: 10,
   },
   ```
   You can swap in one sheet at a time — any entry left as `null` continues using the procedural animation automatically!

---

## Re-slicing the Character Source Image (Optional)

If you ever update `assets/characters.jpg`:
```bash
pip install pillow
python tools/slice_assets.py
```
Commit the updated `assets/boy.png` and `assets/girl.png` so the live site stays 100% static.

---

## Deploy to GitHub Pages (Free Static Hosting)

1. Create a new repository on GitHub (e.g., `our-pixel-world`).
2. Inside this folder (`pixel-love-world/`), initialize Git and push to `main`:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Our Pixel World"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/our-pixel-world.git
   git push -u origin main
   ```
3. On GitHub, open your repository and go to **Settings → Pages**.
4. Under **Build and deployment → Source**, select **Deploy from a branch**.
5. Choose branch **`main`** and folder **`/ (root)`**, then click **Save**.
6. Wait ~1 minute and refresh the Pages settings screen — your live link (`https://YOUR-USERNAME.github.io/our-pixel-world/`) will appear at the top!

---

## Project Structure

```text
pixel-love-world/
├── index.html             # Root entry point
├── .gitignore
├── README.md
├── assets/
│   ├── characters.jpg     # Original source image
│   ├── boy.png            # Sliced transparent boy sprite
│   ├── girl.png           # Sliced transparent girl sprite
│   ├── audio/             # Optional custom BGM & SFX files
│   └── photos/            # Optional real gallery photos
├── css/
│   └── style.css          # Cozy pixel-art UI & responsive layout
├── data/
│   └── content.js         # All editable names, stories, photos, letters, playlist & surprise
├── js/
│   ├── config.js          # Tunable physics, camera & state constants
│   ├── audio.js           # Music-box Web Audio synth + optional file loader
│   ├── input.js           # Keyboard + mobile touch controls
│   ├── sprites.js         # Procedural animations + sprite-sheet loader
│   ├── particles.js       # Hearts, sparkles, fireflies, petals & speech bubbles
│   ├── player.js          # Characters, state machine, hug/kiss & piggyback carry
│   ├── world.js           # Parallax sunset sky, hills, trees, lamps & pixel ground
│   ├── sections.js        # 5 interactive world landmarks & signposts
│   ├── ui.js              # Intro screen, mini-map, couple menu & section modals
│   └── game.js            # Main requestAnimationFrame delta-time loop
└── tools/
    └── slice_assets.py    # Optional Pillow sprite slicer
```
