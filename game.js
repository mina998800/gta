import * as THREE from './lib/three.module.min.js';
import { NAMES, INTRO, STORY } from './story.js';
const Q = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);
window.addEventListener('error', e => { const d = $('err'); d.style.display = 'block'; d.textContent += e.message + ' @' + e.lineno + '\n'; });
const PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function angDiff(a, b) { let d = b - a; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return d; }

// ---------------- language ----------------
let lang = Q.get('lang') || localStorage.getItem('yc_lang') || 'ar';
const UI = {
  tagline: ['مغامرة كيرو وجعران جده في شوارع القاهرة', "Kero's adventure: find grandpa's golden scarab across Cairo"],
  start: ['ابدأ القصة', 'Start the story'],
  credit: ['تم عمل الموقع بواسطة مينا عادل', 'Site made by Mina Adel'],
  money: ['جنيه', 'EGP'], next: ['كمّل', 'Next'],
  enter: ['ركوب', 'Enter'], exit: ['نزول', 'Exit'], brake: ['فرامل', 'Brake'],
  nocar: ['مفيش عربية قريبة', 'No car nearby'], notyours: ['العربية دي بتاعة حد تاني', "That's someone else's car"],
  time: ['الوقت', 'Time'], fail: ['الوقت خلص! ابدأ تاني', 'Time is up! Try again'],
  km: ['كم/س', 'km/h'], hintFoot: ['اركب عربية الأول', 'Get in a car first'],
  hand: ['فرامل يد', 'Handbrake'], careful: ['خد بالك! كدة هتواجع حد', 'Careful! Watch the people!'],
  busted: ['الشرطة مسكتك! اتخصمت منك غرامة 🚨', 'The police caught you! You paid a fine 🚨'],
  done: ['خلصت القصة! مدن تانية قريب', 'Story complete! More cities soon'],
  caught: ['اتمسك! الشرطة خدته', 'Caught! The police took him'],
  ko: ['نايم! هيصحى بعد شوية 😴', 'Knocked out! Will get up soon 😴'],
  chapter: ['الفصل', 'Chapter'], sit: ['اقعد', 'Sit'], stand: ['قوم', 'Stand'], skip: ['تخطي', 'Skip'], cafe: ['قاعد في القهوة الشعبي... موسيقى', 'Sitting at the cafe... music on']
};
const t = k => UI[k][lang === 'ar' ? 0 : 1];
const L = o => lang === 'ar' ? o[0] : o[1];

// ---------------- world data ----------------
const XE = [], XW = [], ZR = [];
for (let i = 0; i <= 11; i++) XE.push(100 + 80 * i);
for (let i = 0; i <= 7; i++) XW.push(-100 - 80 * i);
const XR = XE.concat(XW);
for (let j = -10; j <= 10; j++) ZR.push(80 * j);
const BR = [-240, 0, 160];
function zSeg(z) { if (!ZR.includes(z)) return []; const w = z === 240 ? -940 : -700; return BR.includes(z) ? [[w, 980]] : [[w, -100], [100, 980]]; }
function inSeg(z, x) { return zSeg(z).some(s => x >= s[0] && x <= s[1]); }
function roadOK(axis, line, pos) { return axis === 'x' ? inSeg(line, pos) : (XR.includes(line) && pos >= -800 && pos <= 800); }
function blocked(x, z) {
  if (x < -1240 || x > 1060 || z < -880 || z > 880) return true;
  if (Math.abs(x) < 80) {
    if (Math.abs(x) <= 32 && z > -220 && z < 130) return false;
    for (const b of BR) if (Math.abs(z - b) <= 11) return false;
    return true;
  }
  return false;
}
const boxes = []; const grid = new Map();
const gk = (x, z) => Math.floor(x / 160) + ',' + Math.floor(z / 160);
function addBox(x, z, w, d) {
  const b = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
  boxes.push(b); const k = gk(x, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b);
}
function collide(p, r) {
  let hit = false; const cx = Math.floor(p.x / 160), cz = Math.floor(p.z / 160);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const arr = grid.get((cx + i) + ',' + (cz + j)); if (!arr) continue;
    for (const b of arr) {
      const qx = clamp(p.x, b.x0, b.x1), qz = clamp(p.z, b.z0, b.z1);
      let dx = p.x - qx, dz = p.z - qz, d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        hit = true;
        if (d2 < 1e-6) { const l = p.x - b.x0, rr = b.x1 - p.x, u = p.z - b.z0, dd = b.z1 - p.z, m = Math.min(l, rr, u, dd); if (m === l) p.x = b.x0 - r; else if (m === rr) p.x = b.x1 + r; else if (m === u) p.z = b.z0 - r; else p.z = b.z1 + r; }
        else { const d = Math.sqrt(d2); p.x = qx + dx / d * r; p.z = qz + dz / d * r; }
      }
    }
  }
  return hit;
}

// ---------------- renderer ----------------
const QUALITY = Q.get('q') || localStorage.getItem('yc_q') || 'high';
const LOW = QUALITY !== 'high';
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: !LOW });
renderer.setPixelRatio(LOW ? 1 : Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = !LOW; renderer.shadowMap.type = LOW ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
if (!LOW) renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const SKY = 0xe8d9bc;
scene.fog = new THREE.Fog(0xe0d6bc, LOW ? 190 : 165, LOW ? 1250 : 1150);
const skyM = new THREE.Mesh(new THREE.SphereGeometry(1700, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {}, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'varying vec3 vP; void main(){ vec3 d=normalize(vP); float h=clamp(d.y,0.0,1.0); vec3 hor=vec3(0.89,0.85,0.75); vec3 top=vec3(0.22,0.50,0.86); vec3 c=mix(hor,top,pow(h,0.55)); float s=max(dot(d,normalize(vec3(300.,400.,150.))),0.0); c+=vec3(1.0,0.85,0.5)*(pow(s,40.0)*0.8+pow(s,6.0)*0.25); gl_FragColor=vec4(c,1.0);}' }));
skyM.renderOrder = -1; scene.add(skyM);
const camera = new THREE.PerspectiveCamera(62, 1, 0.8, 1800);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
scene.add(new THREE.HemisphereLight(0xcfe0f5, 0xc9ac7e, 1.12));
const sun = new THREE.DirectionalLight(0xffdfa8, 1.25); sun.position.set(300, 400, 150); sun.castShadow = true; sun.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048); const sc_ = sun.shadow.camera; sc_.left = -80; sc_.right = 80; sc_.top = 80; sc_.bottom = -80; sc_.near = 50; sc_.far = 900; sun.shadow.bias = -0.0008; scene.add(sun, sun.target);

const matCache = {};
const mat = c => matCache[c] || (matCache[c] = new THREE.MeshLambertMaterial({ color: c }));
function bx(w, h, d, c, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); return m; }
function cyl(r1, r2, h, c, x = 0, y = 0, z = 0, seg = 10) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat(c)); m.position.set(x, y, z); return m; }

// ground
function noiseTex(base, dots, rep) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { g.fillStyle = dots[i % dots.length]; g.globalAlpha = 0.05 + Math.random() * 0.08; const s = 1 + Math.random() * 2.5; g.fillRect(Math.random() * 128, Math.random() * 128, s, s); } g.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t; }
function plane(w, d, c, x, y, z, tex) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), tex ? new THREE.MeshLambertMaterial({ map: tex }) : mat(c)); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; }
plane(6000, 6000, 0xe2cc98, 0, -0.1, 0, noiseTex('#e2cc98', ['#d8bd85', '#ecd9a8', '#cbb27e'], 90));
plane(960, 1800, 0xbdb39b, 580, 0, 0, noiseTex('#bdb39b', ['#aba18a', '#c8bfab', '#9d947f'], 40));       // east city
plane(620, 1800, 0xbdb39b, -390, 0, 0, noiseTex('#bdb39b', ['#aba18a', '#c8bfab', '#9d947f'], 26));      // west city
const water = plane(160, 1800, 0x3f86bd, 0, -0.35, 0);
const island = bx(64, 0.5, 350, 0x6aa04f, 0, -0.2, -45); scene.add(island);

// roads
function roadTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#3a3c42'; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 130; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)'; g.fillRect(Math.random() * 64, Math.random() * 64, 1.5, 1.5); }
  g.fillStyle = '#e8e2c8'; g.fillRect(30, 6, 4, 26); g.fillRect(2, 0, 2, 64); g.fillRect(60, 0, 2, 64);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const RT = roadTex();
function roadW(axis, line) {
  if (axis === 'x') return line === 980 ? 32 : line === 820 ? 28 : line === 100 || line === -100 ? 24 : 18;
  return Math.abs(line) === 800 ? 32 : 18;
}
function strip(axis, line, a, b) {
  const len = b - a, w = roadW(axis, line);
  const g = new THREE.PlaneGeometry(w, len); g.rotateX(-PI / 2); if (axis === 'x') g.rotateY(PI / 2);
  const tx = RT.clone(); tx.needsUpdate = true; tx.repeat.set(1, len / 16);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tx }));
  const wide = w > 20 ? 0.1 : 0;
  m.position.set(axis === 'x' ? (a + b) / 2 : line, (axis === 'x' ? 0.2 : 0.1) + wide, axis === 'x' ? line : (a + b) / 2);
  m.receiveShadow = true; scene.add(m);
}
// note: axis 'x' strips run along x at z=line ; axis 'z' strips run along z at x=line
for (const xl of XR) strip('z', xl, -800, 800);
for (const zl of ZR) for (const s of zSeg(zl)) strip('x', zl, s[0], s[1]);
// bridge rails + lions
for (const b of BR) { for (const s of [-10.5, 10.5]) scene.add(bx(160, 1, 0.8, 0xcfc6ad, 0, 0.6, b + s)); }
for (const sx of [-83, 83]) for (const sz of [-14, 14]) { const l = new THREE.Group(); l.add(bx(2.6, 1.2, 4, 0xb5a07a, 0, 0.6, 0), bx(1.6, 1.4, 1.6, 0xb5a07a, 0, 1.6, 1.4), bx(2.8, 0.6, 4.6, 0x9d8d6c, 0, 0.3, 0)); l.position.set(sx, 0, sz); scene.add(l); }

