import * as THREE from "three";
import { CONFIG as cfg } from "./config.js";
import { AudioManager } from "./audio.js";
import { buildWorld, QUALITY } from "./world.js";

const $ = (s) => document.querySelector(s);
const T = (s) => (s || "").replaceAll("gauri", cfg.name);
const isTouch = matchMedia("(pointer:coarse)").matches || "ontouchstart" in window;
const SAVE = "welcome gauri.v1";

/* ---------------- persistent state ---------------- */
let S = { envelope: false, stars: [false, false, false], viewed: [], gift: false, secrets: [], done: [], unlocked: false, final: false, quality: null };
try { Object.assign(S, JSON.parse(localStorage.getItem(SAVE) || "{}")); } catch (e) {}
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} };

/* ---------------- quality ---------------- */
function autoQuality() {
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  if (isTouch) return mem <= 3 || cores <= 4 ? "low" : "medium";
  return mem >= 8 && cores >= 8 ? "high" : "medium";
}
const qName = QUALITY[S.quality] ? S.quality : autoQuality();
const Q = QUALITY[qName];

/* ---------------- renderer / scene ---------------- */
const canvas = $("#c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.aa, powerPreference: "high-performance" });
let pr = Math.min(window.devicePixelRatio || 1, Q.pr);
renderer.setPixelRatio(pr);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
if (Q.shadows) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 900); camera.rotation.order = "YXZ";
scene.add(camera);

/* ---------------- loading ---------------- */
const manager = new THREE.LoadingManager();
const bar = $("#bar"), pct = $("#pct");
let shown = 0, target = 0, ready = false;
manager.onProgress = (u, a, b) => { target = b ? (a / b) * 0.9 : 0.9; };
manager.onLoad = () => { target = 1; };
const tick = setInterval(() => {
  shown += (target - shown) * 0.12 + 0.002;
  const p = Math.min(1, shown); bar.style.width = p * 100 + "%"; pct.textContent = Math.round(p * 100) + "%";
  if (target >= 1 && shown > 0.985 && !ready) { ready = true; clearInterval(tick); setTimeout(() => { $("#loader").classList.add("hide"); $("#start").classList.add("show"); }, 350); }
}, 40);

let world;
try {
  world = buildWorld({ scene, renderer, camera, cfg, Q, loader: new THREE.TextureLoader(manager) });
} catch (err) {
  console.error(err); $("#loadmsg").textContent = "Sorry, your browser couldn't start the 3D world. (" + err.message + ")";
  throw err;
}
setTimeout(() => { target = 1; }, 6000);   // never hang on a slow/missing image

/* ---------------- start screen ---------------- */
$("#startTitle").textContent = cfg.title;
$("#startSub").textContent = T(cfg.subtitle);
$("#avatar").src = cfg.profilePhoto; $("#welcomeAvatar").src = cfg.profilePhoto;
$("#welcomeText").textContent = T(cfg.welcome);
document.title = cfg.title;
if (isTouch) document.body.classList.add("touch");
$("#hints").innerHTML = isTouch ? "Left thumb: walk &nbsp;·&nbsp; Right side: look &nbsp;·&nbsp; Use ✦ to interact" : "WASD / Arrows: walk &nbsp;·&nbsp; Mouse: look &nbsp;·&nbsp; Space: jump &nbsp;·&nbsp; Shift: run &nbsp;·&nbsp; E: interact &nbsp;·&nbsp; Esc: pause";

/* ---------------- audio ---------------- */
const audio = new AudioManager(cfg.audio);
const vol = $("#vol"), muteBtn = $("#muteBtn");
const vol2 = $("#vol2");
vol2.oninput = () => { vol.value = vol2.value; vol.oninput(); };
vol.oninput = () => { vol2.value = vol.value; audio.setVolume(+vol.value); if (+vol.value > 0 && audio.muted) { audio.setMuted(false); muteBtn.classList.remove("off"); } };
muteBtn.onclick = () => { audio.setMuted(!audio.muted); muteBtn.classList.toggle("off", audio.muted); };

