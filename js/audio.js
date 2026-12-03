// Audio manager: one background track, one "focus" track (photo song / final song),
// optional sfx. Everything routes through Web Audio gain nodes so fades and volume work on iOS too.
export class AudioManager {
  constructor(cfg) {
    this.cfg = cfg;
    this.ctx = null;
    this.volume = 0.8;
    this.muted = false;
    this.els = new Map();     // src -> {el, gain}
    this.bgm = null;
    this.track = null;        // currently playing focus track {el,gain,src}
    this.sfxBuf = new Map();
    this.synthNodes = [];
  }

  /** Must be called from a user gesture (the START button). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.master.connect(this.ctx.destination);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.7;
      this.sfxGain.connect(this.master);
    }
    if (this.ctx.state !== "running") this.ctx.resume();
  }

  _get(src) {
    if (this.els.has(src)) return this.els.get(src);
    const el = new Audio();
    el.crossOrigin = "anonymous";
    el.preload = "auto";
    el.src = src;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    this.ctx.createMediaElementSource(el).connect(gain);
    gain.connect(this.master);
    const o = { el, gain, src };
    this.els.set(src, o);
    return o;
  }

  _fade(gainNode, to, secs) {
    const t = this.ctx.currentTime, g = gainNode.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(to, t + Math.max(0.02, secs));
  }

  setVolume(v) {
    this.volume = v;
    if (this.master) this._fade(this.master, this.muted ? 0 : v, 0.15);
  }
  setMuted(m) {
    this.muted = m;
    if (this.master) this._fade(this.master, m ? 0 : this.volume, 0.25);
  }

  /* ---------- background music ---------- */
  startBgm() {
    if (!this.cfg.bgm) return;
    this.bgm = this._get(this.cfg.bgm);
    this.bgm.el.loop = true;
    this.bgm.el.play().catch(() => {});
    this._fade(this.bgm.gain, this.cfg.bgmVolume, 3);
  }
  _bgmDuck() {
    if (!this.bgm) return;
    this._fade(this.bgm.gain, 0, 1);
    const b = this.bgm;
    clearTimeout(this._duckT);
    this._duckT = setTimeout(() => { if (this.track || this._synthPlaying) b.el.pause(); }, 1100);
  }
  _bgmRestore() {
    if (!this.bgm) return;
    clearTimeout(this._duckT);
    this.bgm.el.play().catch(() => {});
    this._fade(this.bgm.gain, this.cfg.bgmVolume, 2);
  }

  /* ---------- focus tracks (photo songs) ---------- */
  playTrack(src, { loop = true, onEnd } = {}) {
    if (!this.ctx) return;
    if (this.track && this.track.src === src) return;   // already playing
    this._stopSynth();
    this._retire(this.track);
    this._bgmDuck();
    const t = this._get(src);
    t.el.loop = loop;
    t.el.currentTime = 0;
    t.el.onended = () => { if (this.track === t) { this.track = null; this._bgmRestore(); onEnd && onEnd(); } };
    t.el.onerror = () => { if (this.track === t) { this.track = null; this._bgmRestore(); } };
    t.el.play().catch(() => {});
    this._fade(t.gain, 0.95, 1.2);
    this.track = t;
  }
  _retire(t) {
    if (!t) return;
    this._fade(t.gain, 0, 0.9);
    setTimeout(() => { if (this.track !== t) t.el.pause(); }, 1000);
  }
  /** Fade the focus track out and bring the background music back. */
  stopTrack() {
    this._stopSynth();
    if (this.track) { this._retire(this.track); this.track = null; }
    this._bgmRestore();
  }

  /* ---------- final birthday song (file, or built-in music box fallback) ---------- */
  playFinal(onEnd) {
    const src = this.cfg.finalSong;
    const fallback = () => { this.track = null; this._playMusicBox(onEnd); };
    if (!src) return fallback();
    this.playTrack(src, { loop: false, onEnd });
    const t = this.track;
    if (t) {
      t.el.onerror = fallback;
      t.el.addEventListener("error", fallback, { once: true });
    }
  }

  /* ---------- sound effects ---------- */
  sfx(name) {
    if (!this.ctx) return;
    const path = this.cfg.sfx && this.cfg.sfx[name];
    if (path) return this._playBuffer(path).catch(() => this._synth(name));
    this._synth(name);
  }
  async _playBuffer(path) {
    if (!this.sfxBuf.has(path)) {
      this.sfxBuf.set(path, fetch(path).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => this.ctx.decodeAudioData(b)));
    }
    const buf = await this.sfxBuf.get(path);
    const s = this.ctx.createBufferSource();
    s.buffer = buf; s.connect(this.sfxGain); s.start();
  }
  _tone(freq, t0, dur, vol = 0.18, type = "sine", dest = this.sfxGain) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    const t = c.currentTime + t0;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  _synth(name) {
    const n = (f) => f;
    switch (name) {
      case "collect": [1047, 1319, 1568, 2093].forEach((f, i) => { this._tone(f, i * 0.07, 0.7, 0.14); this._tone(f * 2, i * 0.07, 0.4, 0.04); }); break;
      case "mission": [523, 659, 784, 1047, 1319].forEach((f, i) => { this._tone(f, i * 0.12, 1.1, 0.14, "triangle"); this._tone(f * 2, i * 0.12, 0.8, 0.04); }); break;
      case "secret":  [659, 988].forEach((f, i) => this._tone(f, i * 0.18, 1.4, 0.12)); break;
      case "open": {   // soft paper swish
        const c = this.ctx, len = c.sampleRate * 0.35, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2) * 0.5;
        const s = c.createBufferSource(), f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2200;
        s.buffer = b; s.connect(f); f.connect(this.sfxGain); s.start();
        this._tone(880, 0.1, 0.8, 0.06);
        break;
      }
    }
  }

  /* ---------- music-box "Happy Birthday" fallback ---------- */
  _playMusicBox(onEnd) {
    this._stopSynth();
    this._bgmDuck();
    this._synthPlaying = true;
    const F = { G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, F5: 698, G5: 784 };
    const m = [["G4", .75], ["G4", .25], ["A4", 1], ["G4", 1], ["C5", 1], ["B4", 2],
               ["G4", .75], ["G4", .25], ["A4", 1], ["G4", 1], ["D5", 1], ["C5", 2],
               ["G4", .75], ["G4", .25], ["G5", 1], ["E5", 1], ["C5", 1], ["B4", 1], ["A4", 1],
               ["F5", .75], ["F5", .25], ["E5", 1], ["C5", 1], ["D5", 1], ["C5", 2.5]];
    const beat = 0.62; let t = 0.2;
    const bus = this.ctx.createGain(); bus.gain.value = 0.9; bus.connect(this.master);
    this._synthBus = bus;
    m.forEach(([n, b]) => {
      const f = F[n];
      this._tone(f, t, 1.4, 0.16, "sine", bus);
      this._tone(f * 2, t, 0.8, 0.05, "sine", bus);
      this._tone(f * 3, t, 0.4, 0.015, "sine", bus);
      t += b * beat;
    });
    clearTimeout(this._synthT);
    this._synthT = setTimeout(() => {
      this._synthPlaying = false;
      this._bgmRestore();
      onEnd && onEnd();
    }, (t + 1.5) * 1000);
  }
  _stopSynth() {
    clearTimeout(this._synthT);
    if (this._synthPlaying && this._synthBus) {
      this._fade(this._synthBus, 0, 0.6);
      this._synthPlaying = false;
    }
  }
}