// ---------------- buildings ----------------
const PAL = {
  down: [0xe6d8b8, 0xd9c7a1, 0xc9b99a, 0xe9e1cf, 0xcfa98a, 0xb9a98e],
  shubra: [0xe0b99a, 0xd3a07e, 0xe4c7a2, 0xb98e6e, 0xe9d2b4, 0xc4a77f],
  abbasia: [0xdcc9a6, 0xc7b08a, 0xe8d9bd, 0xd0a889],
  maadi: [0xf2ead7, 0xe5d6b5, 0xf0d9b5, 0xdfe3d0],
  giza: [0xd8c39c, 0xc2a883, 0xe0cfae, 0xb59c78]
};
const AWN = [0x8b3a3a, 0x2f5d8a, 0x2e7d5b, 0xc79a2c, 0x4a4a4a, 0x7b4a8a];
const blds = []; const trees = [];
function district(cx, cz) {
  if (cx < 0) return 'giza';
  if (cz > 480 && cx < 560) return 'maadi';
  if (cz < -520 && cx < 560) return 'shubra';
  if (cz < -300 && cz > -580 && cx > 380 && cx < 700) return 'abbasia';
  if (Math.abs(cx - 260) < 260 && Math.abs(cz) < 260) return 'down';
  return 'giza';
}
function heightFor(d) { return d === 'down' ? rnd(18, 48) : d === 'shubra' ? rnd(14, 30) : d === 'abbasia' ? rnd(12, 24) : d === 'maadi' ? rnd(6, 11) : rnd(10, 24); }
function skipBlock(cx, cz) {
  if (cx === 140 && cz === -40) return 'museum';
  if (cx === 700 && cz === 200) return 'citadel';
  if (cx === 300 && cz === 40) return 'cafe';
  return null;
}
const slabs = [];
function addBlock(cx, cz) {
  slabs.push([cx, cz]);
  if (skipBlock(cx, cz)) return;
  const d = district(cx, cz);
  if (Math.random() < (d === 'maadi' ? 0.2 : 0.07)) { // park
    for (let i = 0; i < 6; i++) trees.push([cx + rnd(-20, 20), cz + rnd(-20, 20), rnd(0.8, 1.3)]);
    return;
  }
  if (d === 'maadi') {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const w = rnd(13, 18), dd = rnd(13, 18), h = heightFor(d), x = cx + sx * 11, z = cz + sz * 11;
      blds.push([x, z, w, dd, h, pick(PAL.maadi)]); addBox(x, z, w, dd);
      trees.push([x + rnd(-3, 3), z + (sz * -1) * 4, 1]);
    }
    return;
  }
  const split = d === 'down' ? 2 : 2; const s = 44 / split;
  for (let i = 0; i < split; i++) for (let j = 0; j < split; j++) {
    const x = cx - 22 + s * (i + 0.5), z = cz - 22 + s * (j + 0.5), w = s - 2.5, dd = s - 2.5, h = heightFor(d);
    blds.push([x, z, w, dd, h, pick(PAL[d])]); addBox(x, z, w + 0.6, dd + 0.6);
  }
}
for (let i = 0; i < XE.length - 1; i++) for (let j = -10; j < 10; j++) addBlock((XE[i] + XE[i + 1]) / 2, 80 * j + 40);
for (let i = 0; i < 7; i++) for (let j = -10; j < 10; j++) addBlock((XW[i] + XW[i + 1]) / 2, 80 * j + 40);
{
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const bmat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  bmat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\nvarying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*instanceMatrix*vec4(position,1.0)).xyz; vWN=normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\nvarying vec3 vWN;\nfloat h21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}').replace('#include <color_fragment>', '#include <color_fragment>\n if(abs(vWN.y)<0.5 && vWP.y>3.8){ float u=(vWP.x+vWP.z)/2.7; float v=vWP.y/3.0; vec2 id=floor(vec2(u,v)); vec2 f=fract(vec2(u,v)); float win=step(0.24,f.x)*step(f.x,0.76)*step(0.3,f.y)*step(f.y,0.8); float frame=step(0.17,f.x)*step(f.x,0.83)*step(0.22,f.y)*step(f.y,0.88); float lit=step(0.86,h21(id)); vec3 glass=mix(vec3(0.12,0.18,0.25),vec3(1.0,0.85,0.5),lit*0.85); glass*=0.75+0.45*f.y; vec3 wall=diffuseColor.rgb*(0.88+0.12*h21(id+3.)); wall*=1.0-0.25*step(f.y,0.07); wall*=0.9+0.1*h21(id+11.); diffuseColor.rgb=mix(wall,mix(wall*0.35,glass,win),frame); } else if(abs(vWN.y)<0.5){ diffuseColor.rgb*=0.8; }');
  };
  const im = new THREE.InstancedMesh(g, bmat, blds.length); im.castShadow = true; im.receiveShadow = true;
  const im2 = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), blds.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  blds.forEach((b, i) => {
    m.compose(new THREE.Vector3(b[0], 0, b[1]), new THREE.Quaternion(), new THREE.Vector3(b[2], b[4], b[3]));
    im.setMatrixAt(i, m); im.setColorAt(i, c.set(b[5]));
    m.compose(new THREE.Vector3(b[0], 0, b[1]), new THREE.Quaternion(), new THREE.Vector3(b[2] + 0.5, 3.2, b[3] + 0.5));
    im2.setMatrixAt(i, m); im2.setColorAt(i, c.set(pick(AWN)));
  });
  im.frustumCulled = false; im2.frustumCulled = false; scene.add(im, im2);
  const sl = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xcfc7b2 }), slabs.length); sl.receiveShadow = true; sl.frustumCulled = false;
  slabs.forEach((b, i) => { m.compose(new THREE.Vector3(b[0], 0, b[1]), new THREE.Quaternion(), new THREE.Vector3(62, 0.12, 62)); sl.setMatrixAt(i, m); }); scene.add(sl);
  // rooftop tanks
  const tk = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0x777777 }), blds.length);
  blds.forEach((b, i) => { m.compose(new THREE.Vector3(b[0] + rnd(-2, 2), b[4], b[1] + rnd(-2, 2)), new THREE.Quaternion(), new THREE.Vector3(2, 1.6, 2)); tk.setMatrixAt(i, m); });
  tk.frustumCulled = false; scene.add(tk);
  // balconies, AC units, rooftop dishes, shop doors
  const balA = [], acA = [], dishA = [], doorA = [];
  blds.forEach(b => {
    const bx0 = b[0], bz0 = b[1], bw = b[2], bd = b[3], bh = b[4];
    if (bh > 7 && Math.random() < 0.45) { const side = pick([-1, 1]), n = 1 + Math.floor(Math.random() * 2);
      for (let f = 0; f < n; f++) { const fl = 4.2 + f * 3.1 + rnd(-0.4, 0.4); if (fl > bh - 1.2) break; balA.push([bx0 + rnd(-bw / 4, bw / 4), fl, bz0 + side * (bd / 2 + 0.45)]); } }
    if (bh > 7 && Math.random() < 0.5) { const side = pick([-1, 1]); acA.push([bx0 + rnd(-bw / 3, bw / 3), rnd(4, Math.max(4.5, bh - 1)), bz0 + side * (bd / 2 + 0.18)]); }
    if (Math.random() < 0.6) dishA.push([bx0 + rnd(-bw / 4, bw / 4), bh, bz0 + rnd(-bd / 4, bd / 4)]);
    const side = pick([-1, 1]); doorA.push([bx0 + rnd(-bw / 4, bw / 4), bz0 + side * (bd / 2 + 0.05), Math.random() < 0.3]);
  });
  const put2 = (geo, m2, arr, colFn, rotAmt = 0) => { if (!arr.length) return; const im = new THREE.InstancedMesh(geo, m2, arr.length); const m = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), cc = new THREE.Color();
    arr.forEach((a, i) => { e.set(0, Math.random() * rotAmt, 0); q4.setFromEuler(e); v.set(a[0], a[1], a[2]); m.compose(v, q4, sc); im.setMatrixAt(i, m); if (colFn) im.setColorAt(i, cc.set(colFn(a))); });
    im.frustumCulled = false; scene.add(im); };
  const balG = new THREE.BoxGeometry(2.6, 1.15, 0.85); balG.translate(0, -0.45, 0);
  put2(balG, new THREE.MeshLambertMaterial({ color: 0xffffff }), balA, () => pick([0xcfc4ae, 0xb8a888, 0x9a8a70, 0xd8ccb8]));
  const acG = new THREE.BoxGeometry(0.62, 0.45, 0.3);
  put2(acG, mat(0xb8b8bc), acA);
  const dishG = new THREE.SphereGeometry(0.55, 8, 5, 0, PI * 2, 0, 1.05); dishG.rotateX(-PI / 3); dishG.translate(0, 0.3, 0);
  put2(dishG, new THREE.MeshLambertMaterial({ color: 0xd8d8dc, side: THREE.DoubleSide }), dishA, null, 6.3);
  const doorG = new THREE.BoxGeometry(1.15, 2.2, 0.1); doorG.translate(0, 1.1, 0);
  put2(doorG, new THREE.MeshLambertMaterial({ color: 0xffffff }), doorA.map(d => [d[0], 0, d[1], d[2]]), a => a[3] ? 0x2a3a44 : 0x4a3626);
}
// corniche palms
for (const sx of [86, -86]) for (let z = -790; z <= 790; z += 22) trees.push([sx, z, 1.2, true]);
for (let z = -200; z < 120; z += 30) { trees.push([-22, z, 1]); trees.push([22, z + 10, 1]); }
{
  const tg = new THREE.CylinderGeometry(0.25, 0.4, 5, 6); tg.translate(0, 2.5, 0);
  const cg = new THREE.ConeGeometry(2.2, 4, 7); cg.translate(0, 6.5, 0);
  const t1 = new THREE.InstancedMesh(tg, mat(0x7a5a38), trees.length), t2 = new THREE.InstancedMesh(cg, new THREE.MeshLambertMaterial({ color: 0xffffff }), trees.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  trees.forEach((tr, i) => { m.compose(new THREE.Vector3(tr[0], 0, tr[1]), new THREE.Quaternion(), new THREE.Vector3(tr[2], tr[2], tr[2])); t1.setMatrixAt(i, m); t2.setMatrixAt(i, m); t2.setColorAt(i, c.set(tr[3] ? 0x3f8f3a : pick([0x4f9a45, 0x3c8a3c, 0x5aa24a]))); });
  t1.frustumCulled = t2.frustumCulled = false; scene.add(t1, t2);
}
// mosque minarets sprinkled
function minaret(x, z, h = 26, c = 0xe8dcc0) {
  const g = new THREE.Group(); g.add(cyl(1.1, 1.4, h, c, 0, h / 2, 0), cyl(1.8, 1.8, 0.8, 0xd9c9a0, 0, h * 0.75, 0), cyl(0.05, 1.3, 5, 0x6f8f7f, 0, h + 2.5, 0), bx(0.3, 1.5, 0.3, 0xd9b44a, 0, h + 5.5, 0));
  g.position.set(x, 0, z); scene.add(g);
}
for (let i = 0; i < 26; i++) { const cx = pick(XR), cz = pick(ZR); if (cx > 0 && skipBlock(cx + 40, cz + 40)) continue; minaret(cx + (cx > 0 ? 20 : -20) * rnd(0.6, 1), cz + rnd(-10, 10) + 40, rnd(24, 36)); }

// landmarks
const lm = {};
{ // cairo tower
  const pts = [[7, 0], [5, 15], [3.6, 40], [3, 55], [4.5, 62], [9, 68], [9, 75], [4, 80], [0.8, 98]].map(p => new THREE.Vector2(p[0], p[1]));
  const tw = new THREE.Mesh(new THREE.LatheGeometry(pts, 10), mat(0xded7c4)); const lat = new THREE.Mesh(new THREE.LatheGeometry(pts, 10), new THREE.MeshBasicMaterial({ color: 0x8a8272, wireframe: true }));
  lat.scale.set(1.04, 1, 1.04); const g = new THREE.Group(); g.add(tw, lat); g.position.set(0, 0, -100); scene.add(g); addBox(0, -100, 10, 10);
}
{ // museum
  const g = new THREE.Group();
  g.add(bx(44, 12, 36, 0xd69a78, 0, 6, 0), bx(46, 1.2, 38, 0xefe0c8, 0, 12.6, 0), bx(30, 3, 12, 0xe8d3b0, 0, 14.5, 12), bx(46, 0.8, 8, 0xefe0c8, 0, 7.5, 21));
  for (let i = -3; i <= 3; i++) g.add(cyl(0.8, 0.8, 7.5, 0xf3e8d0, i * 6, 3.75, 21));
  g.add(bx(8, 5, 0.6, 0x5b3a22, 0, 2.5, 18.2));
  g.position.set(140, 0, -40); scene.add(g); addBox(140, -40, 44, 38);
}
{ // citadel
  const g = new THREE.Group();
  g.add(bx(44, 4, 44, 0xb8a37a, 0, 2, 0), bx(40, 10, 40, 0xcdb88a, 0, 9, 0));
  for (let i = -9; i <= 9; i++) { g.add(bx(1.6, 1.6, 1.6, 0xcdb88a, i * 2.1, 14.8, 20), bx(1.6, 1.6, 1.6, 0xcdb88a, i * 2.1, 14.8, -20)); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(8, 12, 8, 0, PI * 2, 0, PI / 2), mat(0x9fa5a8)); dome.position.set(0, 14, 0); g.add(dome, bx(14, 8, 14, 0xe6dcc0, 0, 18, 0));
  const m1 = cyl(1.2, 1.5, 30, 0xe6dcc0, -12, 15, 0), m2 = cyl(1.2, 1.5, 30, 0xe6dcc0, 12, 15, 0);
  g.add(m1, m2, cyl(0.05, 1.5, 6, 0x7a8f8a, -12, 33, 0), cyl(0.05, 1.5, 6, 0x7a8f8a, 12, 33, 0));
  g.position.set(700, 0, 200); scene.add(g); addBox(700, 200, 44, 44);
}
function stoneTex() { if (stoneTex.t) return stoneTex.t; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#d7b676'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 8) { g.fillStyle = 'rgba(90,60,20,.35)'; g.fillRect(0, y, 128, 1.5); for (let x = (y / 8) % 2 * 16; x < 128; x += 32) g.fillRect(x, y, 1.5, 8); } for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(' + (Math.random() < .5 ? '255,235,180' : '120,85,40') + ',.12)'; g.fillRect(Math.random() * 128, Math.random() * 128, 6, 4); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 6); return stoneTex.t = t; }
{ // pyramids + sphinx
  plane(700, 900, 0xe2c88e, -1000, 0.02, 100);
  const pyr = (s, h, x, z) => { const m = new THREE.Mesh(new THREE.ConeGeometry(s / Math.SQRT2, h, 4), new THREE.MeshLambertMaterial({ map: stoneTex() })); m.castShadow = true; m.rotation.y = PI / 4; m.position.set(x, h / 2, z); scene.add(m); addBox(x, z, s * 0.85, s * 0.85); };
  pyr(150, 95, -1120, 30); pyr(130, 82, -1070, 180); pyr(70, 45, -1100, 330);
  const sp = new THREE.Group(); sp.add(bx(26, 6, 10, 0xd6b676, 0, 3, 0), bx(6, 7, 6.5, 0xd6b676, 11, 9, 0), bx(7, 9, 9, 0x5a87b5, 11, 8.5, 0), bx(10, 2.4, 3, 0xd6b676, 18, 1.2, -3), bx(10, 2.4, 3, 0xd6b676, 18, 1.2, 3));
  sp.position.set(-985, 0, 345); scene.add(sp); addBox(-985, 345, 30, 12);
}
// feluccas
for (let i = 0; i < 7; i++) {
  const g = new THREE.Group(); g.add(bx(2.4, 0.9, 8, 0x8a5a33, 0, 0, 0));
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 7); sh.lineTo(4, 0.5); sh.lineTo(0, 0);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide })); sail.rotation.y = PI / 2; sail.position.set(0, 0.5, 0.5); g.add(sail);
  g.position.set(rnd(-70, -40) * (i % 2 ? 1 : -1) * 0.9 + (i % 2 ? 50 : -50) * 0.2, -0.1, -700 + i * 190); g.rotation.y = rnd(-0.3, 0.3); scene.add(g);
  g.userData.ph = Math.random() * 6; (window._boats ||= []).push(g);
}
// labels
const labels = [];
function mkLabel(ar, en, x, y, z, s = 1) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), fog: false, transparent: true }));
  sp.scale.set(44 * s, 11 * s, 1); sp.position.set(x, y, z); scene.add(sp);
  const o = { sp, c, ar, en }; labels.push(o); drawLabel(o);
}
function drawLabel(o) {
  const g = o.c.getContext('2d'); g.clearRect(0, 0, 512, 128); g.font = 'bold 66px Tahoma, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const s = lang === 'ar' ? o.ar : o.en; g.lineWidth = 12; g.strokeStyle = '#1b2a3a'; g.strokeText(s, 256, 66); g.fillStyle = '#ffe27a'; g.fillText(s, 256, 66); o.sp.material.map.needsUpdate = true;
}
[['ميدان التحرير', 'Tahrir Square', 180, 30, 0], ['المتحف المصري', 'Egyptian Museum', 140, 30, -40], ['برج القاهرة', 'Cairo Tower', 0, 112, -100, 1.4],
['الكورنيش', 'Corniche', 100, 16, 300], ['الكورنيش', 'Corniche', 100, 16, -400], ['القلعة', 'The Citadel', 700, 50, 200], ['شبرا', 'Shubra', 260, 38, -690], ['العباسية', 'Abbasia', 500, 38, -480],
['المعادي', 'Maadi', 260, 30, 670], ['الطريق الدائري', 'Ring Road', 980, 24, 100], ['الأوتوستراد', 'Autostrad', 820, 24, 300], ['الأهرامات', 'The Pyramids', -1100, 125, 30, 1.6],
['أبو الهول', 'The Sphinx', -985, 28, 345], ['رمسيس', 'Ramses', 420, 32, 0], ['الجيزة', 'Giza', -300, 32, 300], ['بيت عم صابر', "Grandpa Saber's", 150, 14, 20, 0.7]
].forEach(a => mkLabel(a[0], a[1], a[2], a[3], a[4], a[5] || 1));

// drifting dust motes (subtle atmosphere, follows player)
const dust = (() => {
  const N = 220, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = rnd(-55, 55); pos[i * 3 + 1] = rnd(0.3, 7); pos[i * 3 + 2] = rnd(-55, 55); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'); const r = q.createRadialGradient(16, 16, 1, 16, 16, 15); r.addColorStop(0, 'rgba(255,240,210,0.5)'); r.addColorStop(1, 'rgba(255,240,210,0)'); q.fillStyle = r; q.fillRect(0, 0, 32, 32);
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.5, map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.45, depthWrite: false })); p.frustumCulled = false; scene.add(p); return p;
})();

