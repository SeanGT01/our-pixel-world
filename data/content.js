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
  relationshipStartDate: "2026-06-12", // YYYY-MM-DD — powers the live "Days Together" signpost!
  introHeading: "For Bebe ♥",         // Shown on intro modal heading
  hudLabel: "FOR BEBE",               // Shown in top-left HUD pill
  introGateMessage: "To make sure you're really my Bebe, I need to ask you three questions first, okay? ♥",
  introGateButton: "Okay ♥",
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

  // ---- Character Reactions When Petting Cloud (sweet girl!) ----
  catReactions: {
    girl: [
      "Aww Cloud!! ♥",
      "Good girl, Cloud! 🐾",
      "Soooo fluffy!! ♥",
      "Pspsps~ Cloud! ♥",
      "Look at our cute baby ♥",
    ],
    boy: [
      "Good girl, Cloud 🐾",
      "Cloud loves you, Bebe ♥",
      "Our little fluffball ♥",
      "Haha look at her stretch! ♥",
    ],
  },

  // ---- Character Reactions When Petting Chope & Panda (both good girls!) ----
  dogReactions: {
    girl: [
      "Aww {dog}!! Good girl!! 🐾♥",
      "Look at {dog}'s fluffy tail wagging!! ♥",
      "Who's a good girl, {dog}?! ♥",
      "Sooo cute, {dog}!! 🐾",
    ],
    boy: [
      "Good girl, {dog}! 🐾",
      "Haha look at {dog} go!! ♥",
      "Hey there, {dog}! 🐾♥",
      "Sweetest pup ever, {dog}! ♥",
    ],
  },

  // ---- Character Reactions When Eating Takoyaki ----
  takoyakiReactions: {
    girl: [
      "OMG takoyaki!! My favorite!! 🐙♥",
      "So hot & yummy!! Best ever ♥",
      "Mmm!! Extra mayo & sauce 🐙✨",
      "I'm so happy right now, Bebi ♥",
    ],
    boy: [
      "Mmm so good!! Worth the wait 🐙",
      "Hot hot hot—so yummy!! ♥",
      "Save a piece for Bebe 🐙♥",
      "Chef nailed it!! Delicious ✨",
    ],
  },

  // ---- Sean's Takoyaki Allergy & Cetirizine Cure Messages ----
  allergyMessages: {
    onset: [
      "Oh no!! I got an allergy!! 😖",
      "Uh oh... worth it, but my allergy kicked in!! 😵",
      "Oh no my face is so itchy!! Need Cetirizine!! 😖",
    ],
    itchy: [
      "So itchy... need Cetirizine pls! 😖",
      "My cheeks are getting bumpy... 💊",
      "Worth it for takoyaki... kinda... 😵",
    ],
    taking: "Taking Cetirizine... 💊",
    cured: [
      "Phew!! All better now! Thanks Cetirizine ✨♥",
      "Cetirizine saved the day!! No more allergy ✨",
      "Ahh~ smooth skin again! I'm okay now, Bebe ♥",
    ],
    izaWorried: [
      "Bebi!! Are you okay?! Take Cetirizine!! 😟",
      "Oh no Bebi, your face!! Take Cetirizine pls! 😟💊",
      "Don't scratch it, By!! Take Cetirizine right now! 😟",
    ],
    izaRelief: [
      "Phew~ thank goodness you're okay, Bebi!! 😮‍💨♥",
      "Haaah~ you scared me, By! Glad you're better ♥",
      "Phew~ no more allergy! Take care of yourself ♥",
    ],
  },

  // ---- World Sections (in order from left to right along the path) ----
  sections: [
    {
      id: "quotes",
      title: "Little Notes",
      shortTitle: "Little Notes",
      icon: "💌",
      signSubtitle: "Pick One ♥",
      accentColor: "#ff8fab",
      promptText: "Open Little Notes Jar",
      worldX: 880,
      theme: "quotes",
      intro: "Pick one ♥",
      jarHint: "Click any folded paper in the jar to open a little note!",
      izaOnly: true,
      blockedMessage: "This section is for Iza to see ♥ (Switch to Play: Iza)",
      quotes: [
        {
          text: "If you were one of the stars, you would outshine them all.",
          tag: "For Iza ♥",
        },
        {
          text: "I am far from perfect, but if there's one thing I can promise, it's that my love is genuine always.",
          tag: "Always Genuine ♥",
        },
        {
          text: "At the end of every hard day, I still want you — not someone new, just you and the love we're building through every season of life. I am yours, completely and sincerely.",
          tag: "Yours Completely ♥",
        },
        {
          text: "I may not be able to hold you in my arms right now, but I hold you in my heart every minute of every day.",
          tag: "In My Heart ♥",
        },
        {
          text: "How could I ever stop loving you when loving you made me love me?",
          tag: "For Bebe ♥",
        },
        {
          text: "Even if we sit in silence and do nothing, I would still enjoy it because it's with you.",
          tag: "Peace With You ♥",
        },
        {
          text: "I hope you'll still continue your love for me even though I'm hard to love.",
          tag: "From Sean ♥",
        },
        {
          text: "\"I love you\" is such a delicate phrase to me, so every time I tell you I love you, I mean every word of it.",
          tag: "Every Word ♥",
        },
        {
          text: "In the most selfish way I want to be the one who gets to watch you become everything you're meant to be. I want to stand beside you for it all, the quiet, the loud, the in between, the always.",
          tag: "Always Beside You ♥",
        },
        {
          text: "I can't promise to solve all your problems but I can promise that you won't have to face them alone.",
          tag: "Never Alone ♥",
        },
        {
          text: "Knowing you more could never make me love you less. If anything, it'd deepen my love because I know that love isn't about perfection, it's about seeing every piece of you, even the messy ones, and still choosing you every time.",
          tag: "Choosing You ♥",
        },
        {
          text: "Why would I crave another person's touch when I could memorize the lines of your fingerprints, skin against mine? I don't want another pair of hands. I want yours. Only yours.",
          tag: "Only Yours ♥",
        },
        {
          text: "If we argue, I still love you. If we disagree, I still love you. If we had a bad day, I still love you. There's nothing in this world that will ever change my feelings for you. No matter the struggle, at the end of the day I will always love you.",
          tag: "Always & Forever ♥",
        },
      ],
    },
    {
      id: "gallery",
      title: "Photo Gallery",
      shortTitle: "Photos",
      icon: "🖼️",
      signSubtitle: "Favorite Moments",
      accentColor: "#ffb703",
      promptText: "View Photo Wall",
      worldX: 1620,
      theme: "gallery",
      intro: "Some of my favorite moments with you, Bebe ♥ Tap any pixel photo to reveal the real memory.",
      photos: [
        {
          date: "12/05/2026",
          src: "assets/photos/photo01.jpg",
          pixelSrc: "assets/photos/pixel/photo01.png?v=2",
          placeholderGradient: ["#ffcad4", "#f4acb7"],
          placeholderEmoji: "🌸",
        },
        {
          date: "12/05/2026",
          src: "assets/photos/photo02.jpg",
          pixelSrc: "assets/photos/pixel/photo02.png?v=2",
          placeholderGradient: ["#fde2e4", "#fad2e1"],
          placeholderEmoji: "😝",
        },
        {
          date: "12/05/2026",
          src: "assets/photos/photo03.jpg",
          pixelSrc: "assets/photos/pixel/photo03.png?v=2",
          placeholderGradient: ["#c7f9cc", "#a7f3d0"],
          placeholderEmoji: "🌿",
        },
        {
          date: "12/05/2026",
          src: "assets/photos/photo05.jpg",
          pixelSrc: "assets/photos/pixel/photo05.png?v=2",
          placeholderGradient: ["#cdb4db", "#ffc8dd"],
          placeholderEmoji: "👀",
        },
        {
          date: "12/05/2026",
          src: "assets/photos/photo10.jpg",
          pixelSrc: "assets/photos/pixel/photo10.png?v=2",
          placeholderGradient: ["#ffd6a5", "#ffcad4"],
          placeholderEmoji: "♥",
        },
        {
          date: "07/22/2026",
          src: "assets/photos/photo06.jpg",
          pixelSrc: "assets/photos/pixel/photo06.png?v=2",
          placeholderGradient: ["#ffcad4", "#fde2e4"],
          placeholderEmoji: "🌷",
        },
        {
          date: "07/22/2026",
          src: "assets/photos/photo07.jpg",
          pixelSrc: "assets/photos/pixel/photo07.png?v=2",
          placeholderGradient: ["#e0c3fc", "#ffcad4"],
          placeholderEmoji: "📸",
        },
        {
          date: "07/22/2026",
          src: "assets/photos/photo08.jpg",
          pixelSrc: "assets/photos/pixel/photo08.png?v=2",
          placeholderGradient: ["#fff3b0", "#ffd6a5"],
          placeholderEmoji: "🧋",
        },
        {
          date: "07/22/2026",
          src: "assets/photos/photo09.jpg",
          pixelSrc: "assets/photos/pixel/photo09.png?v=2",
          placeholderGradient: ["#ffadad", "#ffc8dd"],
          placeholderEmoji: "✨",
        },
        {
          date: "07/22/2026",
          src: "assets/photos/photo04.jpg",
          pixelSrc: "assets/photos/pixel/photo04.png?v=2",
          placeholderGradient: ["#ffd6a5", "#ffadad"],
          placeholderEmoji: "😘",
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
      intro: "Songs that remind me of you, Bebe ♥",
      embedUrl: null,
      tracks: [
        {
          title: "My Love Mine All Mine",
          artist: "Mitski",
          duration: "2:50",
          note: "Nothing in the world belongs to me, but my love mine, all mine ♥",
          youtubeId: "vx4kLgnFexo",
          externalUrl: "https://www.youtube.com/watch?v=vx4kLgnFexo",
          platformLabel: "YouTube ↗",
        },
        {
          title: "Be With You",
          artist: "The Ridleys",
          duration: "4:01",
          note: "All I ever want is just to be with you ♥",
          youtubeId: "wKdQoLD8Wpg",
          externalUrl: "https://www.youtube.com/watch?v=wKdQoLD8Wpg",
          platformLabel: "YouTube ↗",
        },
        {
          title: "About You",
          artist: "The 1975",
          duration: "5:27",
          note: "Do you think I have forgotten about you? Never ♥",
          youtubeId: "tGv7CUutzqU",
          externalUrl: "https://www.youtube.com/watch?v=tGv7CUutzqU",
          platformLabel: "YouTube ↗",
        },
        {
          title: "Hold Me Down",
          artist: "Daniel Caesar",
          duration: "3:51",
          note: "Slow, warm, and always holding you close ♥",
          youtubeId: "xBJ4YkQq1i8",
          externalUrl: "https://www.youtube.com/watch?v=xBJ4YkQq1i8",
          platformLabel: "YouTube ↗",
        },
        {
          title: "Baby I'm Yours",
          artist: "Arctic Monkeys",
          duration: "2:33",
          note: "Until the stars fall from the sky — always yours ♥",
          youtubeId: "atYNqvZcQ3M",
          externalUrl: "https://www.youtube.com/watch?v=atYNqvZcQ3M",
          platformLabel: "YouTube ↗",
        },
        {
          title: "Kiss Me",
          artist: "Sixpence None The Richer",
          duration: "3:16",
          note: "Beneath the milky twilight, every walk feels like a movie ♥",
          youtubeId: "Jnq9wPDoDKg",
          externalUrl: "https://www.youtube.com/watch?v=Jnq9wPDoDKg",
          platformLabel: "YouTube ↗",
        },
        {
          title: "Sure Thing",
          artist: "Miguel",
          duration: "3:22",
          note: "Even when the sky comes falling, you're my sure thing ♥",
          youtubeId: "q4GJVOMjCC4",
          externalUrl: "https://www.youtube.com/watch?v=q4GJVOMjCC4",
          platformLabel: "YouTube ↗",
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