/* ---------------- state flags ---------------- */
let started = false, paused = false, modalOpen = false, cine = null, usePL = !isTouch && "pointerLockElement" in document;
const P = { pos: new THREE.Vector3(0, 0, 30), vel: new THREE.Vector2(), vy: 0, yaw: 0, pitch: 0, bob: 0, onGround: true, camY: 1.7 };
const keys = {}, joy = { x: 0, y: 0 }; let jumpReq = false, actReq = false;
const input = () => started && !paused && !modalOpen && !cine;

/* ---------------- HUD helpers ---------------- */
const toastEl = $("#toast"); let toastT;
function toast(msg, ms = 4200) { toastEl.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), ms); }

function objectives() {
  const need = world.frames.filter((f) => f.spot !== "final");
  const seen = need.filter((f) => S.viewed.includes(f.index)).length, got = S.stars.filter(Boolean).length;
  const list = [
    ["Read the first clue", S.envelope],
    [`Collect the memory stars (${got}/3)`, got === 3],
    [`Visit the memory frames (${seen}/${need.length})`, seen >= need.length],
    ["Open the secret box", S.gift],
  ];
  if (S.unlocked) list.push(["Find the Birthday Garden", S.final]);
  $("#objectives").innerHTML = list.map(([t, d]) => `<li class="${d ? "done" : ""}"><i></i>${t}</li>`).join("") + `<li class="sub">Hidden places found: ${S.secrets.length}/4</li>`;
}

function checkMissions() {
  const need = world.frames.filter((f) => f.spot !== "final");
  const m = {
    m1: S.envelope, m2: S.stars.every(Boolean), m3: need.every((f) => S.viewed.includes(f.index)), m4: S.gift,
  };
  const names = { m1: "Mission complete: The First Clue", m2: "Mission complete: Find the Memories", m3: "Mission complete: The Memory Gallery", m4: "Mission complete: The Secret Box" };
  let any = false;
  for (const k in m) if (m[k] && !S.done.includes(k)) { S.done.push(k); any = true; setTimeout(() => { audio.sfx("mission"); toast(names[k]); }, 700); }
  if (m.m1 && m.m2 && m.m3 && m.m4 && !S.unlocked) {
    S.unlocked = true; any = true;
    setTimeout(() => { world.unlockFinal(); audio.sfx("secret"); toast(T(cfg.messages.unlocked), 7000); objectives(); }, 3200);
  }
  if (any) save();
  objectives();
}

/* ---------------- modal ---------------- */
const modal = $("#modal"); let modalClose = null;
function showModal({ kicker = "", title = "", text = "", button = "Continue", big = false, staggered = false, onClose }) {
  modalOpen = true; if (document.pointerLockElement) document.exitPointerLock();
  $("#mKicker").textContent = kicker; $("#mTitle").textContent = title;
  const body = $("#mBody"); body.innerHTML = "";
  text.split("\n\n").forEach((para, i) => { const p = document.createElement("p"); p.textContent = para; if (staggered) p.style.animationDelay = 0.9 + i * 1.1 + "s"; body.appendChild(p); });
  body.classList.toggle("stag", staggered); modal.classList.toggle("big", big);
  const b = $("#mBtn"); b.textContent = button;
  modal.classList.add("show"); hidePrompt();
  modalClose = () => { modal.classList.remove("show"); modalOpen = false; modalClose = null; relock(); onClose && onClose(); };
  b.onclick = modalClose;
}
function relock() { if (usePL && started && !paused && (!cine || cine.kind === "intro")) { try { canvas.requestPointerLock(); } catch (e) {} } }