// ---------------- characters & vehicles ----------------
// ---------- realistic character factory (shared geometry, cached cloth/face textures) ----------
const HGEO = {};
function hg(k, mk) { return HGEO[k] || (HGEO[k] = mk()); }
function clothTex(base) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 4) { const a = (0.04 + 0.06 * Math.abs(Math.sin(x * 2.13))).toFixed(3); g.fillStyle = 'rgba(0,0,0,' + a + ')'; g.fillRect(x, 0, 2, 64); g.fillStyle = 'rgba(255,255,255,' + (a * 0.55).toFixed(3) + ')'; g.fillRect(x + 2, 0, 1, 64); }
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const clothMats = {};
const cmat = c => clothMats[c] || (clothMats[c] = new THREE.MeshLambertMaterial({ map: clothTex('#' + c.toString(16).padStart(6, '0')) }));
function clothTex2(base, mode) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 4) { const a = (0.04 + 0.06 * Math.abs(Math.sin(x * 2.13))).toFixed(3); g.fillStyle = 'rgba(0,0,0,' + a + ')'; g.fillRect(x, 0, 2, 64); g.fillStyle = 'rgba(255,255,255,' + (a * 0.55).toFixed(3) + ')'; g.fillRect(x + 2, 0, 1, 64); }
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0.12)'); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.20)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  if (mode === 't') { // chest shading + collar
    const cg = g.createLinearGradient(0, 8, 0, 30); cg.addColorStop(0, 'rgba(255,255,255,0.06)'); cg.addColorStop(1, 'rgba(0,0,0,0.10)'); g.fillStyle = cg; g.fillRect(0, 8, 64, 22);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(24, 2); g.lineTo(32, 12); g.lineTo(40, 2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(24.5, 1.5); g.lineTo(32, 11); g.lineTo(39.5, 1.5); g.stroke();
  } else if (mode === 'p') { // belt
    g.fillStyle = 'rgba(20,12,8,0.85)'; g.fillRect(0, 0, 64, 5); g.fillStyle = 'rgba(200,170,90,0.9)'; g.fillRect(29, 1, 6, 3);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const clothMats2 = {};
const cmat2 = (c, mode) => clothMats2[c + mode] || (clothMats2[c + mode] = new THREE.MeshLambertMaterial({ map: clothTex2('#' + c.toString(16).padStart(6, '0'), mode) }));
const faceMats = {};
function fmat(skin) {
  if (faceMats[skin]) return faceMats[skin];
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.scale(2, 2);
  g.fillStyle = '#' + skin.toString(16).padStart(6, '0'); g.fillRect(0, 0, 128, 128);
  g.globalAlpha = 0.05; for (let i = 0; i < 150; i++) { g.fillStyle = i % 2 ? '#000' : '#fff'; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); } g.globalAlpha = 1;
  const hl = (x, y, w, a) => { const r = g.createRadialGradient(x, y, 1, x, y, w); r.addColorStop(0, 'rgba(255,240,220,' + a + ')'); r.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = r; g.fillRect(x - w, y - w, w * 2, w * 2); };
  const sh = (x, y, w, a) => { const r = g.createRadialGradient(x, y, 1, x, y, w); r.addColorStop(0, 'rgba(60,25,10,' + a + ')'); r.addColorStop(1, 'rgba(60,25,10,0)'); g.fillStyle = r; g.fillRect(x - w, y - w, w * 2, w * 2); };
  hl(32, 30, 20, 0.16); hl(32, 55, 5, 0.14); hl(19, 63, 5, 0.12); hl(45, 63, 5, 0.12);
  sh(14, 55, 10, 0.12); sh(50, 55, 10, 0.12); sh(32, 84, 12, 0.10);
  sh(32, 51, 24, 0.14); sh(19, 59, 7, 0.10); sh(45, 59, 7, 0.10);
  for (const s of [-1, 1]) {
    const ex = 32 + s * 11;
    sh(ex, 47, 9, 0.20);
    g.fillStyle = '#f5f0e8'; g.beginPath(); g.ellipse(ex, 50, 6.2, 3.4, 0, 0, 7); g.fill();
    g.fillStyle = '#4a3520'; g.beginPath(); g.arc(ex, 50.4, 2.8, 0, 7); g.fill();
    g.fillStyle = '#151008'; g.beginPath(); g.arc(ex, 50.4, 1.3, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(ex - 0.9, 49.6, 0.8, 0, 7); g.fill();
    g.strokeStyle = 'rgba(30,15,5,0.85)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ex - 6, 48.5); g.quadraticCurveTo(ex, 46.3, ex + 6, 48.5); g.stroke();
    g.strokeStyle = 'rgba(60,30,12,0.35)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(ex - 5, 45.5); g.quadraticCurveTo(ex, 44, ex + 5, 45.5); g.stroke();
    g.strokeStyle = 'rgba(22,12,5,0.9)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(ex - 6.5, 41.5); g.quadraticCurveTo(ex, 39, ex + 6.5, 42); g.stroke();
  }
  g.strokeStyle = 'rgba(90,45,20,0.45)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(32.5, 50); g.quadraticCurveTo(31, 57, 30, 59); g.stroke();
  g.strokeStyle = 'rgba(255,240,220,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(34, 49); g.quadraticCurveTo(34.5, 55, 33.5, 58); g.stroke();
  g.fillStyle = 'rgba(90,45,20,0.5)'; g.beginPath(); g.ellipse(29.8, 60, 1.5, 1, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(34.2, 60, 1.5, 1, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(100,32,28,0.75)'; g.beginPath(); g.ellipse(32, 67.6, 6, 1.7, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(150,62,52,0.7)'; g.beginPath(); g.ellipse(32, 70, 5.4, 2, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(60,16,12,0.75)'; g.fillRect(26.5, 67.8, 11, 1.1);
  sh(32, 75, 6, 0.12);
  const t = new THREE.CanvasTexture(c);
  return faceMats[skin] = new THREE.MeshLambertMaterial({ map: t });
}
const HIJABS = [0x6a3a5a, 0x2a4a6a, 0xa03a4a, 0x3a6a5a, 0xc9b27a];
function human(shirt, pants, skin = 0xe0b088, hair = 0x222222, robe = 0) {
  const g = new THREE.Group();
  const torsoGeo = () => { const p = [[0.145, 0], [0.16, 0.10], [0.185, 0.30], [0.183, 0.42], [0.15, 0.54], [0.075, 0.60], [0.062, 0.65]].map(a => new THREE.Vector2(a[0], a[1])); return new THREE.LatheGeometry(p, 10); };
  const capG = (r, l) => new THREE.CapsuleGeometry(r, l, 2, 7);
  const top = robe || shirt, hijab = !robe && HIJABS.includes(hair), short = !robe && Math.random() < 0.4, dress = hijab && Math.random() < 0.5, shoeC = pick([0x2a2320, 0x4a3220, 0xd8d8d8, 0x5a5a6a]);
  // legs
  const leg = x => {
    const p = new THREE.Group(); p.position.set(x, 0.94, 0);
    const thigh = new THREE.Mesh(hg('thigh', () => capG(0.075, 0.30)), cmat2(pants, 'p')); thigh.position.y = -0.20; p.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -0.44; p.add(knee);
    const shin = new THREE.Mesh(hg('shin', () => capG(0.058, 0.28)), cmat(pants)); shin.position.y = -0.17; knee.add(shin);
    const foot = new THREE.Mesh(hg('foot', () => { const s = new THREE.SphereGeometry(0.075, 8, 6); s.scale(1, 0.55, 1.8); return s; }), mat(shoeC)); foot.position.set(0, -0.40, 0.045); knee.add(foot);
    g.add(p); p.userData.knee = knee; return p;
  };
  const body = new THREE.Group(); g.add(body);
  // arms
  const arm = x => {
    const p = new THREE.Group(); p.position.set(x, 1.47, 0);
    const up = new THREE.Mesh(hg('uparm', () => capG(0.052, 0.22)), cmat2(top, 't')); up.position.y = -0.14; p.add(up);
    const elb = new THREE.Group(); elb.position.y = -0.30; p.add(elb);
    const fo = new THREE.Mesh(hg('forearm', () => capG(0.044, 0.20)), robe ? cmat(robe) : (short ? mat(skin) : cmat2(top, 't'))); fo.position.y = -0.12; elb.add(fo);
    const hand = new THREE.Mesh(hg('hand', () => new THREE.SphereGeometry(0.05, 7, 6)), mat(skin)); hand.position.y = -0.27; elb.add(hand);
    elb.rotation.x = -0.28;
    body.add(p); p.userData.elb = elb; return p;
  };
  const o = { g, body, lL: leg(-0.13), lR: leg(0.13), aL: arm(-0.235), aR: arm(0.235) };
  o.kneeL = o.lL.userData.knee; o.kneeR = o.lR.userData.knee; o.elbL = o.aL.userData.elb; o.elbR = o.aR.userData.elb;
  // torso
  const torso = new THREE.Mesh(hg('torso', torsoGeo), cmat2(top, 't')); torso.position.y = 0.90; body.add(torso);
  for (const sx of [-0.19, 0.19]) { const sh2 = new THREE.Mesh(hg('shoulder', () => new THREE.SphereGeometry(0.075, 8, 6)), cmat2(top, 't')); sh2.position.set(sx, 1.46, 0); body.add(sh2); }
  if (dress) { const sk = new THREE.Mesh(hg('skirt', () => { const p = [[0.24, 0], [0.26, 0.3], [0.20, 0.62], [0.155, 0.85], [0.15, 0.92]].map(a => new THREE.Vector2(a[0], a[1])); return new THREE.LatheGeometry(p, 10); }), cmat(top)); sk.position.y = 0.06; body.add(sk); }
  // head + face
  const headP = new THREE.Group(); headP.position.y = 1.60; body.add(headP); o.headP = headP;
  const head = new THREE.Mesh(hg('head', () => { const s = new THREE.SphereGeometry(0.13, 12, 9); s.scale(1, 1.12, 1.04); return s; }), fmat(skin)); head.position.y = 0.115; headP.add(head);
  if (hijab) {
    const shell = new THREE.Mesh(hg('hijab', () => new THREE.SphereGeometry(0.15, 10, 8, PI / 2 + 0.85, PI * 2 - 1.7, 0, 1.95)), cmat(hair)); shell.position.y = 0.125; headP.add(shell);
    const drape = new THREE.Mesh(hg('drape', () => { const p = [[0.10, 0], [0.17, 0.05], [0.21, 0.16], [0.19, 0.24]].map(a => new THREE.Vector2(a[0], a[1])); return new THREE.LatheGeometry(p, 9); }), cmat(hair)); drape.position.y = -0.06; headP.add(drape);
  } else {
    const cap = new THREE.Mesh(hg('haircap', () => new THREE.SphereGeometry(0.143, 10, 8)), mat(hair)); cap.scale.set(1.03, 0.97, 1.03); cap.position.set(0, 0.136, -0.028); headP.add(cap);
  }
  if (dress) { o.lL.visible = false; o.lR.visible = false; }
  if (robe) {
    const rb = new THREE.Mesh(hg('robe', () => { const p = [[0.20, 0], [0.235, 0.35], [0.25, 0.70], [0.21, 1.02], [0.185, 1.24], [0.155, 1.42], [0.075, 1.50]].map(a => new THREE.Vector2(a[0], a[1])); return new THREE.LatheGeometry(p, 10); }), cmat(robe)); rb.position.y = 0.10; body.add(rb);
    o.lL.visible = false; o.lR.visible = false;
  }
  return o;
}
function poseWalk(h, ph, amp) {
  const s = Math.sin(ph) * amp;
  h.lL.rotation.x = s; h.lR.rotation.x = -s; h.aL.rotation.x = -s * 0.8; h.aR.rotation.x = s * 0.8;
  if (h.kneeL) { h.kneeL.rotation.x = Math.max(0, s) * 1.35; h.kneeR.rotation.x = Math.max(0, -s) * 1.35; h.elbL.rotation.x = -0.28 - Math.max(0, s) * 0.45; h.elbR.rotation.x = -0.28 - Math.max(0, -s) * 0.45; }
  if (h.body) h.body.position.y = Math.abs(Math.cos(ph)) * 0.05 * Math.min(1, amp * 2);
  if (h.headP) h.headP.rotation.y = Math.sin(ph * 0.5) * 0.10 * Math.min(1, amp * 2);
}
function decal(text, w, h, bg, fg) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 256, 64); g.fillStyle = fg; g.font = 'bold 44px Tahoma, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 34);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
}
const envCube = (() => {
  const faces = [];
  for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); const gr = q.createLinearGradient(0, 0, 0, 64);
    if (i === 2) { gr.addColorStop(0, '#a8cdf0'); gr.addColorStop(1, '#5588c0'); } else if (i === 3) { gr.addColorStop(0, '#c9b285'); gr.addColorStop(1, '#857655'); } else { gr.addColorStop(0, '#82b2e2'); gr.addColorStop(0.55, '#c8c0a8'); gr.addColorStop(1, '#d8c9a0'); }
    q.fillStyle = gr; q.fillRect(0, 0, 64, 64); faces.push(c); }
  const t = new THREE.CubeTexture(faces); t.needsUpdate = true; return t;
})();
const paintMats = {};
const pmat = c => paintMats[c] || (paintMats[c] = new THREE.MeshPhongMaterial({ color: c, shininess: 60, specular: 0x666666, envMap: envCube, reflectivity: 0.45 }));
const glassM = new THREE.MeshPhongMaterial({ color: 0x16222f, shininess: 130, specular: 0x999999, envMap: envCube, reflectivity: 0.85 });
const hubFaceM = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); q.fillStyle = '#c9c9ce'; q.fillRect(0, 0, 64, 64); q.strokeStyle = '#7c7c84'; q.lineWidth = 6; for (let i = 0; i < 6; i++) { q.beginPath(); q.moveTo(32, 32); q.lineTo(32 + Math.cos(i * 1.047) * 30, 32 + Math.sin(i * 1.047) * 30); q.stroke(); } q.fillStyle = '#8a8a92'; q.beginPath(); q.arc(32, 32, 8, 0, 7); q.fill(); return new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c) }); })();
const grilleM = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 16; const q = c.getContext('2d'); q.fillStyle = '#14161a'; q.fillRect(0, 0, 64, 16); q.fillStyle = '#3c4046'; for (let x = 2; x < 64; x += 8) q.fillRect(x, 1, 4, 14); return new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c) }); })();
function wheelG(x, y, z, r = 0.32) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const tire = new THREE.Mesh(hg('tire' + r, () => { const t = new THREE.TorusGeometry(r * 0.70, r * 0.30, 7, 14); t.rotateY(PI / 2); return t; }), mat(0x16181a));
  const hub = new THREE.Mesh(hg('hub' + r, () => { const c = new THREE.CylinderGeometry(r * 0.44, r * 0.44, r * 0.36, 10); c.rotateZ(PI / 2); return c; }), [mat(0xc9c9ce), hubFaceM, hubFaceM]);
  g.add(tire, hub); return g;
}
function bodyGeo(prof, width, arches) {
  const y0 = 0.30, s = new THREE.Shape();
  s.moveTo(prof[0][0], y0);
  for (const [x, y] of prof) s.lineTo(x, y);
  s.lineTo(prof[prof.length - 1][0], y0);
  const ar = arches.slice().sort((a, b) => b.x - a.x);
  for (const a of ar) { s.lineTo(a.x + a.r, y0); for (let i = 1; i <= 7; i++) { const th = i / 7 * PI; s.lineTo(a.x + Math.cos(th) * a.r, y0 + Math.sin(th) * a.r); } }
  s.lineTo(prof[0][0], y0);
  const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -width / 2); g.rotateY(-PI / 2);
  return g;
}
function sideGlass(pts, width) { // pts: [[x,y]..] quad in side view; returns pair of side panes
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath();
  const g = new THREE.ShapeGeometry(s); g.rotateY(-PI / 2); // shape x -> +z, pane faces -x
  const a = new THREE.Mesh(g, glassM); a.position.x = -width / 2 - 0.075;
  const b = new THREE.Mesh(g, glassM); b.rotation.y = PI; b.position.x = width / 2 + 0.075;
  return [a, b];
}
function wsGlass(x1, y1, x2, y2, width) { // pane between top (x1,y1) and bottom (x2,y2) side-view points; x is vehicle length axis
  const len = Math.hypot(x2 - x1, y2 - y1), m = new THREE.Mesh(new THREE.PlaneGeometry(width, len), glassM);
  m.position.set(0, (y1 + y2) / 2, (x1 + x2) / 2); m.rotation.x = Math.atan2(-(x2 - x1), y2 - y1);
  return m;
}
function buildVehicle(type, color) {
  const g = new THREE.Group(); const o = { g, type, x: 0, z: 0, yaw: 0, speed: 0, free: false, agent: null, wheels: [] };
  const lights = (fz, fw, ry) => {
    const hl = new THREE.MeshBasicMaterial({ color: 0xfff6c0 }), tl = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
    for (const s of [-1, 1]) { const q = new THREE.Mesh(hg('hl', () => new THREE.SphereGeometry(0.11, 7, 6)), hl); q.position.set(s * fw, ry, fz); q.scale.z = 0.5; g.add(q); const q2 = bx(0.34, 0.12, 0.06, 0xff2a2a, s * fw, ry, -fz); q2.material = tl; g.add(q2); }
    g.add(bx(0.52, 0.17, 0.04, 0xe8e8e8, 0, 0.52, fz + 0.06), bx(0.52, 0.17, 0.04, 0xe8e8e8, 0, 0.52, -fz - 0.06));
  };
  if (type === 'moto') {
    const wm1 = wheelG(0, 0.34, 0.85, 0.34), wm2 = wheelG(0, 0.34, -0.85, 0.34); o.wheels.push(wm1, wm2); g.add(wm1, wm2);
    for (const zz of [0.85, -0.85]) { const f = new THREE.Mesh(hg('fend', () => { const t = new THREE.TorusGeometry(0.40, 0.05, 6, 10, PI * 0.9); t.rotateY(PI / 2); return t; }), pmat(color)); f.position.set(0, 0.38, zz); f.rotation.x = 0.3; g.add(f); }
    const tank = new THREE.Mesh(hg('tank', () => { const c = new THREE.CapsuleGeometry(0.17, 0.35, 2, 8); c.rotateX(PI / 2); return c; }), pmat(color)); tank.position.set(0, 0.95, 0.25); g.add(tank);
    g.add(bx(0.34, 0.12, 0.75, 0x222222, 0, 0.88, -0.45));
    g.add(cyl(0.03, 0.03, 0.7, 0x333333, 0, 1.15, 0.62), bx(0.7, 0.05, 0.05, 0x333333, 0, 1.3, 0.62));
    const hd = new THREE.Mesh(hg('mhl', () => new THREE.SphereGeometry(0.12, 8, 6)), new THREE.MeshBasicMaterial({ color: 0xfff6c0 })); hd.position.set(0, 1.05, 0.85); g.add(hd);
    const h = human(color === 0x222222 ? 0x1b1b1b : 0x2f6fb0, 0x333333); h.g.scale.setScalar(0.62); h.g.position.set(0, 0.42, -0.35); h.lL.rotation.x = h.lR.rotation.x = -1.35; h.kneeL.rotation.x = h.kneeR.rotation.x = 1.6; h.aL.rotation.x = h.aR.rotation.x = -0.85; h.elbL.rotation.x = h.elbR.rotation.x = -0.45; g.add(h.g); o.rider = h;
    Object.assign(o, { max: 44, acc: 16, r: 1.2, steer: 2.3 });
  } else if (type === 'tuk') {
    const cc = pick([0x1a6fc4, 0xe0a020, 0x2a9a4a, 0xc43a2a]);
    const wf = wheelG(0, 0.30, 0.95, 0.30), wl = wheelG(-0.55, 0.30, -0.75, 0.30), wr = wheelG(0.55, 0.30, -0.75, 0.30); o.wheels.push(wf, wl, wr); g.add(wf, wl, wr);
    const cowl = new THREE.Mesh(hg('cowl', () => { const s = new THREE.SphereGeometry(0.42, 10, 8); s.scale(0.75, 0.9, 1.0); return s; }), pmat(cc)); cowl.position.set(0, 0.62, 0.85); g.add(cowl);
    g.add(bx(1.15, 0.14, 1.9, 0x2a2a2e, 0, 0.42, -0.1), bx(1.05, 0.5, 0.9, mat(cc).color.getHex(), 0, 0.72, -0.55));
    const roof = new THREE.Mesh(hg('tukroof', () => { const c = new THREE.CylinderGeometry(0.72, 0.72, 1.5, 10, 1, true, PI - 1.15, 2.3); c.rotateX(PI / 2); return c; }), new THREE.MeshLambertMaterial({ color: 0x22262b, side: THREE.DoubleSide }));
    roof.position.set(0, 1.02, -0.15); g.add(roof);
    for (const sx of [-0.52, 0.52]) g.add(cyl(0.025, 0.025, 0.95, 0x333333, sx, 0.92, -0.75), cyl(0.025, 0.025, 0.85, 0x333333, sx, 0.88, 0.42));
    g.add(cyl(0.025, 0.025, 0.55, 0x333333, 0, 0.95, 0.75), bx(0.55, 0.045, 0.045, 0x333333, 0, 1.12, 0.75));
    const hd = new THREE.Mesh(hg('mhl', () => new THREE.SphereGeometry(0.12, 8, 6)), new THREE.MeshBasicMaterial({ color: 0xfff6c0 })); hd.position.set(0, 0.78, 1.25); g.add(hd);
    const h = human(0x3a6ea5, 0x333333); h.g.scale.setScalar(0.6); h.g.position.set(0, 0.42, -0.45); h.lL.rotation.x = h.lR.rotation.x = -1.2; h.kneeL.rotation.x = h.kneeR.rotation.x = 1.5; h.aL.rotation.x = h.aR.rotation.x = -0.9; h.elbL.rotation.x = h.elbR.rotation.x = -0.4; g.add(h.g); o.rider = h;
    Object.assign(o, { max: 25, acc: 10, r: 1.3, steer: 2.6 });
  } else if (type === 'micro') {
    const body = new THREE.Mesh(hg('van', () => bodyGeo([[-2.45, 1.70], [1.70, 1.72], [2.28, 1.15], [2.48, 0.85]], 1.85, [{ x: 1.55, r: 0.46 }, { x: -1.55, r: 0.46 }])), pmat(0xf0f0f0)); g.add(body);
    { const gr = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.18), grilleM); gr.position.set(0, 0.72, 2.53); g.add(gr); }
    for (const p of sideGlass([[-2.25, 1.55], [1.55, 1.55], [1.55, 1.12], [-2.25, 1.12]], 1.85)) g.add(p);
    g.add(wsGlass(1.72, 1.66, 2.24, 1.18, 1.5));
    g.add(bx(1.87, 0.3, 4.9, 0x1f5fa8, 0, 0.55, 0));
    for (const z of [-1.55, 1.55]) for (const x of [-0.93, 0.93]) { const w = wheelG(x, 0.32, z, 0.34); o.wheels.push(w); g.add(w); }
    g.add(bx(1.7, 0.16, 0.14, 0x444444, 0, 0.32, 2.5), bx(1.7, 0.16, 0.14, 0x444444, 0, 0.32, -2.5));
    lights(2.52, 0.62, 0.78);
    Object.assign(o, { max: 28, acc: 8, r: 2.6, steer: 1.5 });
  } else {
    const taxi = type === 'taxi', pol = type === 'police', body = taxi ? 0xf5f5f0 : pol ? 0xf4f4f4 : color;
    const bm = new THREE.Mesh(hg('sedan', () => bodyGeo([[-2.05, 0.80], [-1.95, 0.92], [-1.45, 0.95], [-0.80, 1.34], [-0.55, 1.38], [0.30, 1.38], [0.95, 0.98], [1.85, 0.90], [2.05, 0.76], [2.10, 0.58]], 1.68, [{ x: 1.30, r: 0.44 }, { x: -1.30, r: 0.44 }])), pmat(body)); g.add(bm);
    { const gr = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.14), grilleM); gr.position.set(0, 0.62, 2.17); g.add(gr); }
    g.add(bx(0.07, 0.30, 0.09, body, -0.85, 1.15, -0.18), bx(0.07, 0.30, 0.09, body, 0.85, 1.15, -0.18));
    g.add(cyl(0.035, 0.035, 0.25, 0x3a3a3e, 0.55, 0.28, -2.14, 7).rotateX(PI / 2));
    for (const p of sideGlass([[-0.72, 1.30], [0.24, 1.30], [0.80, 1.02], [-0.62, 1.00]], 1.68)) g.add(p);
    g.add(wsGlass(0.32, 1.36, 0.90, 1.02, 1.45)); g.add(wsGlass(-0.78, 1.32, -1.40, 0.98, 1.4));
    g.add(bx(0.06, 0.13, 0.26, 0x222222, -0.90, 1.12, 0.55), bx(0.06, 0.13, 0.26, 0x222222, 0.90, 1.12, 0.55));
    g.add(bx(1.5, 0.14, 0.16, 0x3a3a3e, 0, 0.34, 2.12), bx(1.5, 0.14, 0.16, 0x3a3a3e, 0, 0.34, -2.07));
    for (const z of [-1.30, 1.30]) for (const x of [-0.84, 0.84]) { const w = wheelG(x, 0.31, z, 0.33); o.wheels.push(w); g.add(w); }
    lights(2.12, 0.60, 0.72);
    if (taxi) {
      g.add(bx(1.55, 0.035, 1.05, 0x141414, 0, 0.945, 1.45), bx(1.5, 0.035, 0.9, 0x141414, 0, 0.965, -1.55));
      g.add(bx(0.8, 0.26, 0.34, 0xffc400, 0, 1.52, -0.1)); const d = decal('تاكسي', 0.7, 0.2, '#ffc400', '#111'); d.rotation.x = -0.15; d.position.set(0, 1.53, 0.08); g.add(d);
      for (const sx of [-1, 1]) { const cc = document.createElement('canvas'); cc.width = 128; cc.height = 16; const q = cc.getContext('2d'); for (let i = 0; i < 16; i++) { q.fillStyle = '#111'; q.fillRect(i * 8, (i % 2) * 8, 8, 8); q.fillStyle = '#fff'; q.fillRect(i * 8, ((i + 1) % 2) * 8, 8, 8); } const p = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.24), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cc) })); p.position.set(sx * 0.90, 0.68, 0); p.rotation.y = sx * PI / 2; g.add(p); }
    }
    if (pol) {
      g.add(bx(1.72, 0.24, 4.0, 0x1b4fa0, 0, 0.62, 0)); const red = bx(0.5, 0.18, 0.36, 0xff2222, -0.35, 1.48, -0.1), blu = bx(0.5, 0.18, 0.36, 0x2244ff, 0.35, 1.48, -0.1);
      g.add(red, blu); o.red = red; o.blu = blu;
      for (const s of [-1, 1]) { const d = decal('شرطة', 1.6, 0.4, '#1b4fa0', '#fff'); d.position.set(s * 0.90, 0.62, 0); d.rotation.y = s * PI / 2; g.add(d); }
    }
    Object.assign(o, { max: pol ? 40 : taxi ? 33 : 38, acc: pol ? 14 : 12, r: 2.1, steer: 1.7 });
  }
  g.traverse(q => { if (q.isMesh) q.castShadow = true; });
  scene.add(g); return o;
}
const vehicles = [];
function spawnV(type, color, x, z, yaw, free) { const v = buildVehicle(type, color); v.x = x; v.z = z; v.yaw = yaw; v.free = !!free; place(v); vehicles.push(v); return v; }
function place(v) { v.g.position.set(v.x, 0.02, v.z); v.g.rotation.y = v.yaw; }
const CARC = [0xc0392b, 0x2a6fb5, 0x2e8b57, 0x8e44ad, 0xe67e22, 0x7f8c8d, 0xf1c40f, 0x1f2d3d];

