# A World Made For You – 3D birthday experience

A first-person, open-world birthday surprise that runs in the browser (Three.js, no install, no build step).

## Folder structure
```
index.html            page shell
css/style.css         look & feel of the interface
js/config.js          ★ ALL personal content lives here (name, photos, songs, captions, messages, final wish)
js/main.js            player, controls, missions, UI
js/world.js           the 3D world (garden, lake, gazebo, gallery, final garden…)
js/audio.js           music manager (fades, volume, mute, one-song-at-a-time)
js/vendor/            three.js (bundled, works offline)
assets/images/        your photos
assets/audio/         your music
```

## Replace photos and songs
1. Drop files into `assets/images/` and `assets/audio/` (MP3 / WAV / OGG).
2. Open `js/config.js` and edit the `frames` list. One block = one frame:
   `{ spot: "garden", image: "assets/images/photo1.png", song: "assets/audio/song1.mp3", caption: "…" }`
3. Add as many frames as you want by copying a block. Spots: `garden`, `memory`, `gallery`, `gazebo`, `final`.
   When a spot is full, extra frames go to the gallery, then onto posts along the main path.
4. Background music: `audio.bgm` (currently `bgm-main.mp3`). Birthday-cake song: `audio.finalSong`
   (put a file at `assets/audio/final-birthday.mp3`; until then a soft music-box melody plays).
5. Name, welcome text, mission messages, secret messages, cake colours and the final wish are all in `config.js`.
   `{name}` is replaced by the name you set.

## Run it on your computer
Browsers block 3D/audio modules from `file://`, so serve the folder:
```
cd gauri-world
python3 -m http.server 8080      # then open http://localhost:8080
```

## Put it online (one shareable link)
It is a static site, so any free host works:
- **Netlify**: go to app.netlify.com/drop and drag the whole `gauri-world` folder in. Done, you get a URL.
- **Cloudflare Pages / Vercel / GitHub Pages**: upload or push the folder; no build command, output directory = the folder root.
Send the link; Gauri just opens it. (Total size is about 7 MB.)

## Controls
Desktop: WASD/arrows walk · mouse look · Space jump · Shift run · E interact · Esc pause · M mute.
Mobile: left thumb joystick · drag right side to look · ✦ interact · ⌃ jump · ❚❚ pause.

## How the game flows
Start screen → fly-in → read the envelope on the bench → collect 3 stars → visit every memory frame
→ open the secret box → a golden light reveals the Birthday Garden → cake → cinematic, song, confetti, final wish.
Hidden extras: quiet bench, heart tree, secret letter, memory wall. Progress saves in the browser (Pause → Start over resets).

## Performance
Graphics are chosen automatically (Low / Medium / High) and the resolution adapts live to keep it smooth.
Change it in the pause menu. If a phone is slow, pick Low.

## Notes
- iPhone: turn off silent mode so music plays; audio starts only after tapping START (browser rule).
- Photos hang best when portrait/landscape ratios are kept; they are auto-sized to the photo's shape.
