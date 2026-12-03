import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const QUALITY = {
  low:    { pr: 1,   shadows: 0,    grass: 0,    trees: 22, forest: 70,  flowers: 140, fire: 70,  lights: 0, reflect: false, bf: 6,  aa: false },
  medium: { pr: 1.5, shadows: 1024, grass: 2500, trees: 30, forest: 110, flowers: 280, fire: 140, lights: 2, reflect: false, bf: 10, aa: true },
  high:   { pr: 2,   shadows: 2048, grass: 8000, trees: 38, forest: 150, flowers: 460, fire: 240, lights: 4, reflect: true,  bf: 14, aa: true },
};

const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rng = mulberry(11);
const R = (a, b) => a + (b - a) * rng();
const pick = (a) => a[Math.floor(rng() * a.length)];
const U = { time: { value: 0 }, scale: { value: 600 } };
const T = {};

function ctex(w, h, draw, rep = [1, 1], srgb = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeTextures(name) {
  T.grass = ctex(512, 512, (g, w, h) => {
    g.fillStyle = "#58803d"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `hsl(${82 + rng() * 38},${34 + rng() * 26}%,${26 + rng() * 30}%)`; g.fillRect(rng() * w, rng() * h, 2, 2 + rng() * 5); }
  }, [110, 110]);
  T.path = ctex(256, 256, (g, w, h) => {
    g.fillStyle = "#c2ad98"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 100; i++) {
      const x = rng() * w, y = rng() * h, r = 8 + rng() * 9;
      g.fillStyle = `hsl(${18 + rng() * 22},${12 + rng() * 12}%,${56 + rng() * 18}%)`;
      g.beginPath(); g.ellipse(x, y, r, r * 0.8, rng() * 3, 0, 7); g.fill();
      g.strokeStyle = "rgba(70,50,40,.35)"; g.lineWidth = 1.5; g.stroke();
    }
    g.globalCompositeOperation = "destination-out";
    let gr = g.createLinearGradient(0, 0, w * 0.16, 0); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w * 0.16, h);
    gr = g.createLinearGradient(w, 0, w * 0.84, 0); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(w * 0.84, 0, w * 0.16, h);
  });
  T.path.wrapS = THREE.ClampToEdgeWrapping;
  T.wood = ctex(256, 256, (g, w, h) => {
    g.fillStyle = "#a07048"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(60,35,15,${0.15 + rng() * 0.2})`; g.fillRect(i * 32, 0, 2, h); }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rng() < 0.5 ? "50,30,10" : "190,140,90"},.18)`; g.fillRect(rng() * w, rng() * h, 1, 8 + rng() * 40); }
  });
  T.stone = ctex(256, 256, (g, w, h) => {
    g.fillStyle = "#a39b91"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
      const ox = (y % 2) * 32;
      g.fillStyle = `hsl(30,${6 + rng() * 8}%,${48 + rng() * 22}%)`; g.fillRect(x * 64 + ox + 2, y * 32 + 2, 60, 28);
    }
  });
  const radial = (stops, s = 128) => ctex(s, s, (g) => {
    const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, s, s);
  }, [1, 1], false);
  T.glow = radial([[0, "rgba(255,255,255,1)"], [0.25, "rgba(255,255,255,.55)"], [1, "rgba(255,255,255,0)"]]);
  T.blob = radial([[0, "rgba(20,25,15,.55)"], [1, "rgba(20,25,15,0)"]]);
  T.cloud = ctex(256, 128, (g) => {
    for (let i = 0; i < 22; i++) {
      const x = 40 + rng() * 176, y = 50 + rng() * 30, r = 20 + rng() * 28;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,225,215,.5)"); gr.addColorStop(1, "rgba(255,225,215,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    }
  }, [1, 1], false);
  T.heart = ctex(64, 64, (g) => {
    g.fillStyle = "#ffb3c8"; g.shadowColor = "#ff8fb0"; g.shadowBlur = 8;
    g.beginPath(); g.moveTo(32, 54); g.bezierCurveTo(6, 34, 8, 12, 24, 12); g.bezierCurveTo(30, 12, 32, 18, 32, 20);
    g.bezierCurveTo(32, 18, 34, 12, 40, 12); g.bezierCurveTo(56, 12, 58, 34, 32, 54); g.fill();
  }, [1, 1]);
  T.sign = ctex(512, 256, (g, w, h) => {
    g.fillStyle = "#e9d3b0"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#8a5a3a"; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = "#6a3b3f"; g.textAlign = "center"; g.font = "italic 56px Georgia, serif"; g.fillText("Welcome to", w / 2, 95);
    g.font = "bold 84px Georgia, serif"; g.fillText(name + "'s World", w / 2, 185);
  });
}

function makeSky(radius, sunDir) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sunDir: { value: sunDir } },
    vertexShader: "varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec3 vP; uniform vec3 sunDir;
      void main(){ float h=clamp(vP.y,-.1,1.);
        vec3 top=vec3(.16,.14,.34), mid=vec3(.82,.45,.58), hor=vec3(1.,.74,.52);
        vec3 c=mix(hor,mid,smoothstep(0.,.26,h)); c=mix(c,top,smoothstep(.18,.85,h));
        float s=max(dot(normalize(vP),sunDir),0.);
        c+=vec3(1.,.68,.4)*pow(s,22.)*.85+vec3(1.,.9,.7)*pow(s,500.)*2.2;
        c=mix(c,vec3(.55,.38,.36),smoothstep(0.,-.12,vP.y));
        gl_FragColor=vec4(c,1.); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), m);
  s.frustumCulled = false; s.userData.ns = true;
  return s;
}