// grid agents
function aWorld(a) { return a.axis === 'x' ? [a.pos, a.line + 4 * a.sign] : [a.line - 4 * a.sign, a.pos]; }
function aYaw(a) { return a.axis === 'x' ? (a.sign > 0 ? PI / 2 : -PI / 2) : (a.sign > 0 ? 0 : PI); }
function setAgent(v, a) { v.agent = a; const w = aWorld(a); v.x = w[0]; v.z = w[1]; v.yaw = aYaw(a); place(v); }
function randStart() {
  if (Math.random() < 0.5) { const zl = pick(ZR), s = pick(zSeg(zl)), p = rnd(s[0] + 30, s[1] - 30); return { axis: 'x', line: zl, pos: p, sign: Math.random() < 0.5 ? 1 : -1 }; }
  return { axis: 'z', line: pick(XR), pos: rnd(-760, 760), sign: Math.random() < 0.5 ? 1 : -1 };
}
function optEnd(o) { const a = { axis: o.axis, line: o.line, pos: o.pos + o.sign * 80, sign: o.sign }; return aWorld(a); }
function chooseAt(a, c, v) {
  const opts = [];
  if (a.axis === 'x') {
    if (roadOK('x', a.line, a.pos + a.sign * 45)) opts.push({ axis: 'x', line: a.line, pos: c, sign: a.sign, w: 3 });
    for (const s of [-1, 1]) if (roadOK('z', c, a.line + s * 45)) opts.push({ axis: 'z', line: c, pos: a.line, sign: s, w: 1 });
  } else {
    if (roadOK('z', a.line, a.pos + a.sign * 45)) opts.push({ axis: 'z', line: a.line, pos: c, sign: a.sign, w: 3 });
    if (inSeg(c, a.line)) for (const s of [-1, 1]) if (inSeg(c, a.line + s * 45)) opts.push({ axis: 'x', line: c, pos: a.line, sign: s, w: 1 });
  }
  if (!opts.length) { a.sign *= -1; return; }
  let o;
  if (a.mode === 'chase' && a.target()) { const T = a.target(); let best = 1e9; for (const p of opts) { const e = optEnd(p), d = Math.hypot(e[0] - T.x, e[1] - T.z) + rnd(0, 25); if (d < best) { best = d; o = p; } } }
  else if (a.mode === 'evade') { let best = -1; for (const p of opts) { const e = optEnd(p), d = Math.hypot(e[0] - player.x, e[1] - player.z) + rnd(0, 120); if (d > best) { best = d; o = p; } } }
  else { let tot = 0; opts.forEach(p => tot += p.w); let r = Math.random() * tot; for (const p of opts) { r -= p.w; if (r <= 0) { o = p; break; } } o = o || opts[0]; }
  a.axis = o.axis; a.line = o.line; a.pos = o.pos; a.sign = o.sign;
}
function stepAgent(v, dt) {
  const a = v.agent; if (!a) return;
  if (a.speedFn) a.speed = a.speedFn(v);
  const old = a.pos; a.pos += a.sign * a.speed * dt;
  const lines = a.axis === 'x' ? XR : ZR;
  for (const c of lines) {
    if ((old - c) * (a.pos - c) < 0) { if (a.axis === 'z' && !inSeg(c, a.line)) continue; chooseAt(a, c, v); break; }
  }
  if (!roadOK(a.axis, a.line, a.pos + a.sign * 6)) a.sign *= -1;
  const w = aWorld(a), k = 1 - Math.exp(-8 * dt);
  v.x += (w[0] - v.x) * k; v.z += (w[1] - v.z) * k; v.yaw += angDiff(v.yaw, aYaw(a)) * (1 - Math.exp(-7 * dt)); v.speed = a.speed;
  place(v);
}

// ---------------- player ----------------
const player = { x: 150, z: -13, yaw: 0, vehicle: null, h: human(0x2f7de1, 0x2b3a5a, 0xe0ac84, 0x3a2414), walk: 0 };
player.h.g.scale.setScalar(0.92); player.h.g.traverse(q => { if (q.isMesh) q.castShadow = true; }); scene.add(player.h.g);
// stylized toy pistol (non-graphic): orange tip, carried on foot
let armed = false, fireT = -9;
const gun = new THREE.Group();
{ const gb = bx(0.055, 0.09, 0.24, 0x2b2b30, 0, 0.03, 0.09), gg = bx(0.05, 0.13, 0.06, 0x4a3a30, 0, -0.05, -0.02), gt = bx(0.052, 0.052, 0.06, 0xff7a1a, 0, 0.05, 0.23); gun.add(gb, gg, gt); }
gun.position.set(0, -0.31, 0.06); gun.visible = false; player.h.elbR.add(gun);
const flash = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.85 })); flash.position.set(0, 0.05, 0.32); flash.visible = false; gun.add(flash);
function toggleWeap() { if (player.vehicle || sitting) return; armed = !armed; gun.visible = armed; }
function fireWeap() {
  if (!armed || player.vehicle || sitting || time - fireT < 0.45) return; fireT = time; pop(); flash.visible = true;
  let best = null, bd = 15;
  for (const p of peds) { if (!p.h.g.visible || p.out > 0 || p.fall > 0) continue; const dx = p.p - player.x, dz = p.z - player.z, d = Math.hypot(dx, dz); if (d < bd && Math.abs(angDiff(player.yaw, Math.atan2(dx, dz))) < 0.7) { best = p; bd = d; } }
  if (best) { best.out = 3; best.outI = 0; best.fall = 0; best.fd = (best.p - player.x) >= 0 ? 1 : -1; wanted = Math.min(3, wanted + 1); wantedT = 30; toast(t('ko'), 1800); }
  for (const p of peds) { if (p === best || !p.h.g.visible || p.out > 0) continue; const d = Math.hypot(p.p - player.x, p.z - player.z); if (d < 12) { p.flee = 2.5; p.d = (p.p - player.x) >= 0 ? 1 : -1; } }
}
let camYaw = 0;
// parked (free) vehicles
const PARK = [['taxi', 0xffffff, 152, 7, PI / 2], ['car', 0xc0392b, 168, 7, PI / 2], ['micro', 0xffffff, 200, 7, PI / 2], ['moto', 0xe03030, 140, 7, PI / 2],
['car', 0x2a6fb5, 470, -474, PI / 2], ['moto', 0x2e8b57, 545, -474, PI / 2], ['taxi', 0xffffff, 232, -634, PI / 2], ['car', 0xf1c40f, 232, 634, PI / 2], ['micro', 0xffffff, 292, 634, PI / 2],
['car', 0x8e44ad, 987, 560, 0], ['taxi', 0xffffff, -900, 246, PI / 2], ['moto', 0xe67e22, -880, 234, PI / 2], ['moto', 0x2a6fb5, -20, 7, PI / 2], ['car', 0x2e8b57, 107, 500, 0], ['taxi', 0xffffff, 424, -6, PI / 2], ['car', 0x1f2d3d, 107, -300, 0]];
PARK.forEach(p => spawnV(p[0], p[1], p[2], p[3], p[4], true));
// traffic
for (let i = 0; i < 30; i++) {
  const r = Math.random(), type = r < 0.28 ? 'taxi' : r < 0.50 ? 'car' : r < 0.68 ? 'micro' : r < 0.86 ? 'tuk' : 'moto';
  const v = spawnV(type, pick(CARC), 0, 0, 0, false); const a = randStart(); a.speed = rnd(8, 14); a.mode = 'rand'; setAgent(v, a);
}
for (let i = 0; i < 3; i++) { const v = spawnV('police', 0xffffff, 0, 0, 0, false); const a = randStart(); a.speed = 13; a.mode = 'rand'; setAgent(v, a); v.patrol = true; }
// pedestrians
const peds = [];
for (let i = 0; i < 140; i++) {
  const zl = pick(ZR), s = pick(zSeg(zl)); const p0 = rnd(s[0] + 80, s[1] - 80); if (s[1] - s[0] < 200) continue;
  const robe = pick([0, 0, 0xe7e1d0, 0x93a3b5, 0x6f7d8c]); const hair = robe ? 0x1b1b1b : (Math.random() < 0.4 ? pick([0x1b1b1b, 0x6a3a5a, 0x2a4a6a, 0xa03a4a, 0x3a6a5a, 0xc9b27a]) : 0x1b1b1b);
  const h = human(pick([0xffffff, 0x3a6ea5, 0xb04a3a, 0x4a8a5a, 0xd9c27a, 0x7a5a9a, 0xe7e1d0]), pick([0x2c3e66, 0x333333, 0x5a4a3a]), pick([0xe0b088, 0xc99068, 0xb27a52, 0x9a6a44]), hair, robe);
  h.g.scale.setScalar(rnd(0.82, 1.04));
  scene.add(h.g); peds.push({ h, z: zl + pick([-12, 12]), p: p0, lo: Math.max(s[0] + 20, p0 - 70), hi: Math.min(s[1] - 20, p0 + 70), d: Math.random() < 0.5 ? 1 : -1, sp: rnd(1.2, 2), ph: Math.random() * 6 });
}

