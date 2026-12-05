// ============================================================
//  A WORLD MADE FOR YOU  -  CONTENT CONFIGURATION
//  Everything personal lives in this one file. Edit, save, redeploy.
//  {name} is replaced with `name` below wherever it appears.
// ============================================================
export const CONFIG = {
  name: "Gauri",
  profilePhoto: "assets/images/photo1.png",
  title: "A Little World Made Just for You",
  subtitle: "A birthday wish for you from me",
  welcome:
    "Hey cutiee! Someone has created a little world just for you. Take your time, explore every corner and discover the surprises waiting for you.",

  // ---------- AUDIO (mp3 / wav / ogg all work) ----------
  audio: {
    bgm: "assets/audio/bgm-main.mp3",   // main background music (starts after START)
    bgmVolume: 0.55,                     // 0 - 1 (relative to the master volume slider)
    // Special birthday song for the cake. If this file does not exist the site plays a
    // gentle built-in music-box melody instead. Drop your file in and it is used automatically.
    finalSong: "assets/audio/final-birthday.mp3",
    // Optional sound-effect files. Leave null to use the built-in soft chimes.
    sfx: { collect: null, mission: null, secret: null, open: null },
  },

  // ---------- PHOTO FRAMES ----------
  // One entry = one physical frame in the world. Add as many as you like - copy a block.
  //   spot:    where it hangs: "garden" | "memory" | "gallery" | "gazebo" | "final"
  //            (full spots overflow into the gallery, then onto posts along the main path)
  //   image:   photo file     song: the track that plays at the frame     caption: optional text
  frames: [
    { spot: "garden",  image: "assets/images/photo1.png", song: "assets/audio/song1.mp3", songTitle: "", caption: "A smile that makes the whole me brighter." },
    { spot: "memory",  image: "assets/images/photo2.png", song: "assets/audio/song2.mp3", songTitle: "", caption: "Some moments just stay with you." },
    { spot: "gallery", image: "assets/images/photo3.png", song: "assets/audio/song3.mp3", songTitle: "", caption: "Pure happiness, perfectly captured." },
    // Placeholders re-using the photos above until you add more:
    { spot: "gazebo",  image: "assets/images/photo2.png", song: "assets/audio/song2.mp3", songTitle: "", caption: "Golden hour looks good on you." },
    { spot: "final",   image: "assets/images/photo1.png", song: "assets/audio/song1.mp3", songTitle: "", caption: "Here's to you, today and always." },
  ],

  // ---------- MESSAGES ----------
  messages: {
    envelope: {
      title: "The First Clue",
      text: "Hello shibuuu!👋\n\nThis little world is full of small surprises. Three glowing stars are hiding in the garden: one by the water, one behind the memory wall, and one far beyond the heart tree.\n\nFind them all, and see what else is waiting for you.",
    },
    stars: [
      { title: "Star of Smiles",   text: "Your smile has a way of making ordinary days feel special." },
      { title: "Star of Laughter", text: "May your day be filled with the kind of laughter that makes your cheeks hurt." },
      { title: "Star of Dreams",   text: "Every dream you're chasing is closer than you think. Keep going." },
    ],
    gift: {
      title: "The Secret Box",
      text: "You found it🫣! \n\nInside this box is a wish: may this year bring you calm mornings, brave adventures and people who make you feel at home. Ippo 🫵 backil oru 🍰 indonn nokkiye😁",
    },
    secretBench: {
      title: "A Quiet Bench",
      text: "Not everyone finds this spot. Sit for a moment and breathe.\n\nYou are doing better than you think.",
    },
    heartTree: {
      title: "The Heart Tree",
      text: "Some people are like this tree: they hold a little bit of light for everyone around them.\n\nThat's you, gauri...",
    },
    secretLetter: {
      title: "A Secret Letter",
      text: "gauri😹,\n\nI wanted to hide something here, just for you: thank you for being exactly who you are.\n\nThe world is a little brighter with you in it.",
    },
    memoryWall: { title: "The Memory Wall", text: "Tap a memory to hear its song." },
    unlocked: "Something is glowing in the distance... follow the golden light to the Birthday Garden.",
  },

  // ---------- FINAL WISH (shown after the cake) ----------
  finalWish:
    "Hapy Brthday, gauri!🤌🤍\n\nI hope this little world brings you a few smiles and makes your special day even more memorable.\n\nYou deserve all the happiness, laughter and beautiful moments life has to offer.\n\nKeep shining and keep being you.\n\nHappy Birthday! ❤️.\n\nIth ninak ishtamayenkil engane und ith enn ninak ayach thann aa aalod parayanam.pinne ee website kandu theernnapol nthan thonniyennum parayanam tta plss🫠.. parayum enn vicharikkunnu.🤌🤍.",

  // ---------- CAKE & CELEBRATION LOOK ----------
  cake: {
    candles: 16,
    tierColors: ["#f6c9d6", "#fff1e6", "#f4b9a6"],   // bottom, middle, top
    balloonColors: ["#f4a9c0", "#f8c9a8", "#c9a8e8", "#fff3e8", "#f2d27a"],
    flowerColors: ["#f7b6c8", "#fbd5c0", "#d9c2f0", "#ffffff", "#f6e08f"],
  },
};