function glowPoints(list, drift = 0.25) {
  const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n);
  const c = new THREE.Color();
  list.forEach((p, i) => {
    pos.set([p.x, p.y, p.z], i * 3); c.set(p.c || "#ffe2b0"); col.set([c.r, c.g, c.b], i * 3); sz[i] = p.s || 0.3; ph[i] = rng();
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  g.setAttribute("size", new THREE.BufferAttribute(sz, 1));
  g.setAttribute("phase", new THREE.BufferAttribute(ph, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time: U.time, scale: U.scale, tex: { value: T.glow }, drift: { value: drift } },
    vertexShader: `attribute float size, phase; attribute vec3 aColor; uniform float time, scale, drift; varying vec3 vC; varying float vA;
      void main(){ vec3 p=position; p.y+=sin(time*.6+phase*6.28)*drift; p.x+=cos(time*.4+phase*9.)*drift*.8; p.z+=sin(time*.5+phase*4.)*drift*.8;
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=size*scale/-mv.z; vC=aColor; vA=.62+.38*sin(time*(1.4+phase*2.)+phase*40.); }`,
    fragmentShader: "uniform sampler2D tex; varying vec3 vC; varying float vA; void main(){ float a=texture2D(tex,gl_PointCoord).a*vA; gl_FragColor=vec4(vC,a); }",
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.userData.ns = true;
  return pts;
}

export function buildWorld({ scene, renderer, camera, cfg, Q, loader }) {
  makeTextures(cfg.name);
  const root = new THREE.Group(); scene.add(root);
  const colliders = [], interactables = [], anims = [], fairy = [], finalFairy = [];
  const circ = (x, z, r) => colliders.push({ t: "c", x, z, r });
  const bbox = (x, z, hx, hz) => colliders.push({ t: "b", x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz });
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const A = (g, m, x = 0, y = 0, z = 0, parent = root) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); parent.add(o); return o; };
  const std = (o) => new THREE.MeshStandardMaterial(o);

  /* ---------- sky, light, fog ---------- */
  const sunDir = V(-0.55, 0.13, -0.83).normalize();
  const sky = makeSky(450, sunDir); root.add(sky);
  const envScene = new THREE.Scene(); envScene.add(makeSky(50, sunDir));
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envScene, 0.02).texture; pm.dispose();
  scene.fog = new THREE.FogExp2(0xeaa98f, 0.0105);
  scene.add(new THREE.HemisphereLight(0xffc9b0, 0x5d6e45, 0.95));
  const sun = new THREE.DirectionalLight(0xffc48f, 3.1);
  if (Q.shadows) {
    sun.castShadow = true; sun.shadow.mapSize.set(Q.shadows, Q.shadows);
    const c = sun.shadow.camera; c.left = -30; c.right = 30; c.top = 30; c.bottom = -30; c.near = 1; c.far = 170;
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
  }
  scene.add(sun, sun.target);
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.cloud, transparent: true, opacity: 0.7, depthWrite: false, fog: false }));
    const a = R(-2.6, -0.5) + i * 0.1; s.position.set(Math.cos(a * 2.4) * 230, R(45, 80), Math.sin(a * 2.4) * 230 - 40); s.scale.set(R(120, 190), R(40, 60), 1); s.userData.ns = true; root.add(s);
  }

  /* ---------- ground ---------- */
  const ground = A(new THREE.PlaneGeometry(500, 500), std({ map: T.grass, roughness: 1, color: 0xcfe0b0 }));
  ground.rotation.x = -Math.PI / 2; ground.userData.nc = true;

  /* ---------- paths ---------- */
  const pathSamples = [], pathMat = new THREE.MeshStandardMaterial({ map: T.path, roughness: 0.9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  function ribbon(pts, w = 2.4) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], 0.03, p[1])));
    const n = Math.max(8, Math.ceil(curve.getLength() / 0.8)), pos = [], uv = [], nor = [], idx = [], out = [];
    let len = 0, prev = curve.getPoint(0);
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = curve.getPoint(t), tg = curve.getTangent(t); tg.y = 0; tg.normalize();
      len += p.distanceTo(prev); prev = p;
      const nx = -tg.z * w / 2, nz = tg.x * w / 2;
      pos.push(p.x + nx, 0.03, p.z + nz, p.x - nx, 0.03, p.z - nz);
      uv.push(0, len / w, 1, len / w); nor.push(0, 1, 0, 0, 1, 0);
      if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    curve.getSpacedPoints(Math.ceil(curve.getLength() / 1.5)).forEach((p) => out.push(p));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, pathMat); m.userData.nc = true; m.renderOrder = 1; root.add(m);
    out.forEach((p) => pathSamples.push(p));
    return out;
  }
  const pathA = ribbon([[0, 31], [0, 22], [0, 14], [2, 6], [1, -2], [2, -10], [7, -17], [13, -21], [16.5, -22.5]]);
  ribbon([[0, 14], [-6, 13], [-11.5, 12]]);
  ribbon([[2, 6], [9, 8], [15, 10]]);
  ribbon([[2, 6], [5, 1], [7, -3], [8.2, -5]]);
  ribbon([[1, -2], [-3, -4], [-6, -10], [-9, -16], [-12, -20], [-15, -21.5]]);
  ribbon([[0, 24], [-10, 25], [-22, 25]]);
  const plaza = A(new THREE.CircleGeometry(4.5, 40), pathMat, 0, 0.035, 29); plaza.rotation.x = -Math.PI / 2; plaza.userData.nc = true; plaza.renderOrder = 1;
  { const pt = T.stone.clone(); pt.repeat.set(3, 3); pt.needsUpdate = true; plaza.material = std({ map: pt, color: 0xe8d6c6, roughness: 0.9 }); plaza.renderOrder = 0; plaza.position.y = 0.04; }

  /* ---------- keep-out zones & helpers ---------- */
  const keep = [[-18, -6, 13], [11, -5, 6.5], [-14, 12, 8], [17, 12, 7], [20, -24, 10], [0, 29, 6], [4, -16, 4.5], [-2.8, 21, 3.5], [-27, 25, 5], [-15, -22, 4.5], [26, 22, 4], [-10, 1, 3], [24, 4, 3], [3, -27, 3]];
  const free = (x, z, pad = 0) => {
    for (const k of keep) if (Math.hypot(x - k[0], z - k[1]) < k[2] + pad) return false;
    for (const p of pathSamples) if (Math.abs(p.x - x) < 3.2 + pad && Math.abs(p.z - z) < 3.2 + pad && Math.hypot(p.x - x, p.z - z) < 3.2 + pad) return false;
    return true;
  };
  const inst = (geo, mat, items, colors) => {
    const m = new THREE.InstancedMesh(geo, mat, items.length), o = new THREE.Object3D(), c = new THREE.Color();
    items.forEach((it, i) => {
      o.position.set(it.x, it.y || 0, it.z); o.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0); o.scale.set(it.sx ?? it.s ?? 1, it.sy ?? it.s ?? 1, it.sz ?? it.s ?? 1);
      o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      if (colors) m.setColorAt(i, c.set(it.c));
    });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    root.add(m); return m;
  };

  /* ---------- trees ---------- */
  const canopyGeo = new THREE.IcosahedronGeometry(1, 2);
  { const p = canopyGeo.attributes.position, v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.16 * Math.sin(v.x * 4.1 + v.y * 3.3) * Math.cos(v.z * 3.7 + v.x * 2.1) + 0.07 * Math.sin(v.y * 9 + v.z * 7); p.setXYZ(i, v.x * n, v.y * n, v.z * n); }
    canopyGeo.computeVertexNormals(); }
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.22, 1, 7); trunkGeo.translate(0, 0.5, 0);
  const trees = [], canopies = [], shadows = [];
  const greens = ["#3f6b34", "#4d7c3a", "#5b8a3f", "#35603a", "#6b8f3d"], pinks = ["#e8a4bb", "#f0b8c8", "#dca0c4"];
  const addTree = (x, z, h, tone, big = 1) => {
    trees.push({ x, z, sx: 1 * big, sy: h, sz: 1 * big });
    const col = tone || (rng() < 0.18 ? pick(pinks) : pick(greens));
    const r = h * 0.36 * big;
    [[0, 0.95, 0, 1], [0.55, 0.72, 0.2, 0.72], [-0.5, 0.78, -0.3, 0.74], [0.1, 1.12, -0.4, 0.62]].forEach(([ox, oy, oz, k]) => {
      canopies.push({ x: x + ox * r, y: h * oy + r * 0.45, z: z + oz * r, s: r * k, ry: rng() * 6, c: col });
    });
    shadows.push({ x, y: 0.05, z, s: r * 2.4 });
    return r;
  };
  let tries = 0, placed = 0;
  while (placed < Q.trees && tries++ < 3000) {
    const x = R(-38, 38), z = R(-36, 36);
    if (!free(x, z, 1.5) || Math.hypot(x, z) > 40) continue;
    addTree(x, z, R(4.5, 7.5)); circ(x, z, 0.5); placed++;
  }
  for (let i = 0; i < Q.forest; i++) {
    const a = rng() * 6.283, d = R(40, 58), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!free(x, z, 0)) continue;
    addTree(x, z, R(7, 12), null, 1.25);
  }
  // special trees
  addTree(-29.5, 25, 7.5, "#4a7a3a", 1.3); circ(-29.5, 25, 0.8);            // secret bench tree
  addTree(2.2 + 1.8, -16, 7, "#f2b0c8", 1.45); circ(4, -16, 0.7);             // heart tree (re-uses canopy)
  inst(trunkGeo, std({ map: T.wood, color: 0x6b4a34, roughness: 1 }), trees);
  { const m = inst(canopyGeo, std({ roughness: 0.9, color: 0xffffff }), canopies, true); }
  { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    const m = inst(g, new THREE.MeshBasicMaterial({ map: T.blob, transparent: true, depthWrite: false, fog: true }), shadows); m.userData.ns = true; }

  /* ---------- fairy lights ---------- */
  const shell = (cx, cy, cz, r, n, arr, cols = ["#ffe2b0", "#ffd0dc", "#fff0c8"], s = 0.22) => {
    for (let i = 0; i < n; i++) {
      const u = rng() * 2 - 1, a = rng() * 6.283, k = Math.sqrt(1 - u * u), rr = r * R(0.8, 1.05);
      arr.push({ x: cx + k * Math.cos(a) * rr, y: cy + u * rr * 0.8, z: cz + k * Math.sin(a) * rr, c: pick(cols), s });
    }
  };
  canopies.filter((c, i) => i % 4 === 0 && Math.hypot(c.x, c.z) < 38).slice(0, 8).forEach((c) => shell(c.x, c.y, c.z, c.s * 1.05, 34, fairy));
  shell(4, 7.4, -16, 3.7, 130, fairy, ["#ffe6b8", "#ffc6d8", "#ffffff"], 0.24);   // heart tree glow
  const strand = (a, b, n, sag, arr, s = 0.2) => {
    for (let i = 0; i <= n; i++) { const t = i / n; arr.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * sag, z: a.z + (b.z - a.z) * t, c: "#ffe2b0", s }); }
  };

  /* ---------- grass blades ---------- */
  if (Q.grass) {
    const g = new THREE.ConeGeometry(0.028, 0.38, 3); g.translate(0, 0.19, 0);
    const items = [];
    for (let i = 0; i < Q.grass * 1.6 && items.length < Q.grass; i++) {
      const x = R(-44, 44), z = R(-44, 44);
      if (!free(x, z, -2.5) || pathSamples.some((p) => Math.abs(p.x - x) < 1.5 && Math.abs(p.z - z) < 1.5)) continue;
      items.push({ x, z, sy: R(0.6, 1.5), sx: R(0.8, 1.4), sz: 1, ry: rng() * 6, rz: R(-0.2, 0.2), c: `hsl(${85 + rng() * 30},45%,${30 + rng() * 22}%)` });
    }
    const m = inst(g, std({ roughness: 1 }), items, true); m.userData.ns = true;
  }

  /* ---------- flowers ---------- */
  const petalGeo = (() => {
    const parts = [];
    for (let i = 0; i < 6; i++) {
      const p = new THREE.SphereGeometry(1, 6, 4); p.scale(0.035, 0.012, 0.075); p.translate(0, 0, 0.07); p.rotateX(-0.35); p.rotateY((i / 6) * 6.283); parts.push(p);
    }
    return mergeGeometries(parts);
  })();
  const stemGeo = new THREE.CylinderGeometry(0.007, 0.009, 1, 4); stemGeo.translate(0, 0.5, 0);
  const centerGeo = new THREE.SphereGeometry(0.03, 6, 4);
  const beds = [[-5, 25, 3, 2], [5, 25, 3, 2], [-4.2, 16, 2.2, 3], [4.8, 18, 2, 3.5], [-6, 6, 3, 2.5], [6.5, 12, 2.2, 2.5], [10, 15, 3, 2], [-8, 20, 3, 2], [13, -14, 3, 2.5], [-3, -12, 2.5, 2.5], [9, -22, 3, 2], [-20, 20, 3.5, 2.5], [14, 2, 2.5, 2], [-19, 8, 3, 2]];
  const fCols = ["#f7a8c0", "#fbd0bb", "#d3b8f0", "#ffffff", "#f5df88", "#ff9fb8"];
  const flowers = [], glowFlowers = [], glowPts = [];
  for (let i = 0; i < Q.flowers; i++) {
    const b = pick(beds), a = rng() * 6.283, d = Math.sqrt(rng());
    const x = b[0] + Math.cos(a) * d * b[2], z = b[1] + Math.sin(a) * d * b[3];
    const o = { x, z, h: R(0.3, 0.75), s: R(0.9, 1.6), c: pick(fCols), ry: rng() * 6 };
    if (rng() < 0.09) { glowFlowers.push(o); glowPts.push({ x, y: o.h + 0.05, z, c: "#ffb8d8", s: 0.5 }); } else flowers.push(o);
  }
  const addFlowers = (list, emissive) => {
    inst(stemGeo, std({ color: 0x4d7a3a, roughness: 1 }), list.map((f) => ({ x: f.x, z: f.z, sy: f.h, sx: 1, sz: 1 })));
    const pm = emissive ? std({ roughness: 0.6, emissive: 0xff9ac0, emissiveIntensity: 0.9, side: THREE.DoubleSide }) : std({ roughness: 0.7, side: THREE.DoubleSide });
    inst(petalGeo, pm, list.map((f) => ({ x: f.x, y: f.h, z: f.z, s: f.s, ry: f.ry, rx: R(-0.3, 0.3), c: f.c })), true);
    inst(centerGeo, std({ color: 0xf2c84b, roughness: 0.6 }), list.map((f) => ({ x: f.x, y: f.h + 0.01, z: f.z, s: f.s })));
  };
  addFlowers(flowers, false); addFlowers(glowFlowers, true);
  // bushes
  const bushes = [];
  beds.forEach((b) => { for (let i = 0; i < 4; i++) { const a = rng() * 6.283; bushes.push({ x: b[0] + Math.cos(a) * (b[2] + 0.8), z: b[1] + Math.sin(a) * (b[3] + 0.8), y: 0.35, s: R(0.4, 0.75), sy: R(0.45, 0.7), c: pick(["#3d6a35", "#4a7a3a", "#33592f"]) }); } });
  inst(canopyGeo, std({ roughness: 1 }), bushes, true);
  // rocks
  const rocks = []; for (let i = 0; i < 30; i++) { const a = rng() * 6.283; rocks.push({ x: -18 + Math.cos(a) * R(9.6, 11.5), z: -6 + Math.sin(a) * R(9.6, 11.5), y: 0.12, s: R(0.25, 0.6), sy: R(0.4, 0.7), ry: rng() * 6, c: pick(["#8d8880", "#a39e94", "#77736c"]) }); }
  inst(new THREE.DodecahedronGeometry(1, 0), std({ roughness: 0.95, flatShading: true }), rocks, true);

  /* ---------- lake ---------- */
  const L = { x: -18, z: -6, r: 9.5 };
  circ(L.x, L.z, L.r + 0.1);
  const bed = A(new THREE.CircleGeometry(L.r + 0.3, 48), std({ color: 0x1d3a3c, roughness: 1 }), L.x, 0.015, L.z); bed.rotation.x = -Math.PI / 2; bed.userData.nc = true;
  let water;
  if (Q.reflect) {
    water = new Reflector(new THREE.CircleGeometry(L.r, 48), { textureWidth: 768, textureHeight: 768, color: 0x9a8ea6, clipBias: 0.003 });
    water.position.set(L.x, 0.05, L.z); water.rotation.x = -Math.PI / 2; water.userData.ns = true; root.add(water);
  } else {
    water = A(new THREE.CircleGeometry(L.r, 48), std({ color: 0x4a5a7c, roughness: 0.04, metalness: 0.35, envMapIntensity: 1.6 }), L.x, 0.05, L.z);
    water.rotation.x = -Math.PI / 2; water.userData.nc = true;
  }
  const wsp = []; for (let i = 0; i < 70; i++) { const a = rng() * 6.283, d = Math.sqrt(rng()) * (L.r - 0.5); wsp.push({ x: L.x + Math.cos(a) * d, y: 0.12, z: L.z + Math.sin(a) * d, c: "#ffd8c0", s: 0.28 }); }
  const waterSpark = glowPoints(wsp, 0.02); root.add(waterSpark);

  /* ---------- props: bench, lamp, frame, etc. ---------- */
  const woodM = std({ map: T.wood, roughness: 0.75 }), darkWood = std({ map: T.wood, color: 0x6a4a34, roughness: 0.8 }), iron = std({ color: 0x2b2a2e, roughness: 0.5, metalness: 0.6 });
  const lampBulb = std({ color: 0xfff0cf, emissive: 0xffc77a, emissiveIntensity: 2.2 });
  const glowList = []; // static halos

  function bench(x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g);
    A(new THREE.BoxGeometry(1.7, 0.07, 0.5), woodM, 0, 0.48, 0, g);
    A(new THREE.BoxGeometry(1.7, 0.36, 0.05), woodM, 0, 0.8, -0.24, g).rotation.x = -0.12;
    [-0.75, 0.75].forEach((s) => { A(new THREE.BoxGeometry(0.06, 0.48, 0.5), iron, s, 0.24, 0, g); A(new THREE.BoxGeometry(0.06, 0.06, 0.5), iron, s, 0.62, 0, g); });
    const side = Math.abs(Math.sin(ry)) > 0.5;
    bbox(x, z, side ? 0.35 : 0.9, side ? 0.9 : 0.35);
    return g;
  }
  function lamp(x, z, lit = true) {
    const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    A(new THREE.CylinderGeometry(0.04, 0.06, 3.1, 8), iron, 0, 1.55, 0, g);
    A(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 8), iron, 0, 3.1, 0, g);
    A(new THREE.SphereGeometry(0.15, 12, 8), lampBulb, 0, 3.28, 0, g);
    A(new THREE.ConeGeometry(0.24, 0.2, 8), iron, 0, 3.54, 0, g);
    glowList.push({ x, y: 3.28, z, c: "#ffc98a", s: 1.5 });
    circ(x, z, 0.12);
  }
  pathA.forEach((p, i) => { if (i % 6 === 3 && p.z < 28) lamp(p.x - 1.9, p.z); });
  [[-8.5, 14.8], [9, 9.9], [-6, -5], [11, -17]].forEach(([x, z]) => lamp(x, z));

  // photo frames
  const frameObjs = [];
  function makeFrame(f, parentGroup, x, y, z, ry, local) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; (parentGroup || root).add(g);
    const H = 1.3, W = 0.95;
    const body = new THREE.Group(); g.add(body);
    A(new THREE.BoxGeometry(W + 0.2, H + 0.2, 0.07), darkWood, 0, 0, 0, body);
    A(new THREE.BoxGeometry(W + 0.08, H + 0.08, 0.075), std({ color: 0xf3ead8, roughness: 0.9 }), 0, 0, 0.002, body);
    const tex = loader.load(f.image, (t) => {
      const asp = t.image.width / t.image.height, w = Math.min(1.9, Math.max(0.7, H * asp));
      body.scale.x = w / W;
    });
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const ph = A(new THREE.PlaneGeometry(W, H), std({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.28, roughness: 0.6 }), 0, 0, 0.042, body);
    ph.userData.nc = true;
    // picture light
    A(new THREE.BoxGeometry(0.5, 0.04, 0.1), iron, 0, H / 2 + 0.2, 0.12, body);
    A(new THREE.BoxGeometry(0.4, 0.015, 0.05), lampBulb, 0, H / 2 + 0.185, 0.13, body);
    g.updateMatrixWorld(true);
    return g;
  }
  function post(x, z) { A(new THREE.CylinderGeometry(0.06, 0.07, 1.7, 8), darkWood, x, 0.85, z); circ(x, z, 0.35); }

  /* ---------- gallery pavilion ---------- */
  const gal = new THREE.Group(); root.add(gal);
  { const gx = -14, gz = 12;
    A(new THREE.BoxGeometry(6.2, 0.2, 5.8), woodM, gx, 0.1, gz, gal);
    A(new THREE.BoxGeometry(0.25, 3, 5.8), woodM, -17, 1.6, gz, gal);
    A(new THREE.BoxGeometry(6.2, 3, 0.25), woodM, gx, 1.6, 9.2, gal);
    A(new THREE.BoxGeometry(6.2, 3, 0.25), woodM, gx, 1.6, 14.8, gal);
    const roof = A(new THREE.BoxGeometry(7.4, 0.25, 7), std({ color: 0x7a4a45, roughness: 0.8 }), gx - 0.2, 3.25, gz, gal); roof.rotation.z = 0.05;
    A(new THREE.BoxGeometry(6, 0.05, 5.4), std({ color: 0xfff0d6, emissive: 0xffc98a, emissiveIntensity: 0.6 }), gx, 3.1, gz, gal);
    bbox(-17, gz, 0.15, 2.95); bbox(gx, 9.2, 3.1, 0.15); bbox(gx, 14.8, 3.1, 0.15);
    [-16.3, -13.8, -11.3].forEach((x) => { fairy.push({ x, y: 3, z: 9.4, c: "#ffe2b0", s: 0.2 }, { x, y: 3, z: 14.6, c: "#ffd0dc", s: 0.2 }); });
    strand(V(-11, 3.1, 9.4), V(-11, 3.1, 14.6), 14, 0.3, fairy);
    if (Q.lights) { const l = new THREE.PointLight(0xffc98a, 14, 10, 1.6); l.position.set(-14, 2.6, 12); root.add(l); }
  }

  /* ---------- gazebo ---------- */
  const GZ = { x: 11, z: -5 };
  { const g = new THREE.Group(); g.position.set(GZ.x, 0, GZ.z); root.add(g);
    A(new THREE.CylinderGeometry(3.5, 3.7, 0.25, 8), woodM, 0, 0.125, 0, g).rotation.y = Math.PI / 8;
    A(new THREE.CylinderGeometry(3.3, 3.3, 0.04, 8), std({ color: 0xe9d3b8, roughness: 0.8 }), 0, 0.27, 0, g).rotation.y = Math.PI / 8;
    const white = std({ color: 0xf6efe6, roughness: 0.55 });
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * 6.283, x = Math.cos(a) * 3.1, z = Math.sin(a) * 3.1;
      A(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 10), white, x, 1.85, z, g); circ(GZ.x + x, GZ.z + z, 0.22);
      const b = A(new THREE.TorusGeometry(0.08, 0.03, 6, 12), white, x, 3.4, z, g);
      fairy.push({ x: GZ.x + x, y: 3.35, z: GZ.z + z, c: "#ffd0dc", s: 0.22 });
    }
    A(new THREE.TorusGeometry(3.15, 0.09, 8, 8), white, 0, 3.45, 0, g).rotation.set(Math.PI / 2, 0, Math.PI / 8);
    const roof = A(new THREE.ConeGeometry(4.3, 2.1, 8), std({ color: 0xe8b8bd, roughness: 0.7 }), 0, 4.5, 0, g); roof.rotation.y = Math.PI / 8;
    A(new THREE.SphereGeometry(0.16, 10, 8), std({ color: 0xf2d27a, metalness: 0.6, roughness: 0.3 }), 0, 5.65, 0, g);
    // lantern + small table
    A(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 16), white, -0.2, 0.75, 1.6, g); A(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), white, -0.2, 0.5, 1.6, g);
    A(new THREE.SphereGeometry(0.1, 10, 8), lampBulb, -0.2, 0.86, 1.6, g); circ(GZ.x - 0.2, GZ.z + 1.6, 0.4);
    glowList.push({ x: GZ.x - 0.2, y: 0.9, z: GZ.z + 1.6, c: "#ffc98a", s: 1.0 });
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 6.283, a2 = ((i + 1.5) / 8) * 6.283; strand(V(GZ.x + Math.cos(a) * 3.1, 3.3, GZ.z + Math.sin(a) * 3.1), V(GZ.x + Math.cos(a2) * 3.1, 3.3, GZ.z + Math.sin(a2) * 3.1), 10, 0.35, fairy); }
    strand(V(GZ.x - 3.1, 3.3, GZ.z), V(GZ.x + 3.1, 3.3, GZ.z), 18, 0.9, fairy);
    if (Q.lights) { const l = new THREE.PointLight(0xffc98a, 18, 12, 1.6); l.position.set(GZ.x, 2.6, GZ.z); root.add(l); }
  }

  /* ---------- memory wall ---------- */
  { const x = 17, z = 12;
    A(new THREE.BoxGeometry(0.4, 2.4, 10), std({ map: T.stone, roughness: 0.95 }), x, 1.2, z);
    A(new THREE.BoxGeometry(0.6, 0.15, 10.2), std({ map: T.stone, color: 0xd9d0c4, roughness: 0.9 }), x, 2.45, z);
    bbox(x, z, 0.35, 5.1);
    const ivy = []; for (let i = 0; i < 26; i++) ivy.push({ x: x + R(-0.1, 0.4), y: R(0.3, 2.6), z: z + R(-5, 5), s: R(0.2, 0.45), c: pick(["#3f6b34", "#4d7c3a", "#35603a"]) });
    inst(canopyGeo, std({ roughness: 1 }), ivy, true);
    const imgs = cfg.frames.map((f) => f.image), tiles = Math.max(6, Math.min(12, imgs.length * 2));
    for (let i = 0; i < tiles; i++) {
      const col = i % 4, row = Math.floor(i / 4), tz = z + 2.8 - col * 1.9 + R(-0.12, 0.12), ty = 1.95 - row * 0.85 + R(-0.05, 0.05);
      const g = new THREE.Group(); g.position.set(x - 0.22, ty, tz); g.rotation.y = -Math.PI / 2; g.rotation.z = R(-0.07, 0.07); root.add(g);
      A(new THREE.BoxGeometry(0.58, 0.72, 0.03), std({ color: 0xfaf3e6, roughness: 0.9 }), 0, 0, 0, g);
      const t = loader.load(imgs[i % imgs.length]); t.colorSpace = THREE.SRGBColorSpace;
      A(new THREE.PlaneGeometry(0.48, 0.58), std({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.2 }), 0, 0.03, 0.018, g);
    }
    strand(V(x - 0.4, 2.55, z - 5), V(x - 0.4, 2.55, z + 5), 30, 0.5, fairy);
    interactables.push({ id: "wall", x: x - 0.2, z, r: 3.8, label: "Look at the memory wall", face: true, y: 1.5 });
  }

  /* ---------- sign, benches, secret spots ---------- */
  { const s = A(new THREE.PlaneGeometry(1.8, 0.9), std({ map: T.sign, roughness: 0.8 }), 2.6, 1.5, 25.5); s.rotation.y = -0.35;
    A(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), darkWood, 2.2, 0.8, 25.4); A(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), darkWood, 3.0, 0.8, 25.6); }
  bench(-2.8, 21, Math.PI / 2);
  bench(-1.6, 9.2, Math.PI / 2);
  bench(-25.5, 25, Math.PI / 2);
  bench(8, -20, Math.PI);
  bench(-7.5, -2, -Math.PI / 2);

  // envelope on bench
  function envelope(x, y, z, parent, seal = true) {
    const g = new THREE.Group(); g.position.set(x, y, z); (parent || root).add(g);
    A(new THREE.BoxGeometry(0.34, 0.01, 0.22), std({ color: 0xfff3e2, emissive: 0xffd8b0, emissiveIntensity: 0.5, roughness: 0.8 }), 0, 0, 0, g);
    const f = A(new THREE.ConeGeometry(0.17, 0.11, 3), std({ color: 0xf7e2cc, emissive: 0xffd8b0, emissiveIntensity: 0.3 }), 0, 0.01, -0.055, g); f.rotation.set(Math.PI / 2, 0, Math.PI); f.scale.set(1, 1, 0.1);
    if (seal) A(new THREE.CylinderGeometry(0.03, 0.03, 0.015, 12), std({ color: 0xc4455f, roughness: 0.4 }), 0, 0.012, -0.02, g);
    return g;
  }
  const env1 = envelope(-2.8, 0.58, 21); anims.push((t) => { env1.position.y = 0.6 + Math.sin(t * 2) * 0.02; env1.rotation.y = Math.sin(t * 0.7) * 0.2; });
  glowList.push({ x: -2.8, y: 0.8, z: 21, c: "#ffd2a0", s: 1.4 });
  interactables.push({ id: "envelope", x: -2.8, z: 21, r: 2.8, label: "Open the envelope", face: true, y: 0.6 });

  // secret bench
  glowList.push({ x: -24, y: 0.3, z: 26.2, c: "#ffd8b0", s: 0.7 });
  interactables.push({ id: "bench", x: -25.5, z: 25, r: 2.4, label: "Sit on the quiet bench", face: false, y: 0.6 });

  // heart tree
  interactables.push({ id: "heart", x: 4, z: -16, r: 4.4, label: "Touch the heart tree", face: false, y: 3 });

  // letter table
  { const g = new THREE.Group(); g.position.set(-15, 0, -22); root.add(g);
    A(new THREE.CylinderGeometry(0.1, 0.16, 0.8, 10), std({ map: T.stone, roughness: 0.9 }), 0, 0.4, 0, g);
    A(new THREE.CylinderGeometry(0.7, 0.7, 0.07, 20), std({ map: T.stone, color: 0xd8cfc4, roughness: 0.9 }), 0, 0.84, 0, g);
    circ(-15, -22, 0.75);
    const e = envelope(0, 0.9, 0.05, g); anims.push((t) => { e.position.y = 0.92 + Math.sin(t * 1.7 + 1) * 0.02; });
    A(new THREE.SphereGeometry(0.07, 10, 8), lampBulb, 0.4, 0.92, -0.3, g);
    glowList.push({ x: -15, y: 1.1, z: -22, c: "#ffd2a0", s: 1.5 });
    interactables.push({ id: "letter", x: -15, z: -22, r: 2.6, label: "Open the secret letter", face: true, y: 0.9 });
  }

  // gift box
  const gift = new THREE.Group(); gift.position.set(26, 0, 22); root.add(gift);
  { const boxM = std({ color: 0xd7849d, roughness: 0.5 }), rib = std({ color: 0xf6e3a8, roughness: 0.35, metalness: 0.3 });
    A(new THREE.BoxGeometry(0.8, 0.55, 0.8), boxM, 0, 0.28, 0, gift);
    A(new THREE.BoxGeometry(0.82, 0.56, 0.12), rib, 0, 0.28, 0, gift); A(new THREE.BoxGeometry(0.12, 0.56, 0.82), rib, 0, 0.28, 0, gift);
    const lid = new THREE.Group(); lid.position.set(0, 0.58, 0); gift.add(lid); gift.userData.lid = lid;
    A(new THREE.BoxGeometry(0.88, 0.14, 0.88), boxM, 0, 0.05, 0, lid);
    A(new THREE.BoxGeometry(0.9, 0.15, 0.12), rib, 0, 0.05, 0, lid); A(new THREE.BoxGeometry(0.12, 0.15, 0.9), rib, 0, 0.05, 0, lid);
    [-1, 1].forEach((s) => { const b = A(new THREE.TorusGeometry(0.14, 0.04, 8, 14), rib, s * 0.15, 0.2, 0, lid); b.rotation.y = s * 0.5; });
    circ(26, 22, 0.6);
    glowList.push({ x: 26, y: 0.9, z: 22, c: "#ffc0d8", s: 2.2 });
    interactables.push({ id: "gift", x: 26, z: 22, r: 2.8, label: "Open the secret box", face: true, y: 0.5 });
  }

  /* ---------- memory stars ---------- */
  const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.1 : 0.24, a = (i / 10) * 6.283 + Math.PI / 2; (i ? starShape.lineTo : starShape.moveTo).call(starShape, Math.cos(a) * r, Math.sin(a) * r); }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }); starGeo.translate(0, 0, -0.03);
  const starMat = std({ color: 0xffe08a, emissive: 0xffc24d, emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.4 });
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd78a, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const stars = [[-10, 1], [24, 4], [3, -27]].map(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, 1.35, z); root.add(g);
    A(starGeo, starMat, 0, 0, 0, g).scale.setScalar(1.6);
    const beam = A(new THREE.CylinderGeometry(0.1, 0.35, 14, 12, 1, true), beamMat, 0, 6, 0, g); beam.userData.ns = true;
    glowList.push({ x, y: 1.35, z, c: "#ffd27a", s: 1.8 });
    return { x, z, g, got: false, i };
  });
  anims.push((t) => stars.forEach((s) => { if (!s.got) { s.g.rotation.y = t * 1.2; s.g.position.y = 1.35 + Math.sin(t * 1.6 + s.i) * 0.12; } }));

  /* ---------- frames layout ---------- */
  const SLOTS = {
    garden: [{ x: 3.3, z: 12, ry: -Math.PI / 2, post: 1 }],
    memory: [{ x: 16.75, z: 8.2, ry: -Math.PI / 2 }],
    gallery: [[10.4, 12, 13.6].map((z) => ({ x: -16.84, z, ry: Math.PI / 2 })), [-14.8, -12.4].map((x) => ({ x, z: 9.32, ry: 0 })), [-14.8, -12.4].map((x) => ({ x, z: 14.68, ry: Math.PI }))].flat(),
    gazebo: [{ x: GZ.x + 1.4, z: GZ.z - 0.6, ry: -Math.PI / 2, post: 1 }],
    final: [{ local: true }],
  };
  const frames = [];
  let overflow = 0;
  const finalGroup = new THREE.Group(); finalGroup.position.set(20, 0, -24); finalGroup.visible = false; root.add(finalGroup);
  cfg.frames.forEach((f, index) => {
    let spot = f.spot || "gallery", slot = SLOTS[spot] && SLOTS[spot].shift();
    if (!slot) { spot = "gallery"; slot = SLOTS.gallery.shift(); }
    let fx, fz, ry, parent = null, y = 1.55;
    if (slot) {
      if (slot.local) { parent = finalGroup; fx = -4.2; fz = -2.2; ry = Math.atan2(4.2, 2.2); spot = "final"; }
      else { fx = slot.x; fz = slot.z; ry = slot.ry; if (slot.post) post(fx - Math.sin(ry) * 0.1, fz - Math.cos(ry) * 0.1); }
    } else {          // unlimited overflow: freestanding frames along the main path
      const k = overflow++, p = pathA[Math.min(pathA.length - 2, 3 + k * 4)], s = k % 2 ? 1 : -1;
      fx = p.x + s * 2.6; fz = p.z; ry = s > 0 ? -Math.PI / 2 : Math.PI / 2; post(fx, fz); spot = "path";
    }
    const g = makeFrame(f, parent, fx, y, fz, ry);
    const wx = parent ? 20 + fx : fx, wz = parent ? -24 + fz : fz;
    if (parent) { A(new THREE.CylinderGeometry(0.06, 0.07, 1.7, 8), darkWood, fx, 0.85, fz, parent); }
    frames.push({ index, cfg: f, spot, x: wx, z: wz, nx: Math.sin(parent ? ry : ry), nz: Math.cos(ry), group: g });
  });

  /* ---------- FINAL GARDEN (hidden until unlocked) ---------- */
  const fin = { cake: V(20, 0, -24) }; let finalT = -1; const flames = [];
  { const g = finalGroup;
    const lt = T.grass.clone(); lt.repeat.set(3.6, 3.6); lt.needsUpdate = true;
    const lawn = A(new THREE.CircleGeometry(8, 48), std({ map: lt, color: 0xe6f2c8, roughness: 1 }), 0, 0.02, 0, g); lawn.rotation.x = -Math.PI / 2; lawn.userData.nc = true;
    const ring = A(new THREE.TorusGeometry(8, 0.09, 6, 64), std({ color: 0xf3e6d6, roughness: 0.6 }), 0, 0.06, 0, g); ring.rotation.x = Math.PI / 2;
    // table + cloth
    A(new THREE.CylinderGeometry(1.15, 1.15, 0.06, 28), std({ color: 0xf8efe4, roughness: 0.7 }), 0, 0.86, 0, g);
    A(new THREE.CylinderGeometry(1.2, 1.5, 0.9, 28, 1, true), std({ color: 0xfdf6ee, roughness: 0.9, side: THREE.DoubleSide }), 0, 0.42, 0, g);
    // cake
    const ccol = cfg.cake.tierColors; const tiers = [[0.62, 0.26], [0.46, 0.24], [0.32, 0.22]]; let y = 0.89;
    tiers.forEach(([r, h], i) => {
      A(new THREE.CylinderGeometry(r, r, h, 32), std({ color: ccol[i % ccol.length], roughness: 0.55 }), 0, y + h / 2, 0, g);
      const t = A(new THREE.TorusGeometry(r, 0.035, 8, 40), std({ color: 0xffffff, roughness: 0.4 }), 0, y + h, 0, g); t.rotation.x = Math.PI / 2;
      for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283; A(new THREE.SphereGeometry(0.04, 8, 6), std({ color: 0xc8344f, roughness: 0.3 }), Math.cos(a) * r * 0.96, y + h * 0.15, Math.sin(a) * r * 0.96, g); }
      y += h;
    });
    const topY = y;
    for (let i = 0; i < cfg.cake.candles; i++) {
      const a = (i / cfg.cake.candles) * 6.283, x = Math.cos(a) * 0.2, z = Math.sin(a) * 0.2;
      A(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8), std({ color: i % 2 ? 0xf7c6d6 : 0xfff3e0 }), x, topY + 0.1, z, g);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffcf7a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
      s.position.set(x, topY + 0.24, z); s.scale.set(0.2, 0.28, 1); g.add(s); flames.push(s);
    }
    // arch at entrance
    const archM = std({ color: 0xf6efe6, roughness: 0.6 });
    [-1.5, 1.5].forEach((s) => A(new THREE.CylinderGeometry(0.07, 0.08, 2.6, 8), archM, -7.4, 1.3, s, g));
    const arch = A(new THREE.TorusGeometry(1.5, 0.07, 8, 30, Math.PI), archM, -7.4, 2.6, 0, g); arch.rotation.y = Math.PI / 2;
    const bl = []; for (let i = 0; i < 30; i++) { const a = (i / 29) * Math.PI; bl.push({ x: -7.4 + R(-0.1, 0.1), y: 2.6 + Math.sin(a) * 1.5, z: Math.cos(a) * 1.5, s: R(0.8, 1.4), c: pick(cfg.cake.flowerColors), ry: rng() * 6 }); }
    const archFlowers = new THREE.Group(); archFlowers.position.set(0, 0, 0); g.add(archFlowers);
    bl.forEach((f) => { const m = A(petalGeo, std({ color: f.c, roughness: 0.7, side: THREE.DoubleSide }), f.x, f.y, f.z, archFlowers); m.scale.setScalar(f.s * 1.4); m.rotation.set(R(0, 3), 0, R(0, 3)); });
    // flower ring
    const rf = []; for (let i = 0; i < 70; i++) { const a = rng() * 6.283, d = R(4.2, 6.2); rf.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, h: R(0.3, 0.7), s: R(1, 1.7), c: pick(cfg.cake.flowerColors), ry: rng() * 6 }); }
    const sg = new THREE.InstancedMesh(stemGeo, std({ color: 0x4d7a3a }), rf.length), pg = new THREE.InstancedMesh(petalGeo, std({ roughness: 0.7, side: THREE.DoubleSide }), rf.length), o = new THREE.Object3D(), cc = new THREE.Color();
    rf.forEach((f, i) => { o.position.set(f.x, 0, f.z); o.rotation.set(0, 0, 0); o.scale.set(1, f.h, 1); o.updateMatrix(); sg.setMatrixAt(i, o.matrix);
      o.position.set(f.x, f.h, f.z); o.rotation.set(R(-0.3, 0.3), f.ry, 0); o.scale.setScalar(f.s); o.updateMatrix(); pg.setMatrixAt(i, o.matrix); pg.setColorAt(i, cc.set(f.c)); });
    g.add(sg, pg);
    // balloons
    const balloons = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283 + R(-0.1, 0.1), d = R(5.4, 6.6), c = new THREE.Group(); c.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
      const col = cfg.cake.balloonColors[i % cfg.cake.balloonColors.length], h = R(2.6, 3.8);
      const b = A(new THREE.SphereGeometry(0.34, 16, 12), std({ color: col, roughness: 0.2, metalness: 0.05 }), 0, h, 0, c); b.scale.set(1, 1.18, 1);
      A(new THREE.ConeGeometry(0.05, 0.1, 6), std({ color: col }), 0, h - 0.42, 0, c).rotation.x = Math.PI;
      A(new THREE.CylinderGeometry(0.004, 0.004, h - 0.45, 3), std({ color: 0xffffff }), 0, (h - 0.45) / 2, 0, c);
      g.add(c); balloons.push({ c, ph: rng() * 6 });
    }
    anims.push((t) => balloons.forEach((b) => { b.c.rotation.z = Math.sin(t * 0.8 + b.ph) * 0.04; b.c.rotation.x = Math.cos(t * 0.7 + b.ph) * 0.04; }));
    // posts with fairy strands (world coords for glow)
    const poles = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.5, x = Math.cos(a) * 7.2, z = Math.sin(a) * 7.2; A(new THREE.CylinderGeometry(0.05, 0.06, 3.2, 8), iron, x, 1.6, z, g); poles.push(V(20 + x, 3.1, -24 + z)); }
    poles.forEach((p, i) => strand(p, poles[(i + 1) % 6], 16, 0.8, finalFairy, 0.24));
    shell(20, 1.4, -24, 0.7, 30, finalFairy, ["#ffe2b0", "#ffd0dc"], 0.2);
    // cake table + frame post collision is added at unlock
    if (Q.lights) { const l = new THREE.PointLight(0xffc48f, 0, 14, 1.5); l.position.set(0, 2.4, 0); g.add(l); fin.light = l; }
  }
  fin.y = 1.2; interactables.push({ id: "cake", x: 20, z: -24, r: 3.4, label: "Make a wish at the cake", face: true, y: 1.1, enabled: () => finalT >= 1.5 });
  const beam = A(new THREE.CylinderGeometry(0.4, 1.4, 90, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 20, 45, -24); beam.visible = false; beam.userData.ns = true;

  /* ---------- balloons at gazebo + extra life ---------- */
  const gb = [];
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * 6.283, c = new THREE.Group(); c.position.set(GZ.x + Math.cos(a) * 3.25, 0.3, GZ.z + Math.sin(a) * 3.25); root.add(c);
    const col = cfg.cake.balloonColors[i % cfg.cake.balloonColors.length], h = R(3.6, 4.4);
    const b = A(new THREE.SphereGeometry(0.32, 16, 12), std({ color: col, roughness: 0.2 }), 0, h, 0, c); b.scale.set(1, 1.18, 1);
    A(new THREE.CylinderGeometry(0.004, 0.004, h - 0.4, 3), std({ color: 0xffffff }), 0, (h - 0.4) / 2, 0, c); gb.push({ c, ph: rng() * 6, h });
  }
  anims.push((t) => gb.forEach((b) => { b.c.position.y = 0.3 + Math.sin(t * 0.9 + b.ph) * 0.1; b.c.rotation.z = Math.sin(t * 0.7 + b.ph) * 0.05; }));

  // cottages (backdrop)
  [[-38, -22, 0.6], [36, 8, -0.9], [-34, 36, 2.2]].forEach(([x, z, ry]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g);
    A(new THREE.BoxGeometry(6, 3.2, 4.4), std({ color: 0xe9d6c0, roughness: 0.9 }), 0, 1.6, 0, g);
    const r = A(new THREE.CylinderGeometry(0, 3.9, 2.2, 4), std({ color: 0x8a4a46, roughness: 0.8 }), 0, 4.3, 0, g); r.rotation.y = Math.PI / 4; r.scale.set(1.1, 1, 0.78);
    [-1.8, 1.8].forEach((wx) => A(new THREE.PlaneGeometry(0.9, 1.1), std({ color: 0xffe0a0, emissive: 0xffbb66, emissiveIntensity: 1.6 }), wx, 1.8, 2.21, g));
    circ(x, z, 3.6);
  });

  /* ---------- butterflies ---------- */
  const bfs = [], wingGeo = new THREE.PlaneGeometry(0.16, 0.12); wingGeo.translate(0.08, 0, 0);
  for (let i = 0; i < Q.bf; i++) {
    const g = new THREE.Group(), col = pick(["#ffd0e6", "#d9c4ff", "#fff0b0", "#ffc9a8", "#bfe8ff"]), m = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
    const l = A(wingGeo, m, 0, 0, 0, g), r = A(wingGeo, m, 0, 0, 0, g); r.scale.x = -1; l.userData.ns = r.userData.ns = true;
    root.add(g); const b = pick(beds); bfs.push({ g, l, r, cx: b[0], cz: b[1], a: R(1, 3), b: R(1, 3), p: rng() * 6, sp: R(0.25, 0.5) });
  }
  anims.push((t, dt) => bfs.forEach((f) => {
    const tt = t * f.sp + f.p, x = f.cx + Math.sin(tt * f.a) * 3.5, z = f.cz + Math.cos(tt * f.b) * 3.2, y = 1 + Math.sin(tt * 2.3) * 0.35;
    f.g.rotation.y = Math.atan2(x - f.g.position.x, z - f.g.position.z); f.g.position.set(x, y, z);
    const w = Math.sin(t * 16 + f.p) * 0.9; f.l.rotation.z = w; f.r.rotation.z = -w;
  }));

  /* ---------- floating hearts (subtle) ---------- */
  const hearts = [];
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.heart, transparent: true, opacity: 0.0, depthWrite: false, fog: true }));
    const around = i < 6 ? [4, -16] : [GZ.x, GZ.z];
    s.userData.base = V(around[0] + R(-2.5, 2.5), 0, around[1] + R(-2.5, 2.5)); s.userData.off = rng() * 14; s.scale.setScalar(R(0.22, 0.34)); s.userData.ns = true;
    root.add(s); hearts.push(s);
  }
  anims.push((t) => hearts.forEach((h) => {
    const k = ((t + h.userData.off) % 14) / 14;
    h.position.set(h.userData.base.x + Math.sin(k * 9 + h.userData.off) * 0.5, 1.3 + k * 5, h.userData.base.z);
    h.material.opacity = Math.sin(k * Math.PI) * 0.5;
  }));

  /* ---------- glow layers ---------- */
  root.add(glowPoints(fairy.concat(glowList), 0.05));
  root.add(glowPoints(glowPts, 0.02));
  const flies = []; for (let i = 0; i < Q.fire; i++) flies.push({ x: R(-38, 38), y: R(0.4, 3.2), z: R(-38, 38), c: pick(["#fff3b0", "#ffd9b8", "#ffe9a0"]), s: R(0.1, 0.2) });
  root.add(glowPoints(flies, 1.1));
  const finalGlow = glowPoints(finalFairy, 0.05); finalGlow.visible = false; root.add(finalGlow);

  /* ---------- confetti ---------- */
  const NC = 420, cPos = new Float32Array(NC * 3), cCol = new Float32Array(NC * 3), cVel = new Float32Array(NC * 3), cLife = new Float32Array(NC);
  const cGeo = new THREE.BufferGeometry(); cGeo.setAttribute("position", new THREE.BufferAttribute(cPos, 3)); cGeo.setAttribute("color", new THREE.BufferAttribute(cCol, 3));
  const confetti = new THREE.Points(cGeo, new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false })); confetti.frustumCulled = false; confetti.userData.ns = true; root.add(confetti);
  const cc = new THREE.Color(); let cIdx = 0, emitT = 0, emitOrigin = V(0, 0, 0);
  const spawn = (o, n, spread = 1) => {
    for (let k = 0; k < n; k++) {
      const i = cIdx++ % NC; cPos.set([o.x + R(-1.2, 1.2) * spread, o.y + R(0, 1), o.z + R(-1.2, 1.2) * spread], i * 3);
      cVel.set([R(-1.2, 1.2), R(0.5, 3.2), R(-1.2, 1.2)], i * 3); cLife[i] = R(3, 6);
      cc.set(pick(["#f6a8c0", "#f8d0b0", "#d8c0f4", "#fff2c2", "#ffffff", "#f2d27a"])); cCol.set([cc.r, cc.g, cc.b], i * 3);
    }
  };
  anims.push((t, dt) => {
    if (emitT > 0) { emitT -= dt; spawn(emitOrigin, Math.ceil(70 * dt)); }
    for (let i = 0; i < NC; i++) {
      if (cLife[i] <= 0) { cPos[i * 3 + 1] = -50; continue; }
      cLife[i] -= dt; cVel[i * 3 + 1] -= 3.2 * dt; cVel[i * 3] += Math.sin(t * 3 + i) * 0.4 * dt;
      cVel[i * 3 + 1] = Math.max(cVel[i * 3 + 1], -1.2);
      cPos[i * 3] += cVel[i * 3] * dt; cPos[i * 3 + 1] += cVel[i * 3 + 1] * dt; cPos[i * 3 + 2] += cVel[i * 3 + 2] * dt;
      if (cPos[i * 3 + 1] < 0.02) cLife[i] = 0;
    }
    cGeo.attributes.position.needsUpdate = true;
  });
  cLife.fill(0);

  /* ---------- shadows flags ---------- */
  root.traverse((o) => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    if (o.userData.ns || o.material?.isShaderMaterial || o.material?.transparent && o.material?.blending === THREE.AdditiveBlending) { o.castShadow = o.receiveShadow = false; return; }
    o.castShadow = !o.userData.nc && !!Q.shadows; o.receiveShadow = !!Q.shadows;
  });
  frames.forEach((f) => f.group.traverse((o) => { if (o.isMesh) o.castShadow = false; }));

  /* ---------- public API ---------- */
  let unlockAnim = 0;
  const world = {
    colliders, interactables, frames, stars, gift, finalGroup,
    groundAt(x, z) { if (Math.hypot(x - GZ.x, z - GZ.z) < 3.5) return 0.27; if (x > -17.1 && x < -10.9 && z > 9.1 && z < 14.9) return 0.2; return 0; },
    setViewHeight(px) { U.scale.value = px / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))); },
    update(dt, t, p) {
      U.time.value = t;
      sky.position.copy(camera.position);
      if (Q.shadows) { sun.position.set(Math.round(p.x / 2) * 2, 0, Math.round(p.z / 2) * 2).addScaledVector(sunDir, 90); sun.target.position.set(Math.round(p.x / 2) * 2, 0, Math.round(p.z / 2) * 2); sun.target.updateMatrixWorld(); }
      else { sun.position.copy(sunDir).multiplyScalar(90); }
      anims.forEach((f) => f(t, dt));
      flames.forEach((f, i) => { f.scale.set(0.18 + Math.sin(t * 9 + i) * 0.02, 0.26 + Math.sin(t * 11 + i * 2) * 0.04, 1); });
      if (finalT >= 0) {
        finalT += dt; const k = Math.min(1, finalT / 3), e = 1 - Math.pow(1 - k, 3);
        finalGroup.scale.setScalar(Math.max(0.001, e)); beam.material.opacity = 0.2 * Math.min(1, finalT / 4); if (fin.light) fin.light.intensity = 16 * e;
      }
    },
    unlockFinal() {
      finalT = 0; finalGroup.visible = true; finalGroup.scale.setScalar(0.001); finalGlow.visible = true; beam.visible = true;
      circ(20, -24, 1.4); frames.filter((f) => f.spot === "final").forEach((f) => circ(f.x, f.z, 0.3));
      spawn(V(20, 1, -24), 120, 3);
    },
    openGift() { const lid = gift.userData.lid; const s = performance.now(); const f = () => { const k = Math.min(1, (performance.now() - s) / 700); lid.position.y = 0.58 + k * 0.5; lid.rotation.z = k * 0.9; lid.rotation.x = k * 0.3; if (k < 1) requestAnimationFrame(f); }; f(); emitOrigin = V(26, 0.8, 22); spawn(emitOrigin, 90, 0.3); },
    collectStar(s) { s.got = true; s.g.visible = false; },
    confetti(secs) { emitOrigin = V(20, 2.5, -24); emitT = secs; },
    cakePos: V(20, 0, -24),
    get finalReady() { return finalT >= 1.5; },
    hideEnvelope(id) { /* envelopes stay (readable again) */ },
  };
  return world;
}