// ---------------- input ----------------
const keys = {}; const stick = { x: 0, y: 0 }; let touchBrake = false, touchHand = false, touch = false;
let paused = true, playing = false;
addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Space') e.preventDefault(); if (e.code === 'KeyF') toggleVeh(); if (e.code === 'KeyH') horn(); if (e.code === 'KeyT') toggleWeap(); if (e.code === 'KeyG') fireWeap(); if (e.code === 'KeyR') resetPlayer(); if (e.code === 'Enter' && dlgOpen) nextLine(); });
addEventListener('keyup', e => keys[e.code] = false);
function input() {
  let fx = stick.x, fy = stick.y;
  if (keys.KeyD || keys.ArrowRight) fx += 1; if (keys.KeyA || keys.ArrowLeft) fx -= 1; if (keys.KeyW || keys.ArrowUp) fy += 1; if (keys.KeyS || keys.ArrowDown) fy -= 1;
  return { fx: clamp(fx, -1, 1), fy: clamp(fy, -1, 1), brake: keys.Space || touchBrake, hand: !!(keys.ShiftLeft || keys.ShiftRight || touchHand) };
}
if (matchMedia('(pointer:coarse)').matches || Q.get('touch') === '1' || 'ontouchstart' in window) { touch = true; document.body.classList.add('touch'); }
{ // stick
  const st = $('stick'), kn = $('knob'); let id = null;
  const mv = e => { const r = st.getBoundingClientRect(), cx = r.left + 65, cy = r.top + 65; let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy), m = 50; if (l > m) { dx *= m / l; dy *= m / l; } kn.style.left = 40 + dx + 'px'; kn.style.top = 40 + dy + 'px'; stick.x = dx / m; stick.y = -dy / m; };
  st.addEventListener('pointerdown', e => { id = e.pointerId; st.setPointerCapture(id); mv(e); });
  st.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
  const up = e => { if (e.pointerId === id) { id = null; stick.x = stick.y = 0; kn.style.left = '40px'; kn.style.top = '40px'; } };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  const bb = $('bBrake'); bb.addEventListener('pointerdown', () => touchBrake = true); bb.addEventListener('pointerup', () => touchBrake = false); bb.addEventListener('pointerleave', () => touchBrake = false);
  const bh = $('bHand'); bh.addEventListener('pointerdown', () => touchHand = true); bh.addEventListener('pointerup', () => touchHand = false); bh.addEventListener('pointerleave', () => touchHand = false);
  $('bEnter').addEventListener('click', toggleVeh); $('bHorn').addEventListener('click', horn); $('bReset').addEventListener('click', resetPlayer);
  $('bWeap').addEventListener('click', toggleWeap); $('bFire').addEventListener('pointerdown', fireWeap);
  $('bLang').addEventListener('click', () => setLang(lang === 'ar' ? 'en' : 'ar'));
  $('bQual').textContent = LOW ? 'SD' : 'HD';
  $('bQual').addEventListener('click', () => { const nq = LOW ? 'high' : 'low'; localStorage.setItem('yc_q', nq); const u = new URL(location.href); u.searchParams.set('q', nq); location.href = u.toString(); });
  $('bMute').addEventListener('click', () => { muted = !muted; $('bMute').textContent = muted ? '🔇' : '🔊'; if (muted) { stopAudio(); if (ambA) ambA.pause(); if (cafeAudio) cafeAudio.pause(); } else { startAmbience(); if (player.vehicle && cafeAudio) cafeAudio.play().catch(() => { }); } });
  // camera drag (foot)
  const cv = $('c'); let lx = null;
  cv.addEventListener('pointerdown', e => { if (touch && e.clientX < innerWidth * 0.4) return; lx = e.clientX; });
  addEventListener('pointermove', e => { if (lx !== null && !player.vehicle) { camYaw += (e.clientX - lx) * 0.006; } if (lx !== null) lx = e.clientX; });
  addEventListener('pointerup', () => lx = null);
}
let audioCtx = null;
function pop() { try { audioCtx ||= new (window.AudioContext || window.webkitAudioContext)(); const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(220, audioCtx.currentTime); o.frequency.exponentialRampToValueAtTime(60, audioCtx.currentTime + 0.12); g.gain.setValueAtTime(0.09, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.13); o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.14); } catch (e) { } }
function horn() { try { audioCtx ||= new (window.AudioContext || window.webkitAudioContext)(); const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'square'; o.frequency.value = 420; g.gain.value = 0.08; o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.28); } catch (e) { } }
function nearestFree() { let b = null, bd = 8; for (const v of vehicles) { if (!v.free) continue; const d = Math.hypot(v.x - player.x, v.z - player.z); if (d < bd) { bd = d; b = v; } } return b; }
function nearestAny() { let bd = 7; let f = false; for (const v of vehicles) { if (Math.hypot(v.x - player.x, v.z - player.z) < bd) f = true; } return f; }
function toggleVeh() {
  if (!playing || paused || cine) return;
  if (sitting) { standUp(); return; }
  if (player.vehicle) { const v = player.vehicle; player.x = v.x + (-Math.cos(v.yaw)) * 3; player.z = v.z + Math.sin(v.yaw) * 3; player.yaw = v.yaw; v.speed = 0; v.free = true; player.vehicle = null; player.h.g.visible = true; camYaw = v.yaw; carMusic(false); }
  else { const v = nearestFree(); if (!v && nearCafe()) sitDown(); else if (v) { player.vehicle = v; player.h.g.visible = false; camYaw = v.yaw; carMusic(true); if (v.rider && false) { } } else toast(nearestAny() ? t('notyours') : t('nocar')); }
}
function resetPlayer() {
  if (!playing || paused) return;
  let best = null, bd = 1e9; const px = player.x, pz = player.z;
  for (const x of XR) for (const z of ZR) { if (!inSeg(z, x)) continue; const d = Math.hypot(x - px, z - pz); if (d < bd && d > 0) { bd = d; best = [x, z]; } }
  if (!best) return; if (player.vehicle) { player.vehicle.x = best[0] + 5; player.vehicle.z = best[1] + 5; player.vehicle.speed = 0; } else { player.x = best[0] + 12; player.z = best[1] + 12; }
}

// ---------------- vehicle physics ----------------
const tmp = { x: 0, z: 0 };
function driveV(v, dt, inp) {
  const sgn = v.speed >= 0 ? 1 : -1;
  if (inp.fy > 0.05) v.speed += (v.speed < 0 ? 2.5 : 1) * v.acc * inp.fy * dt;
  else if (inp.fy < -0.05) v.speed -= (v.speed > 0 ? 2.5 : 1) * v.acc * -inp.fy * dt;
  else v.speed -= sgn * Math.min(Math.abs(v.speed), 5 * dt);
  if (inp.brake) v.speed -= sgn * Math.min(Math.abs(v.speed), 40 * dt);
  if (inp.hand) v.speed -= sgn * Math.min(Math.abs(v.speed), 25 * dt);
  v.speed = clamp(v.speed, -v.max * 0.35, v.max);
  v.yaw -= inp.fx * v.steer * (inp.hand ? 1.55 : 1) * clamp(Math.abs(v.speed) / 8, 0, 1) * (v.speed >= 0 ? 1 : -1) * dt;
  const px = v.x, pz = v.z; tmp.x = v.x + Math.sin(v.yaw) * v.speed * dt; tmp.z = v.z + Math.cos(v.yaw) * v.speed * dt;
  const hit = collide(tmp, v.r);
  if (blocked(tmp.x, tmp.z)) { tmp.x = px; tmp.z = pz; v.speed *= -0.3; }
  else if (hit) v.speed *= 0.6;
  v.x = tmp.x; v.z = tmp.z;
  for (const o of vehicles) { if (o === v) continue; const dx = v.x - o.x, dz = v.z - o.z, d = Math.hypot(dx, dz), m = v.r + o.r; if (d < m && d > 0.01) { v.x += dx / d * (m - d) * (o.agent ? 1 : 0.5); v.z += dz / d * (m - d) * (o.agent ? 1 : 0.5); if (!o.agent) { o.x -= dx / d * (m - d) * 0.5; o.z -= dz / d * (m - d) * 0.5; place(o); } v.speed *= 0.7; if (o.patrol && Math.abs(v.speed) > 5 && time - (v.copT || -10) > 2) { v.copT = time; wanted = Math.min(3, wanted + 1); wantedT = 25; } } }
  if (Math.abs(v.speed) > 3) for (const p of peds) { if (p.fall > 0 || p.out > 0 || !p.h.g.visible) continue; const dx = p.p - v.x, dz = p.z - v.z; if (dx * dx + dz * dz < 5.29) { if (Math.abs(v.speed) > 13) { p.out = 3; p.outI = 0; p.fall = 0; } else p.fall = 3; p.fd = dx >= 0 ? 1 : -1; p.p += p.fd * 2.5; p.z += (dz >= 0 ? 1 : -1) * 1.2; wanted = Math.min(3, wanted + 1); wantedT = 25; if (time - carefulT > 3) { carefulT = time; toast(t('careful'), 2200); } } }
  place(v);
}

