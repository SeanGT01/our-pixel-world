/**
 * ============================================================================
 *  OUR PIXEL WORLD — CUSTOMIZABLE CONTENT FILE
 * ============================================================================
 *  Edit ONLY this file to personalize names, dates, memories, photos,
 *  love letters, playlist tracks, and the final surprise!
 *  No game code edits required.
 * ============================================================================
 */

window.SITE_CONTENT = {
  // ---- Couple & Intro Screen ----
  herName: "Iza",                     // Shown above her character & on switch toggle
  hisName: "Sean",                    // Shown above his character & on switch toggle
  catName: "Cloud",                   // Displayed underneath the kitty!
  introHeading: "For Bebe ♥",         // Shown on intro modal heading
  hudLabel: "FOR BEBE",               // Shown in top-left HUD pill
  introTagline: "Answer 3 tiny questions to unlock something ♥",
  introStartLabel: "Start Our Walk ♥",

  // ---- 3-Step Intro Unlock Quiz ----
  introQuiz: {
    errorMessages: [
      "Oops! Try again, Baby ♥",
      "Hmm, not quite! Think again, Bebe ♥",
      "Almost! Give it another try, Baby ♥",
    ],
    selectPrompt: "Pick one of the flowers first, Baby ♥",
    emptyPrompt: "Type your answer first, Baby ♥",
    unlockedMessage: "You know us so well! Welcome to our world, Bebe ♥",
    steps: [
      {
        id: "color",
        type: "text",
        question: "What is your favorite color?",
        placeholder: "Type your answer...",
        answer: "green",
        buttonLabel: "Next ♥",
      },
      {
        id: "flowers",
        type: "image-choice",
        question: "What are your favorite flowers?",
        answer: "tulips",
        buttonLabel: "Next ♥",
        choices: [
          { value: "roses", label: "Roses", img: "assets/flowers/roses.svg" },
          { value: "tulips", label: "Tulips", img: "assets/flowers/tulips.svg" },
          { value: "sunflowers", label: "Sunflowers", img: "assets/flowers/sunflowers.svg" },
          { value: "daisies", label: "Daisies", img: "assets/flowers/daisies.svg" },
        ],
      },
      {
        id: "nickname",
        type: "text",
        question: "What do you call Sean?",
        placeholder: "Type the special nickname...",
        answer: ["bebi", "baby", "by"],
        buttonLabel: "Unlock Our World ♥",
      },
    ],
  },

  // ---- Optional Custom Audio Files (relative paths) ----
  // Leave as null to use the built-in cozy Web Audio music-box/chiptune sounds.
  // To use your own files, drop them in assets/audio/ and set e.g. "assets/audio/bgm.mp3".
  audio: {
    bgm: null,          // e.g. "assets/audio/bgm.mp3"
    sfxJump: null,      // e.g. "assets/audio/jump.wav"
    sfxHug: null,       // e.g. "assets/audio/hug.wav"
    sfxKiss: null,      // e.g. "assets/audio/kiss.wav"
    sfxCarry: null,     // e.g. "assets/audio/carry.wav"
    sfxOpen: null,      // e.g. "assets/audio/open.wav"
  },

  // ---- Sweet Floating Messages During Couple Interactions ----
  coupleMessages: {
    hug: [
      "Warmest hug in the world ♥",
      "Never letting go!",
      "My favorite place to be ♥",
    ],
    kiss: [
      "Mwah! ♥♥♥",
      "You make my heart do flips!",
      "Best kiss ever ♥",
    ],
    carryStart: "Piggyback ride! Hold on tight ♥",
    carryEnd: "Safe landing! ♥",
  },

  // ---- Sweet Bench Conversations (shown as pop-ups when BOTH sit on the bench) ----
  benchDialogue: [
    { speaker: "boy", text: "Best seat in the whole world ♥" },
    { speaker: "girl", text: "Comfiest shoulder ever, Bebi ♥" },
    { speaker: "boy", text: "Look at the sky with me, Bebe ✨" },
    { speaker: "girl", text: "Never moving from right here ♥" },
    { speaker: "boy", text: "So lucky to sit beside you, Baby ♥" },
    { speaker: "girl", text: "I love you so much, By ♥" },
    { speaker: "boy", text: "Even Cloud loves our spot 🐾" },
  ],

  // ---- World Sections (in order from left to right along the path) ----
  sections: [
    {
      id: "quotes",
      title: "Quotes",
      shortTitle: "Quotes",
      icon: "💌",
      signSubtitle: "Pick One ♥",
      accentColor: "#ff8fab",
      promptText: "Open Quotes Jar",
      worldX: 880,
      theme: "quotes",
      intro: "Pick one ♥",
      jarHint: "Click any folded paper in the jar to open a random quote!",
      quotes: [
        {
          text: "In a world full of noise, you are my favorite kind of peace.",
          tag: "For Bebe ♥",
        },
        {
          text: "Every ordinary day turns into my favorite memory the moment you're in it.",
          tag: "Always You ♥",
        },
        {
          text: "If I had to choose all over again, I would still find you and choose you every single time.",
          tag: "Forever ♥",
        },
        {
          text: "Your smile is honestly the prettiest thing I get to see every day.",
          tag: "Sweet Reminder ♥",
        },
        {
          text: "No matter how tired or busy the day gets, thinking of you makes everything softer.",
          tag: "My Safe Space ♥",
        },
        {
          text: "You don't even have to try — just being yourself makes my heart so full.",
          tag: "For Baby ♥",
        },
        {
          text: "My favorite place in the whole world is simply sitting right next to you.",
          tag: "Together ♥",
        },
        {
          text: "Thank you for being my best friend, my comfort, and my favorite person.",
          tag: "Grateful ♥",
        },
        {
          text: "Even the quietest moments with you mean more to me than anything else.",
          tag: "Little Things ♥",
        },
        {
          text: "You deserve all the tulips, all the warm hugs, and all the happiness in the world.",
          tag: "For Iza 🌷",
        },
        {
          text: "Whenever you doubt yourself, remember how proud I am of you — always.",
          tag: "Proud of You ♥",
        },
        {
          text: "I love you more today than yesterday, and somehow even more tomorrow.",
          tag: "From Sean ♥",
        },
      ],
    },
    {
      id: "gallery",
      title: "Photo Gallery",
      shortTitle: "Photos",
      icon: "🖼️",
      signSubtitle: "Favorite Frames",
      accentColor: "#ffb703",
      promptText: "View Photo Wall",
      worldX: 1620,
      theme: "gallery",
      intro: "Replace these placeholder frames anytime by putting your photos in assets/photos/ and updating data/content.js!",
      photos: [
        {
          title: "Our Favorite Smile",
          date: "Memory #1",
          caption: "Replace src below with 'assets/photos/photo1.jpg' to show a real photo.",
          src: null, // e.g. "assets/photos/photo1.jpg"
          placeholderGradient: ["#ffcad4", "#f4acb7"],
          placeholderEmoji: "🌸",
        },
        {
          title: "Coffee Date",
          date: "Memory #2",
          caption: "The best afternoons always start with two drinks and endless talking.",
          src: null, // e.g. "assets/photos/photo2.jpg"
          placeholderGradient: ["#fde2e4", "#fad2e1"],
          placeholderEmoji: "🧋",
        },
        {
          title: "Sunset Walk",
          date: "Memory #3",
          caption: "Pink skies, warm breeze, holding hands.",
          src: null, // e.g. "assets/photos/photo3.jpg"
          placeholderGradient: ["#ffd6a5", "#ffadad"],
          placeholderEmoji: "🌇",
        },
        {
          title: "Silly Selfie",
          date: "Memory #4",
          caption: "Proof that we laugh way too hard at our own jokes.",
          src: null, // e.g. "assets/photos/photo4.jpg"
          placeholderGradient: ["#cdb4db", "#ffc8dd"],
          placeholderEmoji: "📸",
        },
      ],
    },
    {
      id: "letters",
      title: "Love Letters",
      shortTitle: "Letters",
      icon: "💌",
      signSubtitle: "Open an Envelope",
      accentColor: "#f28482",
      promptText: "Open Love Letters",
      worldX: 2380,
      theme: "letters",
      intro: "Little notes folded up and waiting for you whenever you want a smile.",
      letters: [
        {
          id: "letter-1",
          title: "Why I Adore You",
          date: "Note #1",
          preview: "For all the tiny things you do without realizing...",
          body: [
            "My dearest,",
            "I made this tiny pixel world because words alone never feel quite enough to show how much you mean to me.",
            "I love the way your eyes light up when you talk about things you care about, the comfort of sitting quietly next to you, and the way even a hard day softens the second I hear your voice.",
            "No matter where we go next, I just want to keep walking beside you.",
          ],
          signOff: "Always yours ♥",
        },
        {
          id: "letter-2",
          title: "Open When You Miss Me",
          date: "Note #2",
          preview: "A pocket-sized hug for busy days...",
          body: [
            "Hey love,",
            "If we are apart today, walk your little pixel self back to the start of the path and jump onto my back for a piggyback ride (or spam the Hug and Kiss buttons as many times as you want!).",
            "I am thinking about you right now and counting down until I get to see you again.",
          ],
          signOff: "Sending a million hugs ♥",
        },
        {
          id: "letter-3",
          title: "Thank You For Being You",
          date: "Note #3",
          preview: "A reminder on how lucky I am...",
          body: [
            "Sweetheart,",
            "Thank you for your kindness, your patience, your laugh, and the warmth you bring into my life every single day.",
            "You are genuinely my favorite person on this planet.",
          ],
          signOff: "Forever grateful for you ♥",
        },
      ],
    },
    {
      id: "playlist",
      title: "Our Playlist",
      shortTitle: "Playlist",
      icon: "🎵",
      signSubtitle: "Songs That Feel Like Us",
      accentColor: "#a2d2ff",
      promptText: "Listen to Our Playlist",
      worldX: 3140,
      theme: "playlist",
      intro: "Press Play for a cozy music-box preview, or add your real Spotify / YouTube links & MP3s in data/content.js!",
      // Optional Spotify or YouTube embed URL (set to a real embed URL if desired):
      // Example Spotify embed: "https://open.spotify.com/embed/playlist/YOUR_PLAYLIST_ID"
      embedUrl: null,
      tracks: [
        {
          title: "Sunset Walk Together",
          artist: "Our Theme (Music Box)",
          duration: "0:48",
          note: "Gentle sunset melody for strolling hand-in-hand.",
          audioSrc: null, // Optional: "assets/audio/track1.mp3"
          externalUrl: "https://open.spotify.com/",
          platformLabel: "Open in Spotify",
          melodyId: 0,
        },
        {
          title: "Starlight & Fireflies",
          artist: "Late Night Talks",
          duration: "0:52",
          note: "For those midnight conversations we never want to end.",
          audioSrc: null,
          externalUrl: "https://music.youtube.com/",
          platformLabel: "Open in YouTube Music",
          melodyId: 1,
        },
        {
          title: "Sunday Morning Coffee",
          artist: "Cozy Days",
          duration: "0:44",
          note: "Warm, slow, and peaceful — just like weekends with you.",
          audioSrc: null,
          externalUrl: "https://open.spotify.com/",
          platformLabel: "Open in Spotify",
          melodyId: 2,
        },
      ],
    },
    {
      id: "surprise",
      title: "Future Plans & Surprise",
      shortTitle: "Surprise",
      icon: "🎁",
      signSubtitle: "Something Special Awaits",
      accentColor: "#c77dff",
      promptText: "Open the Surprise",
      worldX: 3900,
      theme: "surprise",
      intro: "You made it all the way to the end of the trail! Here is our bucket list — plus one secret gift box waiting below.",
      futurePlans: [
        { icon: "✈️", text: "A spontaneous weekend getaway somewhere cozy" },
        { icon: "🍜", text: "Late-night food trip trying every stall we see" },
        { icon: "🌌", text: "Stargazing on a quiet blanket with hot chocolate" },
        { icon: "🏡", text: "A lifetime of ordinary, happy days side by side" },
      ],
      surpriseBox: {
        buttonLabel: "Tap to Open Your Surprise 🎁",
        revealedTitle: "A Real-Life Date Voucher! 🎟️💖",
        revealedMessage:
          "Redeemable anytime for: dinner at your favorite spot, your favorite dessert, endless piggyback rides (if you dare), and a whole day planned 100% around you. I love you so much!",
        couponCode: "FOREVER-YOU-&-ME",
      },
    },
  ],
};