/* ---------------- photo viewer ---------------- */
const viewer = $("#viewer"); let viewing = null, dwell = { f: null, t: 0 }, suppress = null, activeFrame = null;
function markViewed(f) { if (!S.viewed.includes(f.index)) { S.viewed.push(f.index); save(); checkMissions(); } }
function activateFrame(f) { activeFrame = f; audio.playTrack(f.cfg.song); markViewed(f); }
function openViewer(f) {
  viewing = f; modalOpen = true; if (document.pointerLockElement) document.exitPointerLock();
  $("#vImg").src = f.cfg.image; $("#vCap").textContent = T(f.cfg.caption || ""); $("#vSong").textContent = f.cfg.songTitle ? "♪ " + f.cfg.songTitle : "♪ now playing";
  viewer.classList.add("show"); hidePrompt(); audio.sfx("open"); activateFrame(f);
}
function closeViewer() {
  if (!viewing) return; viewer.classList.remove("show"); suppress = viewing; viewing = null; modalOpen = false; activeFrame = null;
  audio.stopTrack(); relock();
}
$("#vClose").onclick = closeViewer; viewer.onclick = (e) => { if (e.target === viewer) closeViewer(); };

/* memory wall collage */
const wallEl = $("#wall");
function openWall() {
  modalOpen = true; if (document.pointerLockElement) document.exitPointerLock();
  $("#wGrid").innerHTML = ""; cfg.frames.forEach((f, i) => {
    const d = document.createElement("button"); d.className = "tile"; d.style.setProperty("--r", ((i * 37) % 7 - 3) + "deg");
    d.innerHTML = `<img src="${f.image}" alt=""><span>${T(f.caption || "")}</span>`;
    d.onclick = () => { audio.playTrack(f.cfg ? f.cfg.song : f.song); $("#wNow").textContent = "♪ " + (f.songTitle || "now playing"); };
    $("#wGrid").appendChild(d);
  });
  $("#wNow").textContent = T(cfg.messages.memoryWall.text); wallEl.classList.add("show"); hidePrompt(); audio.sfx("secret");
  secret("wall");
}
$("#wClose").onclick = () => { wallEl.classList.remove("show"); modalOpen = false; audio.stopTrack(); relock(); };

function secret(id) { if (!S.secrets.includes(id)) { S.secrets.push(id); save(); objectives(); } }

/* ---------------- interaction handlers ---------------- */
const H = {
  envelope() { audio.sfx("open"); const m = cfg.messages.envelope; showModal({ kicker: "Mission 1", title: m.title, text: T(m.text), onClose: () => { if (!S.envelope) { S.envelope = true; save(); checkMissions(); } } }); },
  bench() { audio.sfx("secret"); const m = cfg.messages.secretBench; secret("bench"); showModal({ kicker: "A secret place", title: m.title, text: T(m.text) }); },
  heart() { audio.sfx("secret"); const m = cfg.messages.heartTree; secret("heart"); showModal({ kicker: "A secret place", title: m.title, text: T(m.text) }); },
  letter() { audio.sfx("open"); const m = cfg.messages.secretLetter; secret("letter"); showModal({ kicker: "A secret letter", title: m.title, text: T(m.text) }); },
  wall: openWall,
  gift() {
    if (S.gift) { const m = cfg.messages.gift; return showModal({ kicker: "Mission 4", title: m.title, text: T(m.text) }); }
    audio.sfx("open"); world.openGift(); const m = cfg.messages.gift;
    setTimeout(() => showModal({ kicker: "Mission 4", title: m.title, text: T(m.text), onClose: () => { S.gift = true; save(); checkMissions(); } }), 900);
  },
  cake: finalCelebration,
};

function collectStar(s) {
  S.stars[s.i] = true; save(); world.collectStar(s); audio.sfx("collect");
  const m = cfg.messages.stars[s.i] || { title: "A memory star", text: "" };
  showModal({ kicker: `Memory star ${S.stars.filter(Boolean).length} of 3`, title: m.title, text: T(m.text), onClose: checkMissions });
}