// ---------------- speech + dialogue ----------------
let muted = false;
function speak(text) {
  if (muted || !window.speechSynthesis) return;
  try {
    const u = new SpeechSynthesisUtterance(text); const vs = speechSynthesis.getVoices();
    const want = lang === 'ar' ? 'ar' : 'en'; const v = vs.find(x => x.lang.toLowerCase() === 'ar-eg') || vs.find(x => x.lang.toLowerCase().startsWith(want));
    if (lang === 'ar' && !v) return; if (v) u.voice = v; u.lang = v ? v.lang : (lang === 'ar' ? 'ar-EG' : 'en-US'); u.rate = 0.95;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) { }
}
let dlgQ = [], dlgOpen = false, dlgDone = null;
let curAudio = null;
function stopAudio() { if (curAudio) { curAudio.onended = null; curAudio.onerror = null; try { curAudio.pause(); } catch (e) { } curAudio = null; } }
function playAudio(id, onend) {
  stopAudio(); const fin = () => { if (onend) onend(); };
  if (muted) { setTimeout(fin, 3500); return null; }
  const a = new Audio('audio/' + lang + '_' + id + '.mp3'); curAudio = a;
  a.onended = () => { if (curAudio === a) fin(); }; a.onerror = () => { if (curAudio === a) setTimeout(fin, 4000); };
  const p = a.play(); if (p && p.catch) p.catch(() => { if (curAudio === a) setTimeout(fin, 4000); });
  return a;
}
function say(lines, done) {
  if (Q.get('nodlg') === '1') { done && done(); return; }
  dlgQ = lines.slice(); dlgDone = done; dlgOpen = true; paused = true; $('dlg').style.display = 'block'; showLine();
}
function showLine() { const l = dlgQ[0]; $('dWho').textContent = L(l[0]); $('dLine').textContent = L(l[1]); $('dNext').textContent = t('next'); playAudio(l[2], () => setTimeout(() => { if (dlgOpen && dlgQ[0] === l) nextLine(); }, 900)); }
function nextLine() { dlgQ.shift(); if (dlgQ.length) { showLine(); } else { dlgOpen = false; paused = false; $('dlg').style.display = 'none'; stopAudio(); const d = dlgDone; dlgDone = null; d && d(); } }
$('dNext').addEventListener('click', nextLine);
$('dlg').addEventListener('pointerdown', e => e.stopPropagation());
let toastT = 0; function toast(s, ms = 2600) { const e = $('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }

// ---------------- story + missions ----------------
const S = { saber: [['عم صابر', 'Grandpa Saber']], adham: [['أدهم', 'Adham']] };
const SB = ['عم صابر', 'Grandpa Saber'], AD = ['أدهم', 'Adham'], MO = ['أبلة منى', 'Miss Mona'], OF = ['الظابط مصطفى', 'Officer Mostafa'], KM = ['الأسطى كمال', 'Usta Kamal'], TH = ['اللص', 'The Thief'];
const MIS = [
  {
    title: ['الفصل 1: الجعران ضاع', 'Ch. 1: The scarab is gone'], reward: 20,
    pre: [[SB, ['يا أدهم! الجعران الدهب بتاع العيلة اتسرق من البيت! ده اللي جدك الكبير سابه لنا.', 'Adham! The golden scarab of our family was stolen from the house! Your great-grandfather left it to us.']],
    [AD, ['متقلقش يا جدو، أنا هلاقيه. هاخد تاكسيك وألف القاهرة كلها لو لزم.', "Don't worry grandpa, I'll find it. I'll take your taxi and search all of Cairo if I have to."]],
    [SB, ['اركب أي عربية قدام البيت. والله ما أنا فاكر شكل اللص غير إنه كان رايح ناحية رمسيس.', 'Hop in any car outside. All I remember is the thief headed toward Ramses.']]],
    steps: [{ type: 'enter', text: ['اقرب من عربية واضغط "ركوب"', 'Walk to a car and press Enter'] }],
    post: []
  },
  {
    title: ['الفصل 2: زبون في رمسيس', 'Ch. 2: A fare at Ramses'], reward: 100, midAfter: 0,
    pre: [[SB, ['سمعت إن أبلة منى من المتحف المصري واقفة في محطة رمسيس. هي شافت اللص!', 'I heard Miss Mona from the Egyptian Museum is at Ramses station. She saw the thief!']]],
    steps: [{ type: 'goto', pt: [420, 0], r: 16, veh: 1, text: ['روح محطة رمسيس وخد أبلة منى', 'Drive to Ramses station and pick up Miss Mona'] },
    { type: 'goto', pt: [140, -4], r: 16, veh: 1, text: ['وصّل أبلة منى المتحف المصري', 'Drive Miss Mona to the Egyptian Museum'], pickup: 1 }],
    mid: [[MO, ['صباح الخير يا أدهم! أنا شفت اللص وهو ماسك جعران دهب. وصلني المتحف الأول وأقولك كل حاجة.', 'Good morning Adham! I saw the thief holding a golden scarab. Take me to the museum first and I will tell you everything.']]],
    post: [[MO, ['الجعران ده مفتاح لحاجة كبيرة عند الأهرامات. اللص هرب ناحية العباسية. الظابط مصطفى هيساعدك.', 'That scarab is the key to something big at the Pyramids. The thief ran toward Abbasia. Officer Mostafa will help you.']],
    [MO, ['بس لازم توصّل له الخبر بسرعة على الكورنيش!', 'But you must get the news to him fast along the Corniche!']]]
  },
  {
    title: ['الفصل 3: سباق الكورنيش', 'Ch. 3: Corniche race'], reward: 150, limit: 85, limFrom: 1,
    pre: [[OF, ['أدهم؟ أنا الظابط مصطفى. هتلاقيني على أول الكورنيش في المعادي. الوقت بيجري!', "Adham? Officer Mostafa here. Meet me at the start of the Corniche in Maadi. Time is ticking!"]]],
    steps: [{ type: 'goto', pt: [100, 640], r: 18, veh: 1, text: ['روح أول الكورنيش في المعادي', 'Go to the start of the Corniche in Maadi'] },
    ...[[100, 480], [100, 240], [100, 0], [100, -240], [100, -480]].map(p => ({ type: 'goto', pt: p, r: 18, veh: 1, text: ['عدّي النقط على الكورنيش بسرعة!', 'Race through the Corniche checkpoints!'] }))],
    post: [[OF, ['برافو يا أدهم! أنا عارف مكان اللص: في العباسية. تعالى نمسكه سوا.', "Bravo Adham! I know where the thief is: Abbasia. Let's catch him together."]]]
  },
  {
    title: ['الفصل 4: مطاردة العباسية', 'Ch. 4: Abbasia chase'], reward: 250, pre: [],
    steps: [{ type: 'goto', pt: [500, -480], r: 20, veh: 1, text: ['روح ميدان العباسية', 'Go to Abbasia square'] },
    { type: 'chase', text: ['اللص على الموتوسيكل! لاحقه وقرّب منه، والشرطة وراه', 'The thief is on a motorbike! Catch up, the police are behind him'] }],
    mid: [[OF, ['ده هو! اللص على الموتوسيكل! اطلع وراه يا أدهم، والعربيات بتاعتنا هتحاصره!', "That's him! The thief on the bike! Go after him Adham, our cars will box him in!"]], [TH, ['مش هتمسكوني!', "You won't catch me!"]]],
    post: [[TH, ['خلاص خلاص! الجعران مش معايا، أنا سلمته لواحد في شبرا!', "OK OK! I don't have the scarab, I gave it to a man in Shubra!"]],
    [OF, ['الشرطة هتتصرف معاه. روح شبرا يا أدهم. الأسطى كمال هو اللي هيدلك.', 'The police will handle him. Go to Shubra Adham. Usta Kamal will point the way.']]]
  },
  {
    title: ['الفصل 5: كشري لشبرا', 'Ch. 5: Koshary to Shubra'], reward: 200, midAfter: 0, pre: [],
    steps: [{ type: 'goto', pt: [260, 0], r: 16, veh: 1, text: ['خد طلب الكشري من محل الأسطى كمال في وسط البلد', "Pick up the koshary order from Usta Kamal's shop downtown"] },
    { type: 'goto', pt: [260, -640], r: 18, veh: 1, text: ['وصّل الكشري لشبرا قبل ما يبرد', 'Deliver the koshary to Shubra before it gets cold'] }],
    mid: [[KM, ['أهلا يا أدهم! الطلب ده لزبون في شبرا. هو اللي معاه الجعران، وهياخده منه لو وصّلته الكشري سخن.', 'Hey Adham! This order is for a customer in Shubra. He has the scarab; he will hand it over if you bring the koshary hot.']]],
    post: [[['الزبون', 'The customer'], ['شكرا يا بطل! الجعران كان أمانة. كان جاي لك. اللص كان عاوز يوديه الدائري بس الشرطة قفلت عليه. خد بالك، فيه ورقة جواه.', 'Thanks hero! The scarab was kept safe for you. Inside it there is a note.']],
    [AD, ['ورقة؟ مكتوب فيها "اللي يلف الدائري يلاقي الطريق للبرج".', 'A note? It says: "Whoever circles the Ring Road finds the way to the Tower."']]]
  },
  {
    title: ['الفصل 6: لفة الدائري', 'Ch. 6: The Ring Road lap'], reward: 250, pre: [],
    steps: [...[[980, 400], [980, -400], [980, -800], [500, -800]].map(p => ({ type: 'goto', pt: p, r: 22, veh: 1, text: ['لف على الطريق الدائري ورا النقط', 'Follow the Ring Road checkpoints'] }))],
    post: [[AD, ['فيه علامة محفورة هنا على الطريق: برج! الورقة بتقول الجعران يتحط على البرج.', 'There is a mark carved here: a tower! The note says the scarab belongs at the Tower.']]]
  },
  {
    title: ['الفصل 7: سر برج القاهرة', 'Ch. 7: The Cairo Tower secret'], reward: 300, pre: [],
    steps: [{ type: 'goto', pt: [0, -86], r: 16, veh: 0, text: ['روح برج القاهرة على جزيرة الزمالك', 'Go to the Cairo Tower on Zamalek island'] }],
    post: [[OF, ['أدهم! الجعران ده كان في العيلة من آلاف السنين. اللي فيه خريطة وتقول: "عند أبو الهول".', 'Adham! This scarab has been in your family for ages. Its map says: "At the Sphinx."']],
    [AD, ['يلا على الأهرامات!', "Let's go to the Pyramids!"]]]
  },
  {
    title: ['الفصل 8: عند أبو الهول', 'Ch. 8: At the Sphinx'], reward: 500, pre: [],
    steps: [{ type: 'goto', pt: [-935, 240], r: 20, veh: 1, text: ['اعدي النيل وكمّل لحد طريق الأهرامات', 'Cross the Nile and drive to the Pyramids road'] },
    { type: 'goto', pt: [-960, 330], r: 20, veh: 0, text: ['روح عند أبو الهول', 'Go to the Sphinx'] }],
    post: [[SB, ['أدهم! مش مصدق عينيّ! لقيت الكنز الصغير اللي كان مستخبي عند أبو الهول! دي هدية الأجداد للعيلة كلها.', 'Adham! I cannot believe it! You found the little treasure hidden at the Sphinx! A gift from our ancestors for the whole family.']],
    [AD, ['الحمد لله يا جدو. ولسه القاهرة فيها حكايات كتير، وبعدها بلاد تانية!', 'Thank God grandpa. Cairo still has many stories, and then other countries!']]]
  }
];
const conv = (arr, kind, m) => arr.map((l, k) => [NAMES[l[0]], [l[1], l[2]], 'm' + m + kind + k]);
MIS.forEach((M, m) => { M.pre = conv(STORY[m].pre, 'pre', m); M.mid = conv(STORY[m].mid, 'mid', m); M.post = conv(STORY[m].post, 'post', m); });
let mi = parseInt(Q.get('m') ?? localStorage.getItem('yc_m') ?? '0') || 0, si = 0, coins = parseInt(localStorage.getItem('yc_coins') || '0') || 0, mTimer = 0, picked = false;
if (Q.get('m') !== null) coins = 0;
let target = null, thief = null, police = [], catchT = 0, afterChaseT = 0, finished = false;
let wanted = 0, wantedT = 0, carefulT = -9;
const marker = new THREE.Group();
{ const m = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 90, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.35, side: THREE.DoubleSide, fog: false, depthWrite: false })); m.position.y = 45; marker.add(m);
  const r = new THREE.Mesh(new THREE.RingGeometry(5, 7, 28), new THREE.MeshBasicMaterial({ color: 0xffd23f, side: THREE.DoubleSide, fog: false })); r.rotation.x = -PI / 2; r.position.y = 0.4; marker.add(r); }
scene.add(marker); marker.visible = false;
function curStep() { return MIS[mi] && MIS[mi].steps[si]; }
function beginMission() {
  if (mi >= MIS.length) { finished = true; target = null; marker.visible = false; refreshHUD(); toast(t('done'), 6000); return; }
  mTimer = 0; si = (Q.get('st') && !beginMission.o) ? +Q.get('st') : 0; beginMission.o = 1; picked = false;
  if (MIS[mi].pre.length) say(MIS[mi].pre, beginStep); else beginStep();
}
function beginStep() {
  const s = curStep(); refreshHUD();
  if (!s) return;
  if (s.type === 'goto') { target = { x: s.pt[0], z: s.pt[1], r: s.r, veh: s.veh }; marker.position.set(s.pt[0], 0, s.pt[1]); marker.visible = true; }
  else if (s.type === 'chase') { startChase(); }
  else { target = null; marker.visible = false; }
  if (s.text) toast(L(s.text), 4500);
}
function stepDone() {
  const M = MIS[mi]; const idx = si; si++;
  const after = () => { if (si >= M.steps.length) missionDone(); else beginStep(); };
  if (M.mid && M.midAfter === idx) { target = null; marker.visible = false; say(M.mid, after); } else after();
}
function missionDone() {
  const M = MIS[mi]; coins += M.reward; localStorage.setItem('yc_coins', coins);
  marker.visible = false; target = null; toast('+' + M.reward + ' ' + t('money'), 2500);
  const next = () => { mi++; localStorage.setItem('yc_m', mi); beginMission(); };
  if (M.post && M.post.length) say(M.post, next); else next();
}
function startChase() {
  thief = spawnV('moto', 0x222222, 0, 0, 0, false); setAgent(thief, { axis: 'x', line: -480, pos: 500, sign: 1, mode: 'evade', speed: 25, speedFn: v => { const d = Math.hypot(v.x - player.x, v.z - player.z); return d > 140 ? 11 : 24; } });
  police = [];
  const mk = (ax, ln, p, sg) => { const v = spawnV('police', 0xffffff, 0, 0, 0, false); setAgent(v, { axis: ax, line: ln, pos: p, sign: sg, mode: 'chase', target: () => thief, speed: 20, speedFn: vv => thief && Math.hypot(vv.x - thief.x, vv.z - thief.z) < 22 ? 12 : 21 }); police.push(v); };
  mk('x', -480, 420, 1); mk('z', 500, -400, -1); catchT = 0;
  say(MIS[mi].mid, () => { });
}
function refreshHUD() {
  const M = MIS[mi];
  $('money').textContent = '💰 ' + coins + ' ' + t('money');
  if (!M) { $('mTitle').textContent = t('done'); $('mText').textContent = ''; return; }
  $('mTitle').textContent = L(M.title); const s = curStep(); $('mText').textContent = s && s.text ? L(s.text) : '';
}
function updateMission(dt) {
  if (finished || !MIS[mi] || dlgOpen) return;
  const M = MIS[mi], s = curStep(); if (!s) return;
  if (M.limit && si >= M.limFrom) { mTimer += dt; $('mTimer').textContent = t('time') + ': ' + Math.max(0, Math.ceil(M.limit - mTimer)); if (mTimer > M.limit) { mTimer = 0; si = 0; toast(t('fail'), 3500); beginStep(); } } else $('mTimer').textContent = '';
  if (s.type === 'enter') { if (player.vehicle) stepDone(); }
  else if (s.type === 'goto') { if (target && Math.hypot(player.x - target.x, player.z - target.z) < target.r && (!target.veh || player.vehicle)) stepDone(); else if (target && Math.hypot(player.x - target.x, player.z - target.z) < target.r) { if (!updateMission.h) { toast(t('hintFoot')); updateMission.h = 1; setTimeout(() => updateMission.h = 0, 3000); } } }
  else if (s.type === 'chase' && thief) {
    target = { x: thief.x, z: thief.z }; marker.position.set(thief.x, 0, thief.z); marker.visible = true;
    const d = Math.hypot(player.x - thief.x, player.z - thief.z);
    if (d < 11 && player.vehicle) catchT += dt; else catchT = Math.max(0, catchT - dt * 0.5);
    if (catchT > 1.5) { thief.agent = null; thief.speed = 0; police.forEach(p => { p.agent = null; p.speed = 0; }); marker.visible = false; target = null; toast(t('caught'), 3000); const th = thief, pl = police; thief = null; setTimeout(() => { th.g.visible = false; vehicles.splice(vehicles.indexOf(th), 1); }, 5000); setTimeout(() => pl.forEach(p => { setAgent(p, { axis: 'x', line: pick(ZR.filter(z => zSeg(z).length)), pos: 200, sign: 1, mode: 'rand', speed: 13 }); }), 6000); stepDone(); }
  }
}

// ---------------- HUD / minimap ----------------
const MMc = document.createElement('canvas'); const MS = 0.5, MX0 = -1300, MZ0 = -900; MMc.width = 2400 * MS; MMc.height = 1800 * MS;
{
  const g = MMc.getContext('2d'); const X = x => (x - MX0) * MS, Z = z => (z - MZ0) * MS;
  g.fillStyle = '#d9c590'; g.fillRect(0, 0, MMc.width, MMc.height);
  g.fillStyle = '#c4baa3'; g.fillRect(X(80), Z(-900), 1000 * MS, 1800 * MS); g.fillRect(X(-700), Z(-900), 620 * MS, 1800 * MS);
  g.fillStyle = '#4f93c9'; g.fillRect(X(-80), Z(-900), 160 * MS, 1800 * MS);
  g.fillStyle = '#6aa04f'; g.fillRect(X(-32), Z(-220), 64 * MS, 350 * MS);
  g.strokeStyle = '#fff'; g.lineCap = 'butt';
  for (const x of XR) { g.lineWidth = Math.max(3, roadW('z', x) * MS * 1.5); g.beginPath(); g.moveTo(X(x), Z(-800)); g.lineTo(X(x), Z(800)); g.stroke(); }
  for (const z of ZR) for (const s of zSeg(z)) { g.lineWidth = Math.max(3, roadW('x', z) * MS * 1.5); g.beginPath(); g.moveTo(X(s[0]), Z(z)); g.lineTo(X(s[1]), Z(z)); g.stroke(); }
  g.fillStyle = '#b8883a'; for (const p of [[-1120, 30, 75], [-1070, 180, 65], [-1100, 330, 35]]) { g.beginPath(); g.moveTo(X(p[0]), Z(p[1] - p[2])); g.lineTo(X(p[0] + p[2]), Z(p[1] + p[2])); g.lineTo(X(p[0] - p[2]), Z(p[1] + p[2])); g.fill(); }
}
const mm = $('mm'), mg = mm.getContext('2d');
function drawMM() {
  const W = mm.width, R = 440; mg.save(); mg.clearRect(0, 0, W, W);
  const sx = (player.x - R / 2 - MX0) * MS, sz = (player.z - R / 2 - MZ0) * MS, sw = R * MS;
  mg.fillStyle = '#d9c590'; mg.fillRect(0, 0, W, W);
  try { mg.drawImage(MMc, sx, sz, sw, sw, 0, 0, W, W); } catch (e) { }
  const toS = (x, z) => [(x - player.x) / R * W + W / 2, (z - player.z) / R * W + W / 2];
  if (target) { let [tx, ty] = toS(target.x, target.z); const dx = tx - W / 2, dy = ty - W / 2, l = Math.hypot(dx, dy), m = W / 2 - 14; if (l > m) { tx = W / 2 + dx / l * m; ty = W / 2 + dy / l * m; } mg.fillStyle = '#ffd23f'; mg.strokeStyle = '#000'; mg.lineWidth = 3; mg.beginPath(); mg.arc(tx, ty, 11, 0, 7); mg.fill(); mg.stroke(); }
  for (const p of police) { const [px, py] = toS(p.x, p.z); mg.fillStyle = '#2255ff'; mg.fillRect(px - 5, py - 5, 10, 10); }
  mg.translate(W / 2, W / 2); mg.rotate(PI - (player.vehicle ? player.vehicle.yaw : player.yaw)); mg.fillStyle = '#e63a2e'; mg.strokeStyle = '#fff'; mg.lineWidth = 3; mg.beginPath(); mg.moveTo(0, -14); mg.lineTo(10, 11); mg.lineTo(-10, 11); mg.closePath(); mg.fill(); mg.stroke();
  mg.restore();
}
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('tagline').textContent = t('tagline'); $('startBtn').textContent = t('start'); $('credit').textContent = t('credit'); $('langBtn').textContent = lang === 'ar' ? 'English' : 'عربي'; $('bLang').textContent = lang === 'ar' ? 'EN' : 'ع';
  $('bEnter').textContent = player.vehicle ? t('exit') : t('enter'); $('bBrake').textContent = t('brake'); $('bHand').textContent = t('hand'); labels.forEach(drawLabel); refreshHUD();
  if (dlgOpen) showLine();
}
function setLang(l) { lang = l; localStorage.setItem('yc_lang', l); applyLang(); }
$('langBtn').addEventListener('click', () => setLang(lang === 'ar' ? 'en' : 'ar'));
$('startBtn').addEventListener('click', startGame);
function startGame() {
  if (playing) return; playing = true; paused = false; startAmbience(); $('intro').style.display = 'none'; $('hud').style.display = 'block'; applyLang(); player.h.g.visible = false; if (Q.get('nointro') === '1') { player.h.g.visible = !player.vehicle; beginMission(); } else runCine(() => beginMission());
  try { speechSynthesis.getVoices(); } catch (e) { }
}

