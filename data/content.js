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

  // ---- Discord Webhook Notifications ----
  notifications: {
    webhookUrl: "https://discord.com/api/webhooks/1553867898341298257/XPDEcS8PQOnGdQHmfxlGiJkkWni-wE9YWPRMsbjlxdoZ4fanl4-A6PJq6MN8507R6NET",
    notifyOnLocalhost: false, // Auto-skips localhost/file:// so your local tests don't spam Discord; set true briefly to test locally
  },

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
      worldX: 1184,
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
      worldX: 1924,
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
      title: "Letters",
      shortTitle: "Letters",
      icon: "💌",
      signSubtitle: "Open an Envelope",
      accentColor: "#f28482",
      promptText: "Open Letters",
      worldX: 2684,
      theme: "letters",
      intro: "",
      letters: [
        {
          id: "letter-sorry",
          title: "Sorry",
          date: "Letter #1",
          preview: "Dear Bebe...",
          body: [
            "Dear Bebe,",
            "Hi baby, if you are reading this I just wanted to say sorry about things I have done that made you upset, angry, and disappointed in me. I know I can’t get back those times to make everything right but I promise to do better and better each day.",
            "I know actions speak louder than words but I promise I will try my best to be a better man for you.",
            "Thank you for giving me another chance to love you and to make things right. Sorry for the pain I have caused you bebi and I will not take this chance for granted.",
            "I know that you have your own struggles and are fighting them in silence, but, I want to let you know that I am always here for you and I want you to be comfortable telling them with me so you do not have to face them alone. I want to be someone you can lean on, someone who listens and understand you without making you feel like your feelings are too much.",
            "I love you, bebi. Take care of yourself always. I hope you stay the same person you are and never lose the things that make you who you are because those are the things that made me fall in love with you.",
            "If there’s anything about this world I love and will never get tired of, it is your smile. Seeing you happy and smiling makes my day complete. I hope I can always be a part of the reasons behind your smiles.",
          ],
          signOff: "Sincerely,\nBaby, Bebe, By",
        },
        {
          id: "letter-100-reasons",
          title: "100 Reasons",
          heading: "100 Reasons Why I Love You ❤️",
          date: "Letter #2",
          preview: "100 Reasons Why I Love You ❤️",
          compactList: true,
          body: [
            "1. You make me happy.",
            "2. You always support me.",
            "3. You believe in me.",
            "4. You bring out the best in me.",
            "5. You're so caring.",
            "6. You always think of me.",
            "7. You never give up on me.",
            "8. You make me feel loved.",
            "9. You're my safe place.",
            "10. You understand me.",
            "11. You listen to me.",
            "12. You give the best advice.",
            "13. You're kind.",
            "14. You have a beautiful heart.",
            "15. You're thoughtful.",
            "16. You always try your best.",
            "17. You make me laugh.",
            "18. You're adorable.",
            "19. You're smart.",
            "20. You're hardworking.",
            "21. You respect me.",
            "22. You appreciate me.",
            "23. You're patient.",
            "24. You forgive me.",
            "25. You accept me as I am.",
            "26. You bring peace to my mind.",
            "27. You're always there.",
            "28. You make even boring days fun.",
            "29. You're honest.",
            "30. You love me unconditionally.",
            "31. You're my favorite person.",
            "32. You value my feelings.",
            "33. You make life brighter.",
            "34. You're supportive in everything.",
            "35. You encourage me to do better.",
            "36. You inspire me to become a better person.",
            "37. You're very considerate.",
            "38. You make me feel remembered, even in the smallest ways.",
            "39. You care about my happiness.",
            "40. You make me feel special.",
            "41. You're so dependable.",
            "42. You're the reason I smile.",
            "43. You have a cute smile.",
            "44. You have a kind soul.",
            "45. You're so loving.",
            "46. You're patient with my flaws.",
            "47. You help me when I need it.",
            "48. You're always positive.",
            "49. You're good at problem-solving.",
            "50. You have a big heart.",
            "51. You're beautiful inside and out.",
            "52. You make me feel important.",
            "53. You're my biggest cheerleader.",
            "54. You're a great listener.",
            "55. You always make an effort.",
            "56. You're so reliable.",
            "57. You're gentle.",
            "58. You bring out the best in me.",
            "59. You stand by my side.",
            "60. You have a beautiful way of seeing the world.",
            "61. You make me excited about even the simplest things in life.",
            "62. You handle difficult situations with grace.",
            "63. You put your heart into everything you do.",
            "64. You care about the little things.",
            "65. You're amazing.",
            "66. You make my world better.",
            "67. You're good at making decisions.",
            "68. You're thoughtful in small ways.",
            "69. You never judge me.",
            "70. You love my quirks.",
            "71. You're patient with my mood swings.",
            "72. You always find a way to help.",
            "73. You're my biggest supporter.",
            "74. You're filled with positivity.",
            "75. You bring joy to my life.",
            "76. You're the calm in my chaos.",
            "77. You make me feel wanted.",
            "78. Your excitement makes me excited too.",
            "79. I love how you always have something interesting to share.",
            "80. You have a great sense of humor.",
            "81. You make me feel at home.",
            "82. You're strong, even when you doubt it.",
            "83. You never let me feel alone.",
            "84. You're someone I can always count on.",
            "85. You're my partner in everything.",
            "86. You believe in our future.",
            "87. You're so easy to talk to.",
            "88. You give the best hugs.",
            "89. You make me feel safe.",
            "90. You encourage me to chase my goals.",
            "91. You're hardworking and responsible.",
            "92. You always bring good vibes.",
            "93. You're simply you.",
            "94. You're perfect in your own way.",
            "95. You complete me.",
            "96. I love how you love me.",
            "97. You make every moment special.",
            "98. I'm so lucky to have you.",
            "99. I'll always choose you.",
            "100. I love you, always and forever.",
          ],
          signOff: "",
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
      worldX: 3444,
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
      title: "Magic Box",
      shortTitle: "Magic Box",
      icon: "🎁",
      signSubtitle: "A Special Gift ♥",
      accentColor: "#c77dff",
      promptText: "Open Magic Box",
      worldX: 4204,
      theme: "surprise",
    },
  ],

  // --------------------------------------------------------------------------
  // CHRA EXAM SURPRISE (Stork Delivery, Live Countdown & Interactive Letter)
  // Edit `letter` below anytime to replace the default with your personal note!
  // --------------------------------------------------------------------------
  chraExam: {
    examDate: "2026-12-20",
    letterTitle: "A Letter for You",
    letterSalutation: "To Baby,",
    letterBody: [
      "Hi baby, kung nababasa mo ‘to, ngayon pa lang gusto ko nang sabihin na sobrang proud ako sa’yo dahil nakikita ko yung pagsusumikap at pagod mo para matupad yung mga pangarap mo.",
      "Malayo man ako ngayon, gusto ko na malaman mo na hindi ka nag-iisa. Nandito lang ako palagi, tahimik at lubos na sumusuporta sa’yo.",
      "Napakaswerte ko dahil makikita kitang ma-achieve yung mga goals mo sa buhay. Naniniwala ako na makakapasa ka at simula pa lang ito ng mga susunod pang goals na maa-achieve mo. Sana masubaybayan ko pa lahat ng mga mahahalagang pangyayaring ’yon sa buhay mo.",
      "Kung sakaling dumating ang panahon na panghinaan ka ng loob o pagdudahan ang sarili mo, huwag mong kakalimutang magdasal at humingi ng gabay kay God. Lagi mong tatandaan kung bakit ka nagsusumikap na maipasa itong exam. Lahat ng ginagawa mo ay para sa future mo at ng family mo. Pero sana, sa kabila ng mga pangarap na gusto mong abutin, huwag mo ring kalimutang alagaan ang sarili mo. Hindi mo kailangang madaliin ang lahat. One step at a time, baby.",
      "I am always rooting for you, baby. Simula pa lang, alam kong kaya mo. I hope one day, when you look back at these moments, you’ll realize how far you’ve come and how much you’ve accomplished.",
      "Good luck, babyy! I believe in you, and I will always be proud of you, bebi. I love you always, and I miss you so much. 😘"
    ],
    letterSignOff: "From,\nSean",
    finaleButtonLabel: "I got this ♥",
    stickyNotes: [
      "Don't forget to drink water, baby.",
      "Take a rest when you're tired — you don't have to rush everything.",
      "You can do it, baby. One step at a time.",
      "Even from afar, you're never alone. I'm always quietly cheering for you.",
      "Whenever doubt creeps in, pause and say a little prayer.",
      "Don't forget to eat properly and take care of yourself while reviewing.",
      "Remember why you started — everything you're working for is worth it.",
      "I see all your hard work, and I'm already so proud of you.",
      "You've had it in you from the very start. I believe in you always."
    ],
    specialNotes: {
      tomorrow: {
        label: "Dec 19 — Night Before",
        text: "Rest early tonight, baby. Say a prayer, get some good sleep, and trust all the work you put in."
      },
      examday: {
        label: "Dec 20 — Exam Day",
        text: "Deep breath, baby. You're not alone in there — I'm praying and rooting for you every second. You can do it."
      },
      after: {
        label: "After the Exam",
        text: "You made it through, baby. Get plenty of rest now — I will always be proud of you."
      }
    },
  },
};