/* ---------------- final celebration ---------------- */
function finalCelebration() {
  cine = { t: 0, dur: 9, kind: "orbit", from: camera.position.clone(), yaw0: P.yaw };
  hidePrompt(); if (document.pointerLockElement) document.exitPointerLock();
  audio.sfx("mission"); setTimeout(() => { audio.playFinal(); world.confetti(9); }, 600);
}
function endCelebration() {
  const c = cine; cine = null;
  // stand in front of the cake, looking at it
  P.pos.set(c.endX, 0, c.endZ); P.yaw = c.endYaw; P.pitch = -0.2;
  showModal({ kicker: "Happy Birthday", title: cfg.name, text: T(cfg.finalWish), staggered: true, big: true, button: "Keep exploring",
    onClose: () => { S.final = true; save(); objectives(); } });
}

/* ---------------- start button ---------------- */
$("#startBtn").onclick = () => {
  if (started) return;
  audio.unlock(); audio.setVolume(+vol.value); audio.startBgm();
  started = true; $("#start").classList.remove("show"); $("#start").classList.add("gone");
  document.body.classList.add("playing");
  cine = { t: 0, dur: 5, kind: "intro" };
  objectives(); checkMissions(); resize();
  if (S.unlocked) world.unlockFinal();
  S.stars.forEach((g, i) => { if (g) world.collectStar(world.stars[i]); });
  if (S.gift) { world.gift.userData.lid.position.y = 1.08; world.gift.userData.lid.rotation.z = 0.9; }
  relock();
  setTimeout(() => { $("#welcome").classList.add("show"); setTimeout(() => $("#welcome").classList.remove("show"), 11000); }, 4800);
};
$("#welcome").onclick = () => $("#welcome").classList.remove("show");

/* ---------------- pause ---------------- */
const pauseEl = $("#pause");
function setPaused(v) { if (paused === v || !started) return; paused = v; pauseEl.classList.toggle("show", v); if (!v) relock(); }
$("#resume").onclick = () => setPaused(false);
$("#pauseBtn").onclick = () => setPaused(true);
$("#quality").value = qName;
$("#quality").onchange = (e) => { S.quality = e.target.value; save(); location.reload(); };
$("#reset").onclick = () => { if (confirm("Reset all progress and start the adventure again?")) { localStorage.removeItem(SAVE); location.reload(); } };
document.addEventListener("pointerlockchange", () => {
  if (usePL && started && !document.pointerLockElement && !modalOpen && !cine && !paused) setPaused(true);
});
document.addEventListener("pointerlockerror", () => { usePL = false; });