// start params
{
  const at = Q.get('at'); if (at) { const p = at.split(',').map(Number); player.x = p[0]; player.z = p[1]; player.yaw = p[2] || 0; camYaw = p[2] || 0; }
  const vt = Q.get('veh'); if (vt) { const v = spawnV(vt, 0xc0392b, player.x, player.z, player.yaw, true); player.vehicle = v; player.h.g.visible = false; }
  if (Q.get('cy')) camYaw = parseFloat(Q.get('cy'));
}
applyLang();

// ---------------- signs ----------------
const XN = { 100: 'كورنيش النيل', 180: 'شارع رمسيس', 260: 'شارع شبرا', 340: 'شارع الجمهورية', 420: 'شارع الأزهر', 500: 'شارع العباسية', 580: 'شارع صلاح سالم', 660: 'شارع القلعة', 740: 'شارع الخليفة', 820: 'الأوتوستراد', 900: 'شارع المعادي', 980: 'الطريق الدائري', '-100': 'كورنيش الجيزة', '-180': 'شارع الدقي', '-260': 'شارع التحرير', '-340': 'شارع الهرم', '-420': 'شارع فيصل', '-500': 'شارع العجوزة', '-580': 'شارع جامعة الدول', '-660': 'شارع المنيل' };
const ZNAMES = ['شارع قصر النيل', 'شارع طلعت حرب', 'شارع ٢٦ يوليو', 'شارع محمد علي', 'شارع الجلاء', 'شارع الملك فيصل', 'شارع النصر', 'شارع عبد العزيز', 'شارع بورسعيد', 'شارع الجيش'];
const signMats = {};
function signMat(text, bg, fg) {
  const key = text + bg; if (signMats[key]) return signMats[key];
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(5, 5, 502, 118);
  g.fillStyle = fg; g.font = 'bold 62px Tahoma, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 68, 480);
  const tx = new THREE.CanvasTexture(c); return signMats[key] = new THREE.SpriteMaterial({ map: tx, fog: true });
}
function addSign(text, x, y, z, w, bg, fg) { const sp = new THREE.Sprite(signMat(text, bg, fg || '#fff')); sp.scale.set(w, w / 4, 1); sp.position.set(x, y, z); scene.add(sp); }
for (const xl of XR) for (let z = -720; z <= 720; z += 160) addSign(XN[xl] || 'شارع', xl + (xl > 0 ? 13 : -13), 6.5, z + 20, 10, '#0b5d9e');
ZR.forEach((zl, i) => { for (const xs of [[260, 420], [580, 740], [-260, -420]]) { const x = xs[0] + Math.floor(i * 0.7) * 0 + (i % 2) * 20; if (inSeg(zl, x)) addSign(zl === 0 ? 'شارع قصر النيل' : ZNAMES[Math.abs(zl / 80) % ZNAMES.length], x, 6.5, zl + 13, 10, '#0b5d9e'); } });
const SHOPS = ['صيدلية الشفاء', 'كشري التحرير', 'سوبر ماركت السلام', 'فول وطعمية الحاج', 'مخبز بلدي', 'عصير قصب', 'حلويات الأمير', 'مكتبة النيل', 'قهوة الفن', 'محل موبايلات', 'ورشة الأسطى', 'ملابس الأناقة', 'فراخ مشوية', 'عطارة الحاج سيد', 'صالون الشباب', 'مطعم الشامي'];
const SHOPC = ['#8b1e1e', '#1e6b3a', '#c78a12', '#1f4f8a', '#6a2c82', '#333'];
for (let i = 0; i < 120; i++) { const zl = pick(ZR), s = pick(zSeg(zl)); const x = rnd(Math.max(s[0] + 40, -700), Math.min(s[1] - 40, 980)); if (Math.abs(x - 260) > 420 && Math.random() < 0.5) continue; addSign(pick(SHOPS), x, 4.6, zl + pick([-1, 1]) * 16.5, 8.5, pick(SHOPC), '#ffe9a0'); }
// ---------------- egyptian street dressing ----------------
{
  // striped awning texture
  const awnTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 32; const q = c.getContext('2d'); for (let i = 0; i < 8; i++) { q.fillStyle = i % 2 ? '#c33' : '#eee'; q.fillRect(i * 8, 0, 8, 32); } const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t; })();
  const awnMat = new THREE.MeshLambertMaterial({ map: awnTex, side: THREE.DoubleSide });
  const awnG = new THREE.PlaneGeometry(3.4, 1.6);
  const awns = [];
  // kiosks at road corners
  const KCOL = [0x2a7a3a, 0xc43a2a, 0x1a5fa8, 0xd08a20, 0x7a3a8a];
  for (const zl of ZR) { if (Math.abs(zl) > 640) continue; for (const xl of [180, 340, 500, 660]) { if (!inSeg(zl, xl) || Math.random() < 0.55) continue;
    const kx = xl + rnd(-6, 6), kz = zl + pick([-1, 1]) * 14.5, kc = pick(KCOL);
    const k = new THREE.Group();
    k.add(bx(1.9, 2.1, 1.5, kc, 0, 1.05, 0), bx(2.0, 0.12, 1.6, 0xf0e6c8, 0, 2.2, 0), bx(1.7, 0.7, 0.08, 0x30281e, 0, 1.15, zl < kz ? 0.76 : -0.76));
    const aw = new THREE.Mesh(awnG, awnMat); aw.position.set(0, 1.95, zl < kz ? 1.15 : -1.15); aw.rotation.x = (zl < kz ? 1 : -1) * 0.5; k.add(aw);
    k.position.set(kx, 0, kz); k.traverse(q => { if (q.isMesh) q.castShadow = true; }); scene.add(k);
  } }
  // awnings over shopfronts along roads
  const awnI = [];
  for (const zl of ZR) for (const s of zSeg(zl)) for (let x = s[0] + 25; x < s[1] - 25; x += 12) {
    if (Math.random() < 0.45) continue; const sd = pick([-1, 1]);
    const b = blds.find(b => Math.abs(b[0] - x) < b[2] / 2 + 2 && Math.sign(b[1] - zl) === sd && Math.abs(Math.abs(b[1] - zl) - b[3] / 2 - 19) < 6);
    if (!b) continue; const face = b[1] - sd * b[3] / 2;
    awnI.push([x + rnd(-1, 1), face - sd * 0.5, sd > 0 ? PI : 0]);
  }
  const ai = new THREE.InstancedMesh(awnG, awnMat, awnI.length); { const m = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1); awnI.forEach((a, i) => { e.set(-0.55, a[2], 0, 'YXZ'); q4.setFromEuler(e); v.set(a[0], 3.3, a[1]); m.compose(v, q4, sc); ai.setMatrixAt(i, m); }); }
  ai.frustumCulled = false; scene.add(ai);
  // utility poles + sagging wires along roads
  const poleG = new THREE.CylinderGeometry(0.09, 0.12, 7.5, 6); poleG.translate(0, 3.75, 0);
  const polePts = [];
  for (const zl of ZR) for (const s of zSeg(zl)) for (let x = s[0] + 20; x < s[1] - 20; x += 40) polePts.push([x, zl + 11]);
  const poles = new THREE.InstancedMesh(poleG, mat(0x4a3a28), polePts.length);
  { const m = new THREE.Matrix4(); polePts.forEach((p, i) => { m.makeTranslation(p[0], 0, p[1]); poles.setMatrixAt(i, m); }); }
  poles.frustumCulled = false; scene.add(poles);
  const wpts = [];
  for (const zl of ZR) for (const s of zSeg(zl)) for (let x = s[0] + 20; x + 40 < s[1] - 20; x += 40) {
    for (const dz of [10.6, 11.4]) for (const dy of [6.9, 7.3]) { for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6, sag = tt => Math.sin(tt * PI) * -0.9; wpts.push(x + t0 * 40, dy + sag(t0), zl + dz, x + t1 * 40, dy + sag(t1), zl + dz); } }
    if (Math.random() < 0.5) { for (let i = 0; i < 5; i++) { const t0 = i / 5, t1 = (i + 1) / 5, sag = tt => Math.sin(tt * PI) * -1.3; wpts.push(x + 20 + 0, 7 + sag(t0), zl + 11 + t0 * -22, x + 20, 7 + sag(t1), zl + 11 + t1 * -22); } }
  }
  const wgeo = new THREE.BufferGeometry(); wgeo.setAttribute('position', new THREE.Float32BufferAttribute(wpts, 3));
  const wires = new THREE.LineSegments(wgeo, new THREE.LineBasicMaterial({ color: 0x1a1a1a })); wires.frustumCulled = false; scene.add(wires);
  // clutter: crates, tire stacks, potted plants near shopfronts
  const crateG = new THREE.BoxGeometry(0.55, 0.55, 0.55); crateG.translate(0, 0.28, 0);
  const crates = [];
  const tireG2 = new THREE.TorusGeometry(0.26, 0.11, 6, 10); tireG2.rotateX(PI / 2);
  const tires2 = [];
  const potG = new THREE.CylinderGeometry(0.22, 0.16, 0.4, 7); potG.translate(0, 0.2, 0);
  const bushG = new THREE.SphereGeometry(0.32, 7, 6); bushG.translate(0, 0.6, 0);
  const pots = [];
  for (const zl of ZR) for (const s of zSeg(zl)) for (let x = s[0] + 30; x < s[1] - 30; x += 22) {
    const r0 = Math.random(), zx = zl + pick([-1, 1]) * rnd(12.5, 15.5);
    if (r0 < 0.3) crates.push([x + rnd(-3, 3), zx]); else if (r0 < 0.45) tires2.push([x + rnd(-3, 3), zx]); else if (r0 < 0.7) pots.push([x + rnd(-3, 3), zx]);
  }
  const put = (geo, m2, arr, yrot) => { const im = new THREE.InstancedMesh(geo, m2, arr.length); const m = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1); arr.forEach((a, i) => { e.set(0, Math.random() * 6.3, 0); q4.setFromEuler(e); v.set(a[0], 0, a[1]); m.compose(v, q4, sc); im.setMatrixAt(i, m); }); im.frustumCulled = false; scene.add(im); };
  put(crateG, mat(0x9a6a35), crates); put(tireG2, mat(0x1c1c1e), tires2); put(potG, mat(0xa5522e), pots); put(bushG, mat(0x3a7a3a), pots);
}
// ---------------- ambience ----------------
let ambA = null, vendorT = 12, hornT = 7;
function startAmbience() { if (muted) return; try { ambA ||= new Audio('audio/ambient.mp3'); ambA.loop = true; ambA.volume = 0.28; ambA.play().catch(() => { }); } catch (e) { } }
function ambTick(dt) {
  if (muted || cine || sitting) { if (ambA) ambA.volume = sitting ? 0.05 : 0.2; return; } if (ambA) ambA.volume = 0.28;
  vendorT -= dt; hornT -= dt;
  if (vendorT < 0 && !curAudio) { vendorT = rnd(22, 40); const a = new Audio('audio/vendor' + (1 + Math.floor(Math.random() * 4)) + '.mp3'); a.volume = 0.35; a.play().catch(() => { }); }
  if (hornT < 0) { hornT = rnd(6, 14); try { audioCtx ||= new (window.AudioContext || window.webkitAudioContext)(); const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'square'; o.frequency.value = rnd(350, 440); g.gain.value = 0.025; o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + rnd(0.15, 0.3)); } catch (e) { } }
}
// ---------------- cafe ----------------
const CAFE = { x: 300, z: 40 }; let sitting = false, cafeAudio = null;
{
  const g = new THREE.Group(); g.add(bx(40, 0.2, 36, 0xb09068, 0, 0.1, 0));
  for (const sx of [-18, 18]) for (const sz of [-15, 15]) g.add(cyl(0.3, 0.3, 6, 0x5a3a20, sx, 3, sz));
  g.add(bx(40, 0.5, 34, 0xb23a2e, 0, 6.2, 0)); for (let i = -3; i <= 3; i++) g.add(bx(2.4, 0.52, 34.2, 0xf1ead8, i * 5.4, 6.2, 0));
  g.add(bx(16, 3, 0.4, 0x1f3a2e, 0, 8.4, -17));
  for (const [tx, tz] of [[0, 4], [-12, -6], [12, -6], [-12, 8], [12, 8]]) { g.add(cyl(1.3, 1.3, 0.14, 0x6b4a2b, tx, 1.1, tz), cyl(0.14, 0.14, 1.1, 0x3b2a18, tx, 0.55, tz)); for (const a of [0, 1.6, 3.2, 4.7]) g.add(cyl(0.5, 0.5, 0.7, 0x8a5a2b, tx + Math.sin(a) * 2.1, 0.45, tz + Math.cos(a) * 2.1)); }
  g.add(bx(6, 1.6, 2, 0x7a4a24, 0, 1, -14), bx(1.2, 2, 1.2, 0xc8a24a, -5, 2, -14));
  g.position.set(CAFE.x, 0, CAFE.z); g.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } }); scene.add(g);
  mkLabel('قهوة البلد', 'El Balad Cafe', CAFE.x, 13, CAFE.z - 4, 0.9);
}
const LOOKS = () => [pick([0xffffff, 0x3a6ea5, 0xb04a3a, 0x4a8a5a, 0xd9c27a, 0x7a5a9a, 0xe7e1d0, 0xd8d0b0]), pick([0x2c3e66, 0x333333, 0x5a4a3a, 0x8a7a5a]), pick([0xe0b088, 0xc99068, 0xb27a52]), pick([0x1b1b1b, 0x3a2414, 0x6a6a6a])];
function crowd(cx, cz, n, r) {
  for (let i = 0; i < n; i++) { const l = LOOKS(), h = human(l[0], l[1], l[2], l[3]); if (Math.random() < 0.25) h.g.scale.setScalar(0.8); h.g.traverse(q => { if (q.isMesh) q.castShadow = false; }); scene.add(h.g);
    const p0 = cx + rnd(-r, r); peds.push({ h, z: cz + rnd(-r, r), p: p0, lo: p0 - rnd(4, 14), hi: p0 + rnd(4, 14), d: Math.random() < 0.5 ? 1 : -1, sp: rnd(0.8, 1.6), ph: Math.random() * 6 }); }
}
// seated customers + waiter at the cafe
{
  const tabs = [[0, 4], [-12, -6], [12, -6], [-12, 8], [12, 8]]; let n = 0;
  for (const [tx, tz] of tabs) for (const a of [0, 1.6, 3.2, 4.7]) { if (n >= 13 || (tx === 0 && tz === 4 && a === 3.2)) continue; if (Math.random() < 0.25) continue; n++;
    const sx = CAFE.x + tx + Math.sin(a) * 2.1, sz = CAFE.z + tz + Math.cos(a) * 2.1, l = LOOKS(), h = human(l[0], l[1], l[2], l[3]);
    h.lL.rotation.x = h.lR.rotation.x = -1.4; h.g.position.set(sx, -0.3, sz); h.g.rotation.y = Math.atan2(CAFE.x + tx - sx, CAFE.z + tz - sz); scene.add(h.g); }
  // foot-patrol police officers (white uniform + navy beret)
function cop(x, z, range) {
  const h = human(0xf2f2ee, 0x1c2a4a, pick([0xe0b088, 0xc99068, 0xb27a52]), 0x14100c);
  const beret = cyl(0.105, 0.12, 0.055, 0x1c2a4a, 0, 0.245, -0.01, 9); beret.rotation.z = 0.14; h.headP.add(beret);
  const belt = cyl(0.157, 0.162, 0.05, 0x14100c, 0, 0.02, 0, 10); belt.position.y = 0.98; h.g.add(belt);
  h.g.traverse(q => { if (q.isMesh) q.castShadow = true; }); scene.add(h.g);
  peds.push({ h, z, p: x, lo: x - range, hi: x + range, d: 1, sp: 0.9, ph: Math.random() * 6, always: 1 });
}
cop(175, 22, 8); cop(415, -8, 10);
const wl = human(0xffffff, 0x1b1b1b, 0xc99068, 0x1b1b1b); wl.g.add(bx(0.8, 0.06, 0.8, 0xc0c0c0, 0.5, 1.2, 0.4)); wl.g.add(cyl(0.12, 0.12, 0.3, 0xffffff, 0.6, 1.4, 0.4)); scene.add(wl.g);
  peds.push({ h: wl, z: CAFE.z + 1, p: CAFE.x - 14, lo: CAFE.x - 16, hi: CAFE.x + 16, d: 1, sp: 1.3, ph: 0, always: 1 });
  crowd(CAFE.x, CAFE.z + 20, 6, 14);
}
crowd(180, 0, 10, 14); crowd(140, -12, 6, 10); crowd(0, -90, 8, 14); crowd(420, 0, 10, 14); crowd(500, -480, 6, 14); crowd(260, -640, 6, 14); crowd(260, 640, 5, 14); crowd(700, 215, 8, 18); crowd(-935, 250, 6, 12); crowd(-975, 335, 8, 14); crowd(100, 0, 8, 14); crowd(100, 300, 6, 14);
function nearCafe() { return Math.hypot(player.x - CAFE.x, player.z - (CAFE.z + 4)) < 9; }
function sitDown() { sitting = true; camYaw = 0; player.x = CAFE.x; player.z = CAFE.z + 1.4; player.yaw = 0; player.h.lL.rotation.x = player.h.lR.rotation.x = -1.4; player.h.g.position.y = -0.3; toast(t('cafe'), 3500); stopAudio(); }
function standUp() { sitting = false; player.h.g.position.y = 0; player.z += 2.5; }
function carMusic(on) { try { if (!on) { if (cafeAudio) cafeAudio.pause(); return; } if (muted) return; cafeAudio ||= new Audio('audio/cafe.mp3'); cafeAudio.loop = true; cafeAudio.volume = 0.85; cafeAudio.play().catch(() => { }); } catch (e) { } }
// ---------------- cinematic ----------------
let cine = null;
const scarab = new THREE.Group();
{ const gm = new THREE.MeshLambertMaterial({ color: 0xffc83a, emissive: 0x6a4300 }); const body = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), gm); body.scale.set(1.2, 0.7, 1.7); const head = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), gm); head.position.set(0, 0, 1.9);
  scarab.add(body, head); for (const sx of [-1, 1]) for (const z of [-0.8, 0, 0.8]) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 0.18), gm); l.position.set(sx * 1.4, -0.3, z); l.rotation.y = sx * 0.4; scarab.add(l); }
  scarab.add(new THREE.PointLight(0xffd070, 3, 18)); scarab.scale.setScalar(0.5); scarab.position.set(180, 2.6, -4); scarab.visible = false; scene.add(scarab); }
const cmoto = buildVehicle('moto', 0x222222); cmoto.g.visible = false;
const SHOTS = [{ p0: [-900, 70, 520], p1: [-1010, 60, 330], l0: [-1100, 45, 120], l1: [-1100, 45, 100] }, { p0: [40, 10, 560], p1: [40, 14, 260], l0: [0, 45, -100], l1: [0, 50, -100] },
{ p0: [100, 28, 140], p1: [170, 10, 40], l0: [150, 8, 0], l1: [150, 6, -4] }, { p0: [184, 3.4, 9], p1: [181.5, 2.8, 2.5], l0: [180, 2.6, -4], l1: [180, 2.6, -4] },
{ p0: [300, 3, 14], p1: [230, 3, -4], l0: [330, 2, 0], l1: [180, 2, 0] }, { p0: [180, 1.8, 5], p1: [182, 2.2, 2.5], l0: [180, 1.6, -4], l1: [180, 2.2, -4] }];
function nextShot() {
  cine.k++; if (cine.k >= INTRO.length) { endCine(); return; }
  cine.t = 0; cine.dur = 6; cine.ended = false; const l = INTRO[cine.k]; $('cSub').textContent = lang === 'ar' ? l[1] : l[2];
  const a = playAudio('i' + cine.k, () => { cine.ended = true; }); if (a) a.onloadedmetadata = () => { cine.dur = a.duration + 0.4; };
  scarab.visible = cine.k === 3 || cine.k === 4; cmoto.g.visible = cine.k === 4; player.h.g.visible = cine.k === 5;
  if (cine.k === 5) { player.x = 180; player.z = -4; player.yaw = 0; }
}
function runCine(done) { cine = { k: (+Q.get('cs') || 0) - 1, t: 0, dur: 6, ended: false, done }; $('cine').style.display = 'block'; $('hud').style.display = 'none'; nextShot(); }
function endCine() { const d = cine.done; cine = null; stopAudio(); $('cine').style.display = 'none'; $('hud').style.display = 'block'; scarab.visible = false; cmoto.g.visible = false; player.h.g.visible = !player.vehicle; player.x = 150; player.z = -13; camYaw = 0; d && d(); }
$('cSkip').addEventListener('click', () => { if (cine) { cine.k = INTRO.length; endCine(); } });
function cineCam(dt) {
  cine.t += dt; if ((cine.ended && cine.t > 3.2) || cine.t > 22) { nextShot(); if (!cine) return; }
  const S = SHOTS[cine.k], u = clamp(cine.t / cine.dur, 0, 1), e = u * u * (3 - 2 * u), lp = (a, b) => a + (b - a) * e;
  camera.position.set(lp(S.p0[0], S.p1[0]), lp(S.p0[1], S.p1[1]), lp(S.p0[2], S.p1[2])); camera.lookAt(lp(S.l0[0], S.l1[0]), lp(S.l0[1], S.l1[1]), lp(S.l0[2], S.l1[2]));
  scarab.rotation.y += dt * 0.8; scarab.position.y = 2.6 + Math.sin(time * 2) * 0.15;
  if (cine.k === 4) { cmoto.x = 330 - 210 * e; cmoto.z = 4; cmoto.yaw = -PI / 2; place(cmoto); }
}
// ---------------- main loop ----------------
let last = performance.now(), time = 0;
const fpv = new THREE.Vector3();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
  if (window._boats) window._boats.forEach(b => { b.position.y = -0.1 + Math.sin(time + b.userData.ph) * 0.12; });
  if (playing && (!paused || cine)) {
    const inp = cine ? { fx: 0, fy: 0, brake: true } : sitting ? { fx: 0, fy: 0, brake: false } : input();
    if (player.vehicle) { const v = player.vehicle; v.agent = null; driveV(v, dt, inp); player.x = v.x; player.z = v.z; player.yaw = v.yaw; camYaw += angDiff(camYaw, v.yaw) * (1 - Math.exp(-3.5 * dt)); }
    else {
      const sp = 7.5, fw = [Math.sin(camYaw), Math.cos(camYaw)], rt = [-Math.cos(camYaw), Math.sin(camYaw)];
      let dx = fw[0] * inp.fy + rt[0] * inp.fx, dz = fw[1] * inp.fy + rt[1] * inp.fx; const l = Math.hypot(dx, dz);
      if (l > 0.05) { dx /= Math.max(1, l); dz /= Math.max(1, l); const px = player.x, pz = player.z; player.x += dx * sp * dt; player.z += dz * sp * dt; collide(player, 0.7); if (blocked(player.x, player.z)) { player.x = px; player.z = pz; } player.yaw += angDiff(player.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-12 * dt)); player.walk += dt * 10; }
      if (sitting) { player.h.lL.rotation.x = player.h.lR.rotation.x = -1.4; }
      else player.walk *= 0.9;
      poseWalk(player.h, player.walk, 0.62 * Math.min(1, l));
      if (armed) { player.h.aR.rotation.x = -1.25; player.h.elbR.rotation.x = -0.06; }
    }
    if (!cine && wanted > 0) {
      wantedT -= dt; if (wantedT <= 0) wanted = 0;
      for (const pv of vehicles) if (pv.patrol && pv.agent) { pv.agent.mode = 'chase'; pv.agent.target = () => player; pv.agent.speed = 14 + wanted * 3; }
      if (wanted === 0) { for (const pv of vehicles) if (pv.patrol) { const a = randStart(); a.speed = 13; a.mode = 'rand'; setAgent(pv, a); } }
      else { for (const pv of vehicles) { if (!pv.patrol) continue; if (Math.hypot(pv.x - player.x, pv.z - player.z) < 3.2 && (!player.vehicle || Math.abs(player.vehicle.speed) < 6)) { wanted = 0; const fine = Math.min(coins, 20); coins -= fine; toast(t('busted'), 3500); for (const q of vehicles) if (q.patrol) { const a = randStart(); a.speed = 13; a.mode = 'rand'; setAgent(q, a); } break; } } }
    }
    for (const v of vehicles) if (v.agent) stepAgent(v, dt);
    for (const v of vehicles) { const ws = v.wheels; if (!ws || !ws.length) continue; const sp = v.speed; if (sp > 0.05 || sp < -0.05) { const r = sp * dt / 0.38; for (const w of ws) w.rotation.x -= r; } }
    for (const p of peds) { const dd = Math.hypot(p.p - player.x, p.z - player.z); const vis = dd < 230 || p.always; p.h.g.visible = vis; if (!vis) continue;
    if (p.out > 0) { p.out -= dt;
      if (!p.outI) { p.outI = 1; p.h.g.traverse(q => { if (q.isMesh) { q.material = q.material.clone(); q.material.transparent = true; } }); p.h.g.position.set(p.p, 0.25, p.z); p.h.g.rotation.set(0, 0, (p.fd || 1) * PI / 2); }
      if (p.out < 1.2) { const op = clamp(p.out / 1.2, 0, 1); p.h.g.traverse(q => { if (q.isMesh) q.material.opacity = op; }); }
      if (p.out <= 0) { p.outI = 0; p.p = Math.random() < 0.5 ? p.lo : p.hi; p.h.g.traverse(q => { if (q.isMesh) { q.material.opacity = 1; q.material.transparent = false; } }); p.h.g.rotation.set(0, p.d > 0 ? PI / 2 : -PI / 2, 0); p.h.g.position.set(p.p, 0, p.z); }
      continue; }
    if (p.flee > 0) p.flee -= dt; if (p.fall > 0) { p.fall -= dt; p.h.g.position.set(p.p, 0.25, p.z); p.h.g.rotation.set(0, 0, (p.fd || 1) * PI / 2); if (p.fall <= 0) p.h.g.rotation.set(0, p.d > 0 ? PI / 2 : -PI / 2, 0); continue; } p.p += p.d * p.sp * (p.flee > 0 ? 2.3 : 1) * dt; if (p.p > p.hi) p.d = -1; if (p.p < p.lo) p.d = 1; p.ph += dt * 6 * (p.flee > 0 ? 1.8 : 1); poseWalk(p.h, p.ph, 0.5); p.h.g.position.set(p.p, 0, p.z); p.h.g.rotation.y = p.d > 0 ? PI / 2 : -PI / 2; }
    if (!cine) updateMission(dt); ambTick(dt);
  }
  // police lights
  const on = Math.floor(time * 6) % 2;
  for (const v of vehicles) if (v.red) { v.red.material = on ? mat(0xff2222) : mat(0x550000); v.blu.material = on ? mat(0x112266) : mat(0x2244ff); }
  player.h.g.position.set(player.x, 0, player.z); player.h.g.rotation.y = player.yaw;
  // camera
  if (cine) cineCam(dt);
  else if (sitting) { camera.position.set(player.x - 4.5, 4.2, player.z - 5.5); camera.lookAt(player.x, 1.0, player.z + 1.0); }
  else if (!playing) { const a = time * 0.12 + 0.6; camera.position.set(150 + Math.cos(a) * 130, 55, 20 + Math.sin(a) * 130); camera.lookAt(110, 12, 0); }
  else {
    const veh = player.vehicle, dist = veh ? (veh.type === 'micro' ? 13 : veh.type === 'moto' ? 8.5 : 10.5) : (Q.get('cd') ? +Q.get('cd') : 7.5), hh = veh ? 4.6 : (Q.get('ch') ? +Q.get('ch') : 3.4);
    const f = [Math.sin(camYaw), Math.cos(camYaw)]; camera.position.set(player.x - f[0] * dist, hh, player.z - f[1] * dist); camera.lookAt(player.x + f[0] * 4, veh ? 1.6 : 1.6, player.z + f[1] * 4);
  }
  marker.children[1].rotation.z = time; marker.scale.setScalar(1 + Math.sin(time * 3) * 0.05);
  if (playing) {
    const spd = player.vehicle ? Math.abs(player.vehicle.speed) * 3.6 : 0; $('speed').textContent = player.vehicle ? Math.round(spd) + ' ' + t('km') : '';
    if (flash.visible && time - fireT > 0.07) flash.visible = false;
    const onf = !player.vehicle && !sitting, vm = player.vehicle && player.vehicle.type === 'moto';
    $('bBrake').style.display = player.vehicle ? '' : 'none'; $('bHand').style.display = player.vehicle && !vm ? '' : 'none'; $('bHorn').style.display = player.vehicle ? '' : 'none';
    $('bWeap').style.display = onf ? '' : 'none'; $('bFire').style.display = onf && armed ? '' : 'none';
    $('bEnter').textContent = sitting ? t('stand') : player.vehicle ? t('exit') : (nearCafe() && !nearestFree()) ? t('sit') : t('enter');
    if (target) { const dx = target.x - player.x, dz = target.z - player.z, rel = Math.atan2(dx, dz) - camYaw; $('arrow').style.transform = 'rotate(' + (-rel) + 'rad)'; $('dist').textContent = Math.round(Math.hypot(dx, dz)) + ' m'; $('arrowWrap').style.display = 'block'; } else $('arrowWrap').style.display = 'none';
    drawMM(); $('money').textContent = '💰 ' + coins + ' ' + t('money') + (wanted > 0 ? ' ' + '🚨'.repeat(wanted) : '');
  }
  dust.position.set(player.x + Math.sin(time * 0.05) * 12, 0, player.z + Math.cos(time * 0.04) * 12); dust.rotation.y = time * 0.008;
  skyM.position.copy(camera.position); sun.position.set(player.x + 250, 190, player.z + 110); sun.target.position.set(player.x, 0, player.z); if (cine) { sun.position.set(camera.position.x + 250, 190, camera.position.z + 110); sun.target.position.set(camera.position.x, 0, camera.position.z); }
  if (Q.get('dbg')) { let n = 0, c = 0, m = 1e9; for (const p of peds) { if (p.h.g.visible) n++; const d = Math.hypot(p.h.g.position.x - player.x, p.h.g.position.z - player.z); if (d < 60) c++; m = Math.min(m, d); } document.title = 'vis ' + n + ' near60 ' + c + ' min ' + Math.round(m) + ' total ' + peds.length; }
  camera.fov = 62 + (playing && !cine && player.vehicle ? Math.min(10, Math.abs(player.vehicle.speed) * 0.28) : 0); camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
if (Q.get('play') === '1') { startGame(); }
if (Q.get('weap') === '1') setTimeout(() => { if (playing) toggleWeap(); }, 1200);
if (Q.get('kotest') === '1') setTimeout(() => { let best = null, bd = 30; for (const p of peds) { if (!p.h.g.visible) continue; const d = Math.hypot(p.p - player.x, p.z - player.z); if (d < bd) { bd = d; best = p; } } if (best) { best.out = 3; best.outI = 0; } }, 2500);
if (Q.get('sit') === '2') setTimeout(() => { if (playing) { player.x = CAFE.x; player.z = CAFE.z + 6; sitDown(); camYaw = 0; } }, 800);
if (Q.get('sit') === '1') { player.x = CAFE.x; player.z = CAFE.z + 8; }
window.__dbg = { sitDown, runCine, player, vehicles, say, nextLine, get mi() { return mi; } };