/* ---------------- input ---------------- */
addEventListener("keydown", (e) => {
  if (e.repeat) return; keys[e.code] = true;
  if (e.code === "KeyE" || e.code === "Enter") {
    if (viewing) return closeViewer(); if (modalClose) return modalClose(); if (wallEl.classList.contains("show")) return $("#wClose").click();
    if (input()) actReq = true;
  }
  if (e.code === "Space") { e.preventDefault(); jumpReq = true; }
  if (e.code === "Escape") { if (viewing) closeViewer(); else if (wallEl.classList.contains("show")) $("#wClose").click(); else if (modalClose) modalClose(); else if (!usePL && started) setPaused(!paused); }
  if (e.code === "KeyM") muteBtn.click();
});
addEventListener("keyup", (e) => { keys[e.code] = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
const MOUSE = 0.0022;
addEventListener("mousemove", (e) => {
  if (!input()) return;
  if (document.pointerLockElement === canvas || (!usePL && (e.buttons & 1))) { P.yaw -= e.movementX * MOUSE; P.pitch = Math.max(-1.45, Math.min(1.45, P.pitch - e.movementY * MOUSE)); }
});
canvas.addEventListener("click", () => { if (input() && usePL && !document.pointerLockElement) relock(); });

// touch: left = joystick, right = look
const touches = new Map(); const joyEl = $("#joy"), knob = $("#knob");
function tStart(e) {
  if (e.target.closest("button, input, select, #audioCtl")) return;
  for (const t of e.changedTouches) {
    const left = t.clientX < innerWidth * 0.45;
    touches.set(t.identifier, { kind: left ? "joy" : "look", sx: t.clientX, sy: t.clientY, lx: t.clientX, ly: t.clientY });
    if (left) { joyEl.style.left = t.clientX - 55 + "px"; joyEl.style.top = t.clientY - 55 + "px"; joyEl.classList.add("on"); knob.style.transform = "translate(0,0)"; }
  }
}
function tMove(e) {
  for (const t of e.changedTouches) {
    const o = touches.get(t.identifier); if (!o) continue; e.preventDefault();
    if (o.kind === "joy") {
      let dx = t.clientX - o.sx, dy = t.clientY - o.sy; const d = Math.hypot(dx, dy), m = 55; if (d > m) { dx *= m / d; dy *= m / d; }
      joy.x = dx / m; joy.y = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`;
    } else if (input()) {
      P.yaw -= (t.clientX - o.lx) * 0.0052; P.pitch = Math.max(-1.45, Math.min(1.45, P.pitch - (t.clientY - o.ly) * 0.0052)); o.lx = t.clientX; o.ly = t.clientY;
    }
  }
}
function tEnd(e) {
  for (const t of e.changedTouches) { const o = touches.get(t.identifier); if (o && o.kind === "joy") { joy.x = joy.y = 0; joyEl.classList.remove("on"); } touches.delete(t.identifier); }
}
const hud = $("#hud");
hud.addEventListener("touchstart", tStart, { passive: true }); addEventListener("touchmove", tMove, { passive: false }); addEventListener("touchend", tEnd); addEventListener("touchcancel", tEnd);
$("#btnJump").addEventListener("touchstart", (e) => { e.preventDefault(); e.stopPropagation(); jumpReq = true; }, { passive: false });
$("#btnAct").addEventListener("touchstart", (e) => { e.preventDefault(); e.stopPropagation(); if (input()) actReq = true; }, { passive: false });
$("#btnAct").addEventListener("click", () => { if (input() && !isTouch) actReq = true; });

/* ---------------- interaction scan ---------------- */
const promptEl = $("#prompt"); let curTarget = null;
function hidePrompt() { promptEl.classList.remove("show"); $("#btnAct").classList.remove("ready"); curTarget = null; }
const fwd = new THREE.Vector3();
function scan() {
  if (!input()) { if (curTarget) hidePrompt(); return; }
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  let best = null, bestScore = -1;
  const consider = (x, z, r, label, kind, ref, face = true, nx, nz) => {
    const dx = x - P.pos.x, dz = z - P.pos.z, d = Math.hypot(dx, dz); if (d > r) return;
    const dot = d < 0.01 ? 1 : (dx * fx + dz * fz) / d;
    if (face && dot < 0.45) return;
    if (nx !== undefined && (P.pos.x - x) * nx + (P.pos.z - z) * nz < 0.2) return;   // must be in front of a frame
    const score = dot * 2 - d / r; if (score > bestScore) { bestScore = score; best = { x, z, r, label, kind, ref, d }; }
  };
  world.interactables.forEach((it) => { if (it.enabled && !it.enabled()) return; consider(it.x, it.z, it.r, it.label, it.id, it, it.face); });
  world.frames.forEach((f) => { if (f.spot === "final" && !world.finalReady) return; consider(f.x, f.z, 2.8, "View this memory", "frame", f, true, f.nx, f.nz); });
  curTarget = best;
  if (best) { $("#promptText").textContent = best.label; promptEl.classList.add("show"); $("#btnAct").classList.add("ready"); } else { promptEl.classList.remove("show"); $("#btnAct").classList.remove("ready"); }

  // dwell near a frame: music starts on its own after a moment
  const near = best && best.kind === "frame" ? best.ref : null;
  if (suppress && (!near || near !== suppress)) { const d = Math.hypot(suppress.x - P.pos.x, suppress.z - P.pos.z); if (d > 3.6) suppress = null; }
  if (near && near !== suppress && best.d < 2.4) {
    if (dwell.f !== near) { dwell.f = near; dwell.t = 0; } else { dwell.t += dtGlobal; if (dwell.t > 1.2 && activeFrame !== near) activateFrame(near); }
  } else dwell.f = null;
  if (activeFrame && !viewing) {
    const d = Math.hypot(activeFrame.x - P.pos.x, activeFrame.z - P.pos.z);
    if (d > 4.2) { activeFrame = null; audio.stopTrack(); }
  }
  if (actReq && best) {
    actReq = false;
    if (best.kind === "frame") { openViewer(best.ref); } else if (H[best.kind]) H[best.kind]();
  } else actReq = false;
}

/* ---------------- movement + collision ---------------- */
const PR = 0.38;
function collide() {
  for (let k = 0; k < 2; k++) for (const c of world.colliders) {
    if (c.t === "c") {
      const dx = P.pos.x - c.x, dz = P.pos.z - c.z, d = Math.hypot(dx, dz), m = c.r + PR;
      if (d < m) { const nx = d < 1e-4 ? 1 : dx / d, nz = d < 1e-4 ? 0 : dz / d; P.pos.x = c.x + nx * m; P.pos.z = c.z + nz * m; }
    } else {
      const qx = Math.max(c.x0, Math.min(P.pos.x, c.x1)), qz = Math.max(c.z0, Math.min(P.pos.z, c.z1)), dx = P.pos.x - qx, dz = P.pos.z - qz, d = Math.hypot(dx, dz);
      if (d < PR) {
        if (d > 1e-4) { P.pos.x = qx + (dx / d) * PR; P.pos.z = qz + (dz / d) * PR; }
        else { const l = P.pos.x - c.x0, r = c.x1 - P.pos.x, t = P.pos.z - c.z0, b = c.z1 - P.pos.z, m = Math.min(l, r, t, b); if (m === l) P.pos.x = c.x0 - PR; else if (m === r) P.pos.x = c.x1 + PR; else if (m === t) P.pos.z = c.z0 - PR; else P.pos.z = c.z1 + PR; }
      }
    }
  }
  const rr = Math.hypot(P.pos.x, P.pos.z); if (rr > 42) { P.pos.x *= 42 / rr; P.pos.z *= 42 / rr; }
}
function move(dt) {
  let mx = 0, mz = 0;
  if (input()) {
    mz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + -joy.y;
    mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x;
    const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    if (jumpReq && P.onGround) { P.vy = 4.7; P.onGround = false; }
  }
  jumpReq = false;
  const run = keys.ShiftLeft || keys.ShiftRight || Math.hypot(joy.x, joy.y) > 0.92;
  const sp = run ? 5.4 : 3.3, s = Math.sin(P.yaw), c = Math.cos(P.yaw);
  const tx = (mx * c - mz * s) * sp, tz = (-mx * s - mz * c) * sp, k = Math.min(1, dt * 9);
  P.vel.x += (tx - P.vel.x) * k; P.vel.y += (tz - P.vel.y) * k;
  P.pos.x += P.vel.x * dt; P.pos.z += P.vel.y * dt; collide();
  const g = world.groundAt(P.pos.x, P.pos.z);
  P.vy -= 13 * dt; P.pos.y += P.vy * dt;
  if (P.pos.y <= g) { P.pos.y = g; P.vy = 0; P.onGround = true; }
  const speed = P.vel.length(); if (P.onGround) P.bob += dt * speed * 2.1;
  const bobY = P.onGround ? Math.sin(P.bob) * 0.035 * Math.min(1, speed / 3) : 0;
  P.camY += (P.pos.y + 1.68 + bobY - P.camY) * Math.min(1, dt * 14);
  camera.position.set(P.pos.x, P.camY, P.pos.z);
  camera.rotation.set(P.pitch + (P.onGround ? Math.sin(P.bob * 0.5) * 0.002 * speed : 0), P.yaw, Math.sin(P.bob * 0.5) * 0.0025 * Math.min(1, speed / 3));
}

/* ---------------- cinematics ---------------- */
const ease = (t) => t * t * (3 - 2 * t);
const lookV = new THREE.Vector3();
function runCine(dt) {
  cine.t += dt; const k = Math.min(1, cine.t / cine.dur);
  if (cine.kind === "intro") {
    const e = ease(k);
    const a = new THREE.Vector3(10, 22, 44), b = new THREE.Vector3(0, 1.7, 30);
    camera.position.lerpVectors(a, b, e); lookV.set(0, THREE.MathUtils.lerp(2, 2.2, e), THREE.MathUtils.lerp(-10, 5, e)); camera.lookAt(lookV);
    if (k >= 1) { cine = null; P.yaw = 0; P.pitch = 0; P.camY = 1.7; camera.rotation.order = "YXZ"; if (usePL && !document.pointerLockElement) toast("Click anywhere to look around", 5000); }
  } else {
    const cp = world.cakePos, e = ease(k);
    const ang = -2.4 + e * 5.2;   // swing around the cake
    const r = THREE.MathUtils.lerp(4.6, 2.7, e), y = THREE.MathUtils.lerp(1.9, 1.5, Math.sin(k * Math.PI) * 0.6 + k * 0.4);
    camera.position.set(cp.x + Math.cos(ang) * r, y + Math.sin(k * 6.28) * 0.15, cp.z + Math.sin(ang) * r);
    lookV.set(cp.x, 1.2, cp.z); camera.lookAt(lookV);
    cine.endX = cp.x - 2.9; cine.endZ = cp.z + 0.4; cine.endYaw = Math.atan2(-(cp.x - cine.endX), -(cp.z - cine.endZ));
    if (k >= 1) { endCelebration(); }
  }
}

/* ---------------- resize / loop ---------------- */
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w / h < 0.8 ? 80 : 72; camera.updateProjectionMatrix(); world.setViewHeight(h * pr);
}
addEventListener("resize", resize); addEventListener("orientationchange", () => setTimeout(resize, 200));
resize();

let last = performance.now(), dtGlobal = 0.016, clock = 0, fpsAcc = 0, fpsN = 0, fpsT = 0;
camera.position.set(10, 22, 44); camera.lookAt(0, 2, -10);
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; dtGlobal = dt; clock += dt;
  if (started && !paused) {
    if (cine) runCine(dt); else move(dt);
    scan();
    world.stars.forEach((s) => { if (!s.got && !S.stars[s.i] && input() && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 1.7) collectStar(s); });
    world.update(dt, clock, cine ? camera.position : P.pos);
  } else if (!started) {
    world.update(dt, clock, camera.position); camera.position.x = 10 + Math.sin(clock * 0.15) * 4; camera.lookAt(0, 2, -10);
  } else world.update(0, clock, P.pos);
  renderer.render(scene, camera);
  // adaptive resolution
  fpsAcc += dt; fpsN++; fpsT += dt;
  if (fpsT > 2.5 && started) {
    const fps = fpsN / fpsAcc; fpsAcc = fpsN = fpsT = 0;
    if (fps < 28 && pr > 0.6) { pr = Math.max(0.6, pr * 0.85); renderer.setPixelRatio(pr); resize(); }
    else if (fps > 58 && pr < Math.min(devicePixelRatio, Q.pr) - 0.05) { pr = Math.min(Math.min(devicePixelRatio, Q.pr), pr * 1.1); renderer.setPixelRatio(pr); resize(); }
  }
}
requestAnimationFrame(loop);
