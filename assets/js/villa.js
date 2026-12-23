// Villa Ajdini — 3D model built from the architect's plans (sheets 002 / 003).
// Units: metres. x runs east on the plan sheet, z runs down the sheet.
// Origin = outer corner top-left of the plan. Ground slab top +0.44, first floor +3.69.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { furnish } from './furniture.js?v=16';
import { landscape } from './site.js?v=16';
import { makeCountry } from './country.js?v=16';

export const LV = {
  g: { floor: 0.44, ceil: 3.44 },
  f: { floor: 3.69, ceil: 6.69 },
};

// ---------- plan data (extracted from the PDF vectors) ----------
const WALLS = {
  g: [[8.983,0,10.23,.251],[5.489,0,6.489,.251],[3.819,0,4.991,.251],[.251,0,1.322,.251],[5.092,.251,5.239,.308],[10.23,.501,10.48,.899],[5.092,.516,5.239,3.692],[0,.501,.251,3.692],[10.23,3.396,10.48,4.141],[.251,4.044,.377,4.193],[.585,4.044,3.692,4.193],[5.092,4.193,5.239,5.688],[3.542,4.193,3.692,4.493],[0,4.193,.251,4.74],[3.542,5.291,3.692,5.688],[.124,5.538,.251,5.688],[4.729,5.688,5.239,5.838],[.124,5.688,3.83,5.838],[.124,5.838,3.692,5.939],[.124,5.939,.251,5.964],[0,5.538,.124,5.964],[3.542,5.939,3.692,6.137],[5.092,5.838,5.239,6.837],[0,6.762,.251,6.837],[3.542,6.938,3.692,7.186],[.251,7.186,3.692,7.335],[3.542,7.335,3.692,7.485],[10.23,6.837,10.48,7.586],[0,7.335,.251,7.885],[2.364,7.335,2.514,8.335],[1.397,8.335,2.514,8.484],[3.542,8.283,3.692,9.582],[1.247,8.335,1.397,9.732],[1.397,9.582,3.692,9.732],[10.23,10.08,10.48,10.48],[0,8.882,.251,10.48],[5.092,8.533,5.239,10.728],[8.983,10.728,10.23,10.979],[5.489,10.728,6.489,10.979],[4.89,10.728,4.991,10.979],[.251,10.728,3.894,10.979],
    // small shafts drawn as gaps — closed here
    [.377,4.044,.585,4.193],[5.092,.308,5.239,.516]],
  f: [[5.489,0,10.23,.248],[3.917,0,4.991,.248],[.251,0,1.423,.248],[5.089,.248,5.239,.265],[10.23,.498,10.48,.896],[5.089,.472,5.239,2.287],[3.542,2.287,4.778,2.436],[4.985,2.287,5.239,2.436],[5.089,2.436,5.239,2.693],[3.542,2.436,3.692,2.693],[5.089,3.591,5.239,3.692],[0,.498,.251,3.692],[10.23,3.393,10.48,3.741],[10.092,3.741,10.48,3.891],[5.239,3.741,5.276,3.891],[5.484,3.741,9.884,3.891],[3.542,3.591,3.692,4.041],[10.23,3.891,10.48,4.139],[.251,4.041,3.692,4.19],[3.542,4.19,3.692,4.239],[5.089,4.19,5.239,5.936],[0,4.19,.251,4.738],[3.542,5.037,3.692,5.688],[.124,5.538,.251,5.688],[.124,5.688,3.692,5.936],[.124,5.936,.251,5.962],[0,5.538,.124,5.962],[3.542,5.936,3.692,6.134],[0,6.759,.251,6.834],[3.542,6.935,3.692,7.183],[10.23,6.834,10.354,7.235],[.251,7.183,3.692,7.332],[5.484,7.235,9.884,7.384],[5.239,7.235,5.276,7.384],[10.092,7.235,10.354,7.384],[5.089,7.332,5.239,7.482],[10.354,6.834,10.48,7.583],[10.23,7.384,10.354,7.583],[0,7.332,.251,7.883],[1.247,8.332,2.364,8.482],[1.247,8.482,1.397,9.579],[1.247,9.579,2.364,9.729],[5.089,8.381,5.239,10.403],[10.23,10.077,10.48,10.477],[0,8.879,.251,10.477],[5.089,10.61,5.239,10.725],[5.489,10.725,10.23,10.976],[4.89,10.725,4.991,10.976],[.251,10.725,3.891,10.976],
    [5.276,3.741,5.484,3.891],[9.884,3.741,10.092,3.891],[5.276,7.235,5.484,7.384],[9.884,7.235,10.092,7.384],[4.778,2.287,4.985,2.436],[5.089,10.403,5.239,10.61],[5.089,.265,5.239,.472]],
};
const COLS = {
  g: [[4.991,6.837,5.239,7.335],[0,6.837,.251,7.335],[0,10.48,.251,10.979],[4.991,10.728,5.489,10.979],[10.23,10.48,10.48,10.979],[10.23,6.489,10.93,6.837],[10.23,4.141,10.93,4.493],[10.23,0,10.48,.501],[4.991,0,5.489,.251],[0,0,.251,.501],[4.991,3.692,5.239,4.193],[0,3.692,.251,4.193]],
  f: [[0,0,.251,.498],[0,3.692,.251,4.19],[4.991,0,5.489,.248],[0,6.834,.251,7.332],[4.991,3.692,5.239,4.19],[10.23,0,10.48,.498],[0,10.477,.251,10.976],[4.991,6.834,5.239,7.332],[4.991,10.725,5.489,10.976],[10.23,10.477,10.48,10.976]],
};
// kind: glass | slide (half open) | entry | door (interior, lintel at 2.10)
const OPEN = {
  g: [
    { ax:'x', a:1.322, b:3.819, lo:0, hi:.251, sill:0, head:2.8, kind:'glass' },
    { ax:'x', a:6.489, b:8.983, lo:0, hi:.251, sill:0, head:2.8, kind:'glass' },
    { ax:'x', a:6.489, b:8.983, lo:10.728, hi:10.979, sill:.9, head:2.8, kind:'glass' },
    { ax:'x', a:3.894, b:4.89, lo:10.728, hi:10.979, sill:0, head:2.4, kind:'entry' },
    { ax:'z', a:.899, b:3.396, lo:10.23, hi:10.48, sill:0, head:2.8, kind:'glass' },
    { ax:'z', a:4.493, b:6.489, lo:10.23, hi:10.48, sill:0, head:2.8, kind:'slide' },
    { ax:'z', a:7.586, b:10.08, lo:10.23, hi:10.48, sill:0, head:2.8, kind:'glass' },
    { ax:'z', a:4.74, b:5.538, lo:0, hi:.251, sill:1.2, head:2.8, kind:'glass' },
    { ax:'z', a:5.964, b:6.762, lo:0, hi:.251, sill:1.2, head:2.8, kind:'glass' },
    { ax:'z', a:7.885, b:8.882, lo:0, hi:.251, sill:1.2, head:2.8, kind:'glass' },
    { ax:'x', a:2.514, b:3.542, lo:8.335, hi:8.484, kind:'door' },
    { ax:'x', a:3.83, b:4.729, lo:5.688, hi:5.838, kind:'door' },
    { ax:'z', a:4.493, b:5.291, lo:3.542, hi:3.692, kind:'door' },
    { ax:'z', a:6.137, b:6.938, lo:3.542, hi:3.692, kind:'door' },
    { ax:'z', a:7.335, b:8.533, lo:5.092, hi:5.239, kind:'door' },
    { ax:'z', a:7.485, b:8.283, lo:3.542, hi:3.692, kind:'door' },
  ],
  f: [
    { ax:'x', a:1.423, b:3.917, lo:0, hi:.248, sill:0, head:2.8, kind:'glass' },
    { ax:'x', a:3.891, b:4.89, lo:10.725, hi:10.976, sill:.5, head:2.8, kind:'glass' },
    { ax:'z', a:.896, b:3.393, lo:10.23, hi:10.48, sill:0, head:2.8, kind:'glass' },
    { ax:'z', a:4.49, b:6.486, lo:10.23, hi:10.48, sill:0, head:2.8, kind:'glass' },
    { ax:'z', a:7.583, b:10.077, lo:10.23, hi:10.48, sill:0, head:2.8, kind:'glass' },
    { ax:'z', a:4.738, b:5.538, lo:0, hi:.251, sill:1.2, head:2.8, kind:'glass' },
    { ax:'z', a:5.962, b:6.759, lo:0, hi:.251, sill:1.2, head:2.8, kind:'glass' },
    { ax:'z', a:7.883, b:8.879, lo:0, hi:.251, sill:1.0, head:2.8, kind:'glass' },
    { ax:'z', a:2.693, b:3.591, lo:3.542, hi:3.692, kind:'door' },
    { ax:'z', a:2.693, b:3.591, lo:5.089, hi:5.239, kind:'door' },
    { ax:'z', a:4.239, b:5.037, lo:3.542, hi:3.692, kind:'door' },
    { ax:'z', a:5.936, b:6.834, lo:5.089, hi:5.239, kind:'door' },
    { ax:'z', a:6.134, b:6.935, lo:3.542, hi:3.692, kind:'door' },
    { ax:'z', a:7.482, b:8.381, lo:5.089, hi:5.239, kind:'door' },
  ],
};

// Rooms: name, level, rectangles. First matching rectangle wins, so small rooms come first.
// door: [x, z, lookX, lookZ] — standing just inside the door, looking into the room.
export const ROOMS = [
  { id:'wc', n:'WC e miqve', f:'g', r:[[.251,5.939,3.542,6.938]], door:[3.25,6.54,.8,6.45] },
  { id:'bath-g', n:'Banjo', f:'g', r:[[.251,4.193,3.542,5.688]], door:[3.25,4.89,.9,5.7] },
  { id:'utility', n:'Lavanderia', f:'g', r:[[2.514,7.335,3.542,8.335]] },
  { id:'store', n:'Depo', f:'g', r:[[1.397,8.484,3.542,9.582]] },
  { id:'stair-g', n:'Shkallët', f:'g', r:[[.251,7.335,2.364,10.728]] },
  { id:'bed-g', n:'Dhoma e miqve', f:'g', r:[[.251,.251,4.991,4.044]], door:[4.34,3.75,1.9,.3] },
  { id:'hall', n:'Holli i hyrjes', f:'g', r:[[3.692,4.193,5.092,10.728],[2.364,9.732,3.692,10.728]], door:[4.39,10.35,4.39,5] },
  { id:'living', n:'Ndenja · ngrënia · kuzhina', f:'g', r:[[5.239,.251,10.23,10.728]], door:[5.6,7.93,9.6,4.2] },
  { id:'bath-1', n:'Banjo', f:'f', r:[[.251,4.19,3.542,5.688]], door:[3.25,4.64,.9,5.7] },
  { id:'bath-2', n:'Dushi', f:'f', r:[[.251,5.936,3.542,7.183]], door:[3.25,6.53,.8,6.5] },
  { id:'stair-f', n:'Shkallët', f:'f', r:[[.251,7.332,2.364,10.725]] },
  { id:'bed-1', n:'Dhoma e gjumit 1', f:'f', r:[[.251,.248,3.542,4.041],[3.542,.248,5.089,2.287]], door:[3.25,3.14,2.0,.3] },
  { id:'bed-2', n:'Dhoma e gjumit 2', f:'f', r:[[5.239,.248,10.23,3.741]], door:[5.55,3.14,9.6,1.2] },
  { id:'bed-3', n:'Dhoma e gjumit 3', f:'f', r:[[5.239,3.891,10.23,7.235]], door:[5.55,6.39,9.8,5.4] },
  { id:'bed-4', n:'Dhoma e gjumit 4', f:'f', r:[[5.239,7.384,10.23,10.725]], door:[5.55,7.93,9.8,9.6] },
  { id:'landing', n:'Holli i katit', f:'f', r:[[3.692,2.436,5.089,7.332],[2.364,7.332,5.089,10.725]], door:[4.35,10.1,4.35,3.0] },
];
for (const rm of ROOMS) {
  rm.area = rm.r.reduce((s, q) => s + (q[2] - q[0]) * (q[3] - q[1]), 0);
  const q = rm.r[0]; rm.w = q[2] - q[0]; rm.d = q[3] - q[1];
  rm.cx = (q[0] + q[2]) / 2; rm.cz = (q[1] + q[3]) / 2;
}
export function roomAt(x, z, level) {
  for (const rm of ROOMS) if (rm.f === level)
    for (const q of rm.r) if (x >= q[0] && x <= q[2] && z >= q[1] && z <= q[3]) return rm;
  return null;
}

// Stair: U-shaped, 20 risers from +0.44 to +3.69, winding round the storage core.
const RISE = (3.69 - 0.44) / 20;
function stairTreads() {
  const T = [];
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  let d = (2.364 - 1.247) / 4;
  for (let i = 0; i < 4; i++) T.push(rect(2.364 - (i + 1) * d, 9.732, 2.364 - i * d, 10.728));
  const fan = (box, P, u, v) => {
    const hit = (dx, dz) => {
      const tx = dx > 1e-6 ? (box[2] - P[0]) / dx : dx < -1e-6 ? (box[0] - P[0]) / dx : 1e9;
      const tz = dz > 1e-6 ? (box[3] - P[1]) / dz : dz < -1e-6 ? (box[1] - P[1]) / dz : 1e9;
      const s = Math.min(tx, tz); return [P[0] + dx * s, P[1] + dz * s];
    };
    const far = [P[0] === box[0] ? box[2] : box[0], P[1] === box[1] ? box[3] : box[1]];
    for (let j = 0; j < 3; j++) {
      const t0 = j * Math.PI / 6, t1 = (j + 1) * Math.PI / 6;
      const dir = t => [u[0] * Math.cos(t) + v[0] * Math.sin(t), u[1] * Math.cos(t) + v[1] * Math.sin(t)];
      const pts = [P, hit(...dir(t0))];
      if (t0 < Math.PI / 4 && t1 > Math.PI / 4) pts.push(far);
      pts.push(hit(...dir(t1)));
      T.push(pts);
    }
  };
  fan([.251, 9.732, 1.247, 10.728], [1.247, 9.732], [0, 1], [-1, 0]);
  d = (9.732 - 8.335) / 5;
  for (let i = 0; i < 5; i++) T.push(rect(.251, 9.732 - (i + 1) * d, 1.247, 9.732 - i * d));
  fan([.251, 7.335, 1.247, 8.335], [1.247, 8.335], [-1, 0], [0, -1]);
  d = (2.364 - 1.247) / 4;
  for (let i = 0; i < 4; i++) T.push(rect(1.247 + i * d, 7.335, 1.247 + (i + 1) * d, 8.335));
  return T; // 19 treads
}

// ---------- procedural textures ----------
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function tex(size, metres, draw, seed = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); draw(g, size, rng(seed));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; t.repeat.set(1 / metres, 1 / metres);
  return t;
}
function specks(g, s, r, n, light, dark, a) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < .5 ? light : dark; g.globalAlpha = a * r();
    const w = 1 + r() * 2.5; g.fillRect(r() * s, r() * s, w, w);
  }
  g.globalAlpha = 1;
}
// photo textures (Poly Haven, CC0): colour, normal and AO/roughness/metal packed maps, sized in metres
const TL = new THREE.TextureLoader();
const texCache = {};
function photo(file, metres, srgb) {
  const key = file + '@' + metres;
  if (texCache[key]) return texCache[key];
  const t = TL.load(`assets/tex/${file}.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / metres, 1 / metres); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return (texCache[key] = t);
}
function pbr(id, metres, { normal = 1, ...o } = {}) {
  const arm = photo(id + '_arm', metres);
  return { map: photo(id, metres, true), normalMap: photo(id + '_n', metres), normalScale: new THREE.Vector2(normal, normal), roughnessMap: arm, aoMap: arm, roughness: 1, ...o };
}
function makeTextures() {
  return {
    shutter: tex(256, .6, (g, s, r) => {
      const n = 10, h = s / n;
      for (let i = 0; i < n; i++) {
        const gr = g.createLinearGradient(0, i * h, 0, i * h + h);
        gr.addColorStop(0, '#7a8f68'); gr.addColorStop(.7, '#55684a'); gr.addColorStop(1, '#2f3b29');
        g.fillStyle = gr; g.fillRect(0, i * h, s, h);
      }
      specks(g, s, r, 1500, '#9db08a', '#26301f', .25);
    }, 19),
    // hand-woven rug: broken stripes in faded terracotta, sand and blue-grey, uneven wool
    rug: tex(1024, 3, (g, s, r) => {
      g.fillStyle = '#c9a98a'; g.fillRect(0, 0, s, s);
      const cols = ['#a8573c', '#c7a27e', '#d9c4a3', '#8c4a35', '#7d8788', '#c48a63'];
      let y = 0, k = 0;
      while (y < s) { const h = 8 + Math.floor(r() * r() * 70); g.globalAlpha = .75; g.fillStyle = cols[(k += 1 + Math.floor(r() * 3)) % cols.length]; g.fillRect(0, y, s, h); y += h; }
      for (let i = 0; i < 26000; i++) { g.globalAlpha = .05 + .12 * r(); g.fillStyle = r() < .5 ? '#f0e2c8' : '#4a2a1e'; g.fillRect(r() * s, r() * s, 6 + r() * 26, 1.5); }
      for (let i = 0; i < 60; i++) { const x = r() * s, yy = r() * s, R = 60 + r() * 160, gr = g.createRadialGradient(x, yy, 0, x, yy, R); gr.addColorStop(0, '#e6d3b4'); gr.addColorStop(1, 'rgba(230,211,180,0)'); g.globalAlpha = .16; g.fillStyle = gr; g.fillRect(x - R, yy - R, 2 * R, 2 * R); }
      g.globalAlpha = 1;
    }, 77),
    art: [0, 1, 2, 3].map(i => tex(512, 1, (g, s, r) => painting(i, g, s, r), 101 + i)),
  };
}
// original abstract paintings for the walls, drawn with short semi-transparent brush strokes
function painting(i, g, s, r) {
  const stroke = (x, y, w, h, col, a) => { g.globalAlpha = a; g.fillStyle = col; g.save(); g.translate(x, y); g.rotate((r() - .5) * .5); g.fillRect(-w / 2, -h / 2, w, h); g.restore(); };
  const brush = (x0, y0, x1, y1, cols, n, sz, a = .35) => { for (let k = 0; k < n; k++) stroke(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), sz * (1 + r() * 2), sz * (.3 + r() * .4), cols[k % cols.length], a * (.4 + r() * .6)); };
  const band = (y, amp, f, ph, col, cols) => {
    g.globalAlpha = 1; g.fillStyle = col; g.beginPath(); g.moveTo(0, s);
    for (let x = 0; x <= s; x += 8) g.lineTo(x, y + amp * Math.sin(x / s * f + ph) + amp * .4 * Math.sin(x / s * f * 2.7 + ph * 3));
    g.lineTo(s, s); g.closePath(); g.fill();
    g.save(); g.clip(); brush(0, y - amp, s, s, cols, 900, 10, .25); g.restore();
  };
  if (i === 0) { // hills at dusk, with cypresses
    const sky = g.createLinearGradient(0, 0, 0, s * .55); sky.addColorStop(0, '#e9c79a'); sky.addColorStop(1, '#f3e2c4');
    g.fillStyle = sky; g.fillRect(0, 0, s, s); brush(0, 0, s, s * .5, ['#f6e7cc', '#e2b483', '#efd2a8'], 700, 14, .3);
    band(s * .42, 18, 5, 1, '#a9a27a', ['#b9b088', '#97916b']);
    band(s * .55, 26, 4, 2.4, '#8a8a5c', ['#9b9a6a', '#77794f', '#a39462']);
    band(s * .7, 22, 6, .3, '#c49a5c', ['#d0a868', '#b4864c', '#c9a46e']);
    band(s * .84, 16, 3, 4, '#6f7a4a', ['#7d8858', '#5f6a3e']);
    for (const [x, h] of [[.68, .2], [.72, .26], [.77, .17]]) {
      g.globalAlpha = 1; g.fillStyle = '#2f3a24'; g.beginPath(); g.ellipse(x * s, s * (.66 - h / 2), s * .018, s * h / 2, 0, 0, Math.PI * 2); g.fill();
    }
  } else if (i === 1) { // sea and sky colour field
    g.fillStyle = '#c9d8dc'; g.fillRect(0, 0, s, s * .5); brush(0, 0, s, s * .5, ['#dfe8e8', '#b9cdd3', '#e8e2d2'], 900, 16, .3);
    g.globalAlpha = 1; g.fillStyle = '#2f6377'; g.fillRect(0, s * .5, s, s * .5); brush(0, s * .5, s, s, ['#3b7489', '#24505f', '#4d8798'], 1100, 16, .3);
    g.globalAlpha = .6; g.fillStyle = '#f1e3c6'; g.fillRect(0, s * .485, s, s * .03);
  } else if (i === 2) { // terracotta and ochre blocks
    g.fillStyle = '#efe3cc'; g.fillRect(0, 0, s, s); brush(0, 0, s, s, ['#f4ead6', '#e6d7bb'], 600, 18, .3);
    for (const [x, y, w, h, c, cs] of [[.08, .1, .5, .48, '#b4583a', ['#c0664a', '#9c4a30']], [.62, .1, .3, .3, '#d7a453', ['#e0b267', '#c99442']], [.62, .44, .3, .46, '#6d7d5a', ['#7b8b66', '#5f6e4d']], [.08, .62, .5, .28, '#d9c3a0', ['#e2cfae', '#ccb48e']]]) {
      g.globalAlpha = 1; g.fillStyle = c; g.fillRect(x * s, y * s, w * s, h * s); brush(x * s, y * s, (x + w) * s, (y + h) * s, cs, 350, 12, .35);
    }
  } else { // olive branch
    g.fillStyle = '#f2ece0'; g.fillRect(0, 0, s, s); brush(0, 0, s, s, ['#f7f2e8', '#e9e1d1'], 600, 18, .3);
    g.globalAlpha = 1; g.strokeStyle = '#6b5a45'; g.lineWidth = 4; g.beginPath(); g.moveTo(s * .12, s * .82); g.quadraticCurveTo(s * .5, s * .35, s * .9, s * .22); g.stroke();
    for (let k = 0; k < 22; k++) {
      const t = .08 + k / 24, x = (1 - t) * (1 - t) * .12 + 2 * (1 - t) * t * .5 + t * t * .9, y = (1 - t) * (1 - t) * .82 + 2 * (1 - t) * t * .35 + t * t * .22;
      const side = k % 2 ? 1 : -1, ang = -.7 + side * .9 + (r() - .5) * .3;
      g.fillStyle = ['#7d8c5e', '#93a173', '#66764b'][k % 3]; g.globalAlpha = .9;
      g.save(); g.translate((x + Math.cos(ang) * .035) * s, (y + Math.sin(ang) * .035) * s); g.rotate(ang); g.beginPath(); g.ellipse(0, 0, s * .05, s * .012, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
    for (const [x, y] of [[.42, .5], [.6, .37], [.73, .33]]) { g.globalAlpha = 1; g.fillStyle = '#2e3324'; g.beginPath(); g.ellipse(x * s, y * s + 14, 7, 9, 0, 0, Math.PI * 2); g.fill(); }
  }
  g.globalAlpha = 1;
}

// ---------- materials with a shared "drawing" blend ----------
export const PAPER = ['0.925', '0.910', '0.871']; // #ece8de, already in output (sRGB) space
// shared by the water ripples and pool caustics (seconds; only advances on frames that are drawn anyway)
const TIME = { value: 0 };
// direction towards the sun, for the warm glow in the sky dome (set in makeStage once the HDR is read)
const SUN_DIR = { value: new THREE.Vector3(.6, .45, .6).normalize() };
// late-afternoon warmth along the horizon: the same tint in the sky dome and the haze
// the sky's alpha: 0 tells the output pass (still frames) not to tone-map it; on frames drawn straight to
// the canvas it must be 1, or the page's pale background shines through and the sky turns white
const SKY_SOLID = { value: 1 };
const WARM = [1.06, .99, .92];
const warmBand = y => .85 * (1 - THREE.MathUtils.smoothstep(y, -.05, .35));
// pool water surface and basin (site.js: DROP = 0, water line at -0.16, pool x 24..29, z -1..11)
const RIPPLE_GLSL = `
  float rH(vec2 p, float t) {
    return .5 * sin(dot(p, vec2(1.9, .7)) + t * 1.3) + .35 * sin(dot(p, vec2(-.8, 2.6)) + t * 1.7)
         + .22 * sin(dot(p, vec2(3.7, -2.9)) + t * 2.3) + .14 * sin(dot(p, vec2(-5.3, -4.1)) + t * 2.9)
         + .08 * sin(dot(p, vec2(8.9, 6.2)) + t * 3.7);
  }
  float caus(vec2 p, float t) {
    vec2 q = p * 1.6; float c = 0.;
    for (int i = 0; i < 3; i++) {
      q += vec2(sin(q.y * 1.7 + t * .6), cos(q.x * 1.3 - t * .5)) * .45;
      c += 1.0 / (1.0 + 16.0 * abs(sin(q.x) + sin(q.y)));
      q *= 1.55;
    }
    return c;
  }`;
// ---------- light calculated beforehand (Blender Cycles): sky light and sun bouncing from surface to surface ----------
// gi.webp holds it for the big surfaces (aLM = place in that picture); a grid of probes, six directions each,
// holds it for everything else in and around the house. The sun itself and its shadow stay live.
export const GI = {
  uGI: { value: 0 }, uLM: { value: null }, uPR: { value: null }, uG0: { value: new THREE.Vector3() },
  uGD: { value: new THREE.Vector3(1, 1, 1) }, uGS: { value: 1 },
};
{ const t = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); t.needsUpdate = true; GI.uPR.value = t; const l = new THREE.DataTexture(new Uint8Array(4), 1, 1); l.needsUpdate = true; GI.uLM.value = l; }
function addGI(s) {
  Object.assign(s.uniforms, GI);
  s.vertexShader = 'attribute vec2 aLM; varying vec2 vLM; varying vec3 vGP;\n' + s.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n vLM = aLM; vGP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  s.fragmentShader = `varying vec2 vLM; varying vec3 vGP; uniform float uGI, uGS; uniform sampler2D uLM; uniform mediump sampler3D uPR; uniform vec3 uG0, uGD;
    vec3 giSide(vec3 g, float side) { vec3 c = texture(uPR, vec3(g.xy / uGD.xy, (clamp(g.z, .5, uGD.z - .5) + side * uGD.z) / (uGD.z * 6.))).rgb; return c * c; }
  ` + s.fragmentShader.replace('#include <lights_fragment_maps>', `
    #if defined( RE_IndirectDiffuse ) && defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
    {
      vec3 gd = min(vGP - uG0, uG0 + (uGD - 1.) * uGS - vGP);
      float gw = uGI * smoothstep(0., .5, min(gd.x, min(gd.y + .2, gd.z)));
      // the sky lookups are the dear part of this shader: only where the calculated light does not reach
      if (gw < 1.) iblIrradiance += getIBLIrradiance(geometryNormal);
      if (gw < 1. || material.roughness < .7) radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness);
      if (gw > 0.) {
        vec3 nG = inverseTransformDirection(nonPerturbedNormal, viewMatrix), nW = inverseTransformDirection(normal, viewMatrix);
        vec3 g = (vGP + nG * .22 - uG0) / uGS + .5;
        vec3 sx = giSide(g, nW.x > 0. ? 0. : 1.), sy = giSide(g, nW.y > 0. ? 2. : 3.), sz = giSide(g, nW.z > 0. ? 4. : 5.);
        vec3 E = sx * nW.x * nW.x + sy * nW.y * nW.y + sz * nW.z * nW.z;
        const vec3 lw = vec3(.3, .6, .1);
        if (vLM.x > 0.) {
          vec3 lm = texture2D(uLM, vLM).rgb; lm *= lm;
          // bumps catch the light from its main direction, as they would in the room
          E = lm * clamp(dot(E, lw) / max(dot(sx * nG.x * nG.x + sy * nG.y * nG.y + sz * nG.z * nG.z, lw), 1e-3), .55, 1.6);
        }
        E *= PI;
        // reflections of the sky fade where little sky light arrives; there, things reflect the room's own light
        float open = material.roughness < .7 ? clamp(dot(E, lw) / 1.4, 0., 1.) : 0.;
        irradiance = mix(irradiance, E, gw); iblIrradiance *= 1. - gw;
        radiance = mix(radiance, mix(E / PI, radiance, open), gw);
      }
    }
    #else
    #include <lights_fragment_maps>
    #endif`);
}
function makeMaterials(SK) {
  const T = makeTextures();
  // ochre: tint plaster only on the building's outer faces (x=0, x=10.48, z=0, z=10.98)
  const patch = (m, ochre = false) => {
    m.onBeforeCompile = s => {
      s.uniforms.uSketch = SK;
      let fs = 'uniform float uSketch;\n' + s.fragmentShader.replace('#include <dithering_fragment>',
        `#include <dithering_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(${PAPER.join(',')}), uSketch);` +
        // alpha 1 marks "tone-map me" for the output pass (the sky dome writes 0); see makeStage
        (m.transparent ? '' : '\n gl_FragColor.a = 1.0;'));
      if (ochre) {
        s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        // lime plaster: the photo's trowel marks and mottling, plain lime wash inside, warm ochre outside,
        // with weathering outside: damp at the base, soft blotches, faint streaks under the cornice and the band
        fs = 'varying vec3 vWP;\n' + fs.replace('#include <map_fragment>',
          `vec3 rel = texture2D(map, vMapUv).rgb / vec3(.2604, .1888, .0745);
           float ext = clamp(step(vWP.x, .01) + step(10.47, vWP.x) + step(vWP.z, .01) + step(10.965, vWP.z), 0., 1.);
           float lum = dot(rel, vec3(.299, .587, .114));
           vec3 inside = vec3(mix(1.0, lum, .18));
           vec3 outside = pow(max(rel, vec3(0.)), vec3(.8)) * vec3(.94, .63, .36);
           float along = vWP.x + vWP.z;
           float blot = sin(along * 1.3 + vWP.y * .7) * sin(along * .37 - vWP.y * 1.9 + 1.7);
           outside *= 1.06 + .07 * blot;
           outside *= 1.0 - .2 * (1.0 - smoothstep(.44, 1.25, vWP.y));
           float d1 = 6.52 - vWP.y, d2 = 3.38 - vWP.y;
           float fade = max(step(0., d1) * (1. - smoothstep(0., 1.6, d1)), step(0., d2) * (1. - smoothstep(0., 1.1, d2)));
           float col = fract(sin(floor(along * 11.0) * 91.7) * 43758.5) * (.6 + .4 * sin(along * 47.0));
           outside *= 1.0 - fade * (.05 + .1 * smoothstep(.55, 1.0, col));
           diffuseColor.rgb *= mix(inside, outside, ext);`);
      }
      s.fragmentShader = fs;
      if (m.isMeshStandardMaterial && !m.userData.outdoor) addGI(s);
    };
    return m;
  };
  const std = o => patch(new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, ...o }));
  // extra shader code on top of patch(): fn(shader) runs after the drawing blend is added
  // (each gets its own program cache key: three tells shaders apart by the callback's source text, which is shared)
  const more = (m, key, fn) => { m.userData.outdoor = true; const base = m.onBeforeCompile; m.onBeforeCompile = s => { base(s); fn(s); }; m.customProgramCacheKey = () => key; return m; };
  const worldPos = s => {
    s.vertexShader = 'varying vec3 vWPos;\n' + s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = 'varying vec3 vWPos;\nuniform float uTime;\n' + RIPPLE_GLSL + '\n' + s.fragmentShader;
    s.uniforms.uTime = TIME;
  };
  // water: rippling surface, sky reflection strong at grazing angles and clear looking straight down
  const water = more(patch(new THREE.MeshStandardMaterial({ color: '#1f8fae', roughness: .04, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 1.5 })), 'water', s => {
    worldPos(s);
    s.fragmentShader = s.fragmentShader
      .replace('#include <normal_fragment_maps>', `
        { vec2 p = vWPos.xz * 1.3; float e = .04, t = uTime;
          float h0 = rH(p, t), hx = rH(p + vec2(e, 0.), t), hz = rH(p + vec2(0., e), t);
          vec3 nW = normalize(vec3(-(hx - h0) / e * .045, 1.0, -(hz - h0) / e * .045));
          normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz); }`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        { float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 4.0);
          gl_FragColor.a = mix(.42, .96, fr); }`);
  });
  // pool basin: deeper water tints the tiles bluer, and the rippling surface throws light patterns on them
  const poolTile = more(std(pbr('marble_mosaic_tiles', .9, { color: '#9ad6e6', roughness: .6 })), 'poolTile', s => {
    worldPos(s);
    s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        float under = step(vWPos.y, -.16);
        float dep = clamp((-.16 - vWPos.y) / 2.2, 0., 1.);
        diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(.62, .86, .93), vec3(.32, .66, .82), dep), under);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += under * vec3(.85, 1.0, .95) * .25 * (1.0 - .5 * dep) * pow(caus(vWPos.xz + vec2(vWPos.y * .3), uTime), 1.6);`);
  });
  // cut-out leaf photos (ambientCG, CC0): colour + mask, lit from both sides
  const leafTex = (n, srgb) => { const t = TL.load(`assets/tex/garden/${n}.jpg`); t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const leafy = (n, o) => more(std({ map: leafTex(n, true), alphaMap: leafTex(n + '_a'), alphaTest: .45, side: THREE.DoubleSide, roughness: .75, ...o }), 'leafy', () => {});
  // plants and soil have no glossy sheen at low angles: without this they turn white towards the sun
  const matte = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor *= .3; material.specularF90 = .15;'); };
  // whole twigs on cards: shaded as one crown (no dark back faces), darker inside, sunlight glowing through
  // when you look towards the sun, and a slow breeze. sway: metres
  const twigs = leafTex('foliage', true), twigsA = leafTex('foliage_a');
  const foliage = (key, o, sway) => more(std({ map: twigs, alphaMap: twigsA, alphaTest: .42, side: THREE.DoubleSide, roughness: .7, ...o }), 'foliage-' + key, s => {
    matte(s);
    s.uniforms.uTime = TIME; s.uniforms.uSun = SUN_DIR;
    s.vertexShader = 'uniform float uTime; varying vec2 vFol;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vFol = vec2(length(normal), sin(position.x * 1.9 + position.y * 2.7) * sin(position.z * 2.3 - position.y * 1.1));
      { float tip = fract(uv.y * 2.0), g = sin(uTime * .9 + position.x * .22 + position.z * .17) * .6 + .5;
        transformed.x += ${sway.toFixed(3)} * (g + tip * 1.4 * sin(uTime * 2.7 + position.x * 3.1 + position.y * 2.3));
        transformed.z += ${sway.toFixed(3)} * (.4 * g + tip * 1.2 * sin(uTime * 2.2 + position.z * 3.7 + position.y * 1.9)); }`);
    s.fragmentShader = 'uniform vec3 uSun; varying vec2 vFol;\n' + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= vFol.x * vFol.x * (1.0 + .22 * vFol.y);')
      // small twigs in the distance would thin out as the mask blurs: keep their coverage
      .replace('#include <alphatest_fragment>', `{ vec2 dx = dFdx(vMapUv * 1024.), dy = dFdy(vMapUv * 1024.);
        diffuseColor.a *= 1.0 + .2 * max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))); }\n#include <alphatest_fragment>`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', `{ float through = pow(max(dot(-normalize(vViewPosition), normalize((viewMatrix * vec4(uSun, 0.)).xyz)), 0.), 3.);
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.15, 1.05, .45) * through * .55; }`);
  });
  // the lawn round the viewer (garden.js): each tuft finds its place on the ground in the vertex shader
  const grassBlades = ({ mask, centre, plot, SIDE }) => more(std({ color: '#ffffff', side: THREE.DoubleSide, roughness: .85 }), 'blades', s => {
    matte(s);
    Object.assign(s.uniforms, { uTime: TIME, uMask: { value: mask }, uC: centre });
    s.vertexShader = 'attribute vec4 aOff; uniform float uTime; uniform sampler2D uMask; uniform vec2 uC; varying vec3 vBl;\n' + s.vertexShader.replace('#include <begin_vertex>', `
      vec2 at = mod(aOff.xy - uC, ${SIDE.toFixed(1)}) - ${(SIDE / 2).toFixed(1)} + uC;
      vec2 mUv = (at - vec2(${plot.x0.toFixed(1)}, ${plot.z0.toFixed(1)})) / vec2(${(plot.x1 - plot.x0).toFixed(1)}, ${(plot.z1 - plot.z0).toFixed(1)});
      float on = step(.6, textureLod(uMask, mUv, 0.).r) * step(0., min(mUv.x, mUv.y)) * step(max(mUv.x, mUv.y), 1.);
      float patchy = .5 + .5 * sin(at.x * .9 + 1.7 * sin(at.y * .53)) * sin(at.y * .8 + 1.3 * sin(at.x * .41));
      float sz = on * aOff.w * (.75 + .5 * patchy) * (1. - smoothstep(${(SIDE * .36).toFixed(2)}, ${(SIDE * .5).toFixed(2)}, distance(at, uC)));
      float ca = cos(aOff.z), sa = sin(aOff.z);
      vec3 transformed = vec3(position.x * ca - position.z * sa, position.y, position.x * sa + position.z * ca) * vec3(mix(.6, 1., sz), sz, mix(.6, 1., sz)) * step(.05, sz);
      transformed.xz += uv.y * uv.y * .018 * vec2(sin(uTime * 1.8 + at.x * .9 + at.y * .5), cos(uTime * 1.5 + at.y * .8));
      float gx = at.x - 36., gk = clamp(gx / 10., 0., 1.);
      transformed += vec3(at.x, gx > 0. ? -gx * .1 + gk * (.35 * sin(at.y * .11) + .25 * sin(at.x * .09 + 1.) - .25) : 0., at.y);
      vBl = vec3(uv.y, patchy, fract(aOff.z * 7.3 + uv.x * 3.1));`);
    s.fragmentShader = 'varying vec3 vBl;\n' + s.fragmentShader
      .replace('#include <map_fragment>', 'diffuseColor.rgb = vec3(.112, .15, .042) * mix(.6, 1.45, vBl.x) * mix(.85, 1.2, vBl.z) * mix(vec3(1.12, 1.0, .85), vec3(.88, 1.02, .9), vBl.y);')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  });
  return {
    _grassBlades: grassBlades,
    cyLeaf: foliage('cy', { color: '#80895a', roughness: 1, envMapIntensity: .55 }, .012),
    cyCore: std({ color: '#26331d', roughness: 1 }),
    olLeaf: foliage('ol', { color: '#b9c0a0', roughness: .9, envMapIntensity: .7 }, .035),
    lavLeaf: leafy('grassblade', { color: '#a8b8a0' }),
    lavFlower: leafy('grassblade', { color: '#8f6ad8', map: null, emissive: '#2c1a52', alphaTest: .3 }),
    barkT: std({ map: photo('garden/bark', 1, true), normalMap: photo('garden/bark_n', 1), normalScale: new THREE.Vector2(1.2, 1.2), roughness: .95, color: '#b4aa9c' }),
    // smooth lime stucco: colour only, with the photo's fine bumps and roughness
    // hand-troweled Tuscan lime plaster (Poly Haven yellow_plaster, CC0); colour handled in the shader above
    plaster: patch(new THREE.MeshStandardMaterial({ ...pbr('yellow_plaster', 2.2, { normal: .9 }), aoMap: null, color: '#f3ede2' }), true),
    // pale carved stone for window surrounds, sills, the floor band and the cornice
    trim: std(pbr('marble_01', 1.4, { color: '#f0e5cf', roughness: .75, normal: .8 })),
    ceil: std({ normalMap: photo('white_plaster_02_n', 2.5), normalScale: new THREE.Vector2(.25, .25), roughness: .95, color: '#eae5da' }),
    shutter: std({ map: T.shutter, roughness: .7 }),
    iron: std({ color: '#2a2522', roughness: .45, metalness: .6 }),
    rcap: std({ color: '#9a4428', roughness: .7 }),
    fan: std({ color: '#86a2ad', roughness: .15, metalness: .3 }),
    // furniture
    fabric: std(pbr('rough_linen', .7, { color: '#d9ccb6' })),
    fabric2: std(pbr('rough_linen', .7, { color: '#ece4d4' })),
    linen: std(pbr('rough_linen', .5, { color: '#fbf8f2', normal: .5 })),
    duvet: std(pbr('rough_linen', .6, { color: '#e6d6ba' })),
    throw: std(pbr('rough_linen', .4, { color: '#b5583a' })),
    oak: std(pbr('oak_veneer_01', 1.2, { color: new THREE.Color(0.98, 1.12, 1.45), roughness: .7 })),
    walnut: std(pbr('oak_veneer_01', 1.2, { color: new THREE.Color(0.36, 0.33, 0.38), roughness: .6 })),
    cab: std({ color: '#efe8da', roughness: .6 }),
    cabK: std({ color: '#a9b496', roughness: .6 }),
    brass: std({ color: '#b9913f', roughness: .35, metalness: .75 }),
    shade: std({ color: '#f4ead6', emissive: '#8a6a3c', roughness: 1 }),
    ceramic: std({ color: '#fbfaf7', roughness: .15 }),
    chrome: std({ color: '#cfd4d7', roughness: .2, metalness: .9 }),
    black: std({ color: '#1e1e20', roughness: .35 }),
    mirror: std({ color: '#cbd6dc', roughness: .04, metalness: .95 }),
    // sheer linen curtains and the paintings on the walls
    curtain: std({ ...pbr('rough_linen', .5, { color: '#f6f1e7', normal: .6 }), side: THREE.DoubleSide }),
    ...Object.fromEntries(T.art.map((t, i) => ['art' + i, std({ map: t, roughness: .85 })])),
    rug: std({ ...pbr('rough_linen', .35, { color: '#ffffff' }), map: T.rug }),
    orange: std({ color: '#d9761f', roughness: .55 }),
    basket: std(pbr('rough_linen', .18, { color: '#b08a5c', normal: 2 })),
    rug2: std(pbr('rough_linen', .35, { color: '#d8c6a2' })),
    plant: std({ color: '#587540' }),
    pot: std({ color: '#b5643f' }),
    soil: std({ color: '#3b2c20' }),
    // garden
    deck: std(pbr('wood_floor_deck', 2.2, { color: '#f4ebe0' })),
    tile: poolTile,
    water,
    lavender: std({ color: '#8a72b8' }),
    olive: std({ color: '#8b9a72' }),
    canvas: std({ color: '#f3eee4', side: THREE.DoubleSide }),
    // cut-stone blocks with real joints (Poly Haven medieval_blocks_05, CC0) for the corners, pilasters and base
    stone: std(pbr('medieval_blocks_05', 2.9, { color: '#f7eedc' })),
    plinth: std(pbr('medieval_blocks_05', 2.3, { color: '#ddcdb0' })),
    // decor: terracotta pots, lemon trees, bougainvillea, wall lanterns
    potT: std({ color: '#b9643c', roughness: .85, normalMap: photo('yellow_plaster_n', .6), normalScale: new THREE.Vector2(.6, .6) }),
    lemon: std({ color: '#f0c72c', roughness: .45 }),
    lemLeaf: foliage('lem', { color: '#a9b98a', roughness: .75, envMapIntensity: .7 }, .012),
    bougFlower: foliage('boug', { color: '#e6a3c8', roughness: .9 }, .012),
    lampGlass: std({ color: '#fff4dc', emissive: '#ffcf8a', emissiveIntensity: .45, roughness: .25 }),
    trav: std(pbr('marble_01', 2.4, { color: new THREE.Color(1.22, 1.42, 2.0), roughness: .5 })),
    wood: std(pbr('wood_floor', 2, { color: new THREE.Color(1.15, 1.4, 1.75), roughness: .65 })),
    roof: std(pbr('clay_roof_tiles_02', 2.4, { side: THREE.DoubleSide })),
    // soft patches of drier and lusher grass, so the lawn isn't one repeated photo
    grass: more(std(pbr('leafy_grass', 3.5, { color: '#a9c47a' })), 'lawn', s => {
      matte(s);
      s.vertexShader = 'varying vec2 vGr;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGr = position.xz;');
      s.fragmentShader = 'varying vec2 vGr;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { float a = .5 + .5 * sin(vGr.x * .9 + 1.7 * sin(vGr.y * .53)) * sin(vGr.y * .8 + 1.3 * sin(vGr.x * .41));
          float b = .5 + .5 * sin(vGr.x * .17 + 2. * sin(vGr.y * .11)) * sin(vGr.y * .21 + sin(vGr.x * .13));
          diffuseColor.rgb *= mix(vec3(1.1, 1.0, .84), vec3(.88, 1.02, .9), a) * mix(vec3(1.12, 1.02, .86), vec3(.92, 1.0, .95), b); }`);
    }),
    paving: std(pbr('marble_01', 3, { color: '#f2e9da' })),
    frame: std({ color: '#3a322b', roughness: .5, metalness: .3 }),
    door: std(pbr('oak_veneer_01', 1.4, { color: '#a4724a', roughness: .7 })),
    leaf: std({ color: '#5f7044', roughness: .9 }),
    bark: std({ color: '#6b5038' }),
    glass: patch(new THREE.MeshStandardMaterial({ color: '#b8ccd4', roughness: .02, metalness: 0, transparent: true, opacity: .2, depthWrite: false, envMapIntensity: 2 })),
    cap: new THREE.MeshBasicMaterial({ color: '#1b1a17' }),
    _patch: patch, // lets loaded models fade to paper with the drawing too
  };
}

// ---------- geometry helpers ----------
function worldUV(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), nz = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (nx > .5) { uv[i * 2] = z; uv[i * 2 + 1] = y; }
    else if (nz > .5) { uv[i * 2] = x; uv[i * 2 + 1] = y; }
    else { uv[i * 2] = x; uv[i * 2 + 1] = z; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
function box(x0, y0, z0, x1, y1, z1) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return worldUV(g);
}
function shapeOf(pts) { const s = new THREE.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); return s; }
function prism(pts, y0, y1, holes = []) {
  // a hole must wind the opposite way to its outline, or its side faces end up facing inwards
  const cw = p => THREE.ShapeUtils.isClockWise(p.map(([x, z]) => new THREE.Vector2(x, -z)));
  const s = shapeOf(pts); for (const h of holes) s.holes.push(shapeOf(cw(h) === cw(pts) ? [...h].reverse() : h));
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
  return worldUV(g);
}
function flat(pts, y, holes = []) {
  const s = shapeOf(pts); for (const h of holes) s.holes.push(shapeOf(h));
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  return worldUV(g);
}
const R4 = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

// ---------- the builder ----------
export function buildVilla() {
  const SK = { value: 0 };
  const M = makeMaterials(SK);
  const EDGE = new THREE.LineBasicMaterial({ color: '#1b1a17', transparent: true, opacity: .9 });
  const root = new THREE.Group();
  const groups = {};
  for (const k of ['site', 'ground', 'caps', 'first', 'roof']) { groups[k] = new THREE.Group(); groups[k].name = k; root.add(groups[k]); }
  const bins = new Map();
  const colliders = [];
  const doorSpecs = [];
  let giReady = false, giWant = 1;
  const put = (grp, mat, geo, walk = false) => {
    const key = grp + '|' + mat + (walk ? '|w' : '');
    if (!bins.has(key)) bins.set(key, []);
    bins.get(key).push(geo.index ? geo.toNonIndexed() : geo);
  };
  const solid = (grp, mat, x0, y0, z0, x1, y1, z1, collide = true) => {
    put(grp, mat, box(x0, y0, z0, x1, y1, z1));
    if (collide) colliders.push({ x0, x1, z0, z1, y0, y1 });
  };

  for (const L of ['g', 'f']) {
    const { floor, ceil } = LV[L];
    const grp = L === 'g' ? 'ground' : 'first';
    for (const [x0, z0, x1, z1] of WALLS[L]) {
      // first-floor walls around the stair well are 1 m parapets
      const parapet = L === 'f' && x1 <= 2.37 && z0 >= 8.3 && z1 <= 9.75;
      solid(grp, 'plaster', x0, floor, z0, x1, parapet ? floor + 1 : ceil, z1);
      if (L === 'g') put('caps', 'cap', flat(R4(x0, z0, x1, z1), ceil + .004));
    }
    for (const [x0, z0, x1, z1] of COLS[L]) {
      const proud = x1 > 10.6; // stone pilasters framing the south bay
      if (L === 'g') {
        solid('ground', 'stone', x0, 0, z0, x1, ceil, z1);
        put('caps', 'cap', flat(R4(x0, z0, x1, z1), ceil + .004));
        if (proud) solid('first', 'stone', x0, ceil, z0, x1, 7.3, z1);
      } else solid('first', 'stone', x0, floor, z0, x1, ceil, z1);
    }
    for (const o of OPEN[L]) {
      const fp = o.ax === 'x' ? [o.a, o.lo, o.b, o.hi] : [o.lo, o.a, o.hi, o.b];
      const [x0, z0, x1, z1] = fp;
      if (o.kind === 'door') { solid(grp, 'plaster', x0, floor + 2.1, z0, x1, ceil, z1, false); continue; }
      const yS = floor + o.sill, yH = floor + o.head;
      if (o.sill > 0) solid(grp, 'plaster', x0, floor, z0, x1, yS, z1);
      if (o.head < 3) solid(grp, 'plaster', x0, yH, z0, x1, ceil, z1, false);
      const mid = (o.lo + o.hi) / 2, len = o.b - o.a;
      // helper: box along the opening axis between s0..s1, across mid±t/2
      const along = (mat, s0, s1, y0, y1, t, collide = false) => o.ax === 'x'
        ? solid(grp, mat, s0, y0, mid - t / 2, s1, y1, mid + t / 2, collide)
        : solid(grp, mat, mid - t / 2, y0, s0, mid + t / 2, y1, s1, collide);
      if (o.kind === 'entry') {
        // front door: a separate hinged leaf that opens as you approach (see doorSpecs below). Hinged on the
        // living-room side: open, it rests along that wall, clear of the way to the stairs
        if (o.ax === 'x') doorSpecs.push({ grp, hx: o.b - .05, hz: mid, w: len - .1, y0: floor, y1: yH - .06, t: .05 });
        along('frame', o.a, o.a + .05, floor, yH, .1); along('frame', o.b - .05, o.b, floor, yH, .1);
        along('frame', o.a, o.b, yH - .06, yH, .1);
        continue;
      }
      const f = .06;
      along('frame', o.a, o.a + f, yS, yH, .08); along('frame', o.b - f, o.b, yS, yH, .08);
      along('frame', o.a, o.b, yH - f, yH, .08); along('frame', o.a, o.b, yS, yS + f, .08);
      if (o.kind === 'slide') {
        const m = (o.a + o.b) / 2;
        along('frame', m - f / 2, m + f / 2, yS, yH, .08);
        along('glass', o.a, m, yS, yH, .02, true);
      } else {
        if (len > 1.4) along('frame', (o.a + o.b) / 2 - f / 2, (o.a + o.b) / 2 + f / 2, yS, yH, .08);
        along('glass', o.a, o.b, yS, yH, .02, true);
      }
      // floor-length glass gets sheer linen curtains, drawn back to both sides, on a slim iron rod
      if (o.sill === 0) {
        const inward = o.lo < 1 ? 1 : -1, wallFace = o.lo < 1 ? o.hi : o.lo;
        const c = wallFace + inward * .09;
        const panel = (s0, s1) => {
          const w = s1 - s0, n = Math.max(8, Math.round(w / .02));
          const g = new THREE.PlaneGeometry(w, yH + .02 - (floor + .02), n, 1);
          const p = g.attributes.position;
          for (let k = 0; k < p.count; k++) p.setZ(k, .03 * Math.sin((p.getX(k) + w / 2) / w * Math.PI * 2 * Math.round(w / .13)));
          g.computeVertexNormals();
          if (o.ax === 'z') g.rotateY(Math.PI / 2);
          const sm = (s0 + s1) / 2, ym = (yH + .02 + floor + .02) / 2;
          g.translate(o.ax === 'x' ? sm : c, ym, o.ax === 'x' ? c : sm);
          put(grp, 'curtain', worldUV(g));
        };
        panel(o.a - .16, o.a + .34); panel(o.b - .34, o.b + .16);
        const rodY = yH + .07;
        o.ax === 'x' ? solid(grp, 'iron', o.a - .25, rodY, c - .012, o.b + .25, rodY + .024, c + .012, false)
          : solid(grp, 'iron', c - .012, rodY, o.a - .25, c + .012, rodY + .024, o.b + .25, false);
      }
    }
  }
  // ---------- Tuscan exterior: surrounds, sills, shutters, iron balconies ----------
  for (const L of ['g', 'f']) {
    const { floor } = LV[L];
    const grp = L === 'g' ? 'ground' : 'first';
    const ext = OPEN[L].filter(o => o.kind !== 'door').map(o => {
      // which facade, and which way is "out"
      const out = o.ax === 'x' ? { face: o.lo < 1 ? o.lo : o.hi, dir: o.lo < 1 ? -1 : 1 } : { face: o.lo < 1 ? o.lo : o.hi, dir: o.lo < 1 ? -1 : 1 };
      return { o, ...out, key: o.ax + (out.dir) };
    });
    // a box on the facade: s along the wall, d outwards from the face
    const fbox = (e, mat, s0, s1, y0, y1, d0, d1) => {
      const { o, face, dir } = e;
      const p0 = face + dir * d0, p1 = face + dir * d1, lo = Math.min(p0, p1), hi = Math.max(p0, p1);
      put(grp, mat, o.ax === 'x' ? box(s0, y0, lo, s1, y1, hi) : box(lo, y0, s0, hi, y1, s1));
    };
    // what already sits on each facade (openings + stone corners), so shutters never overlap
    const busy = {};
    for (const e of ext) (busy[e.key] ||= []).push([e.o.a - .14, e.o.b + .14]);
    for (const [x0, z0, x1, z1] of COLS[L]) {
      if (z0 < .3) (busy['x-1'] ||= []).push([x0, x1]);
      if (z1 > 10.7) (busy['x1'] ||= []).push([x0, x1]);
      if (x0 < .05) (busy['z-1'] ||= []).push([z0, z1]);
      if (x1 > 10.4) (busy['z1'] ||= []).push([z0 - .05, z1 + .05]);
    }
    const free = (k, a, b) => a > .3 && b < (k[0] === 'x' ? 10.2 : 10.7) && !(busy[k] || []).some(([p, q]) => a < q && b > p);

    for (const e of ext) {
      const { o } = e;
      if (o.kind === 'entry') continue; // the arched portal handles the front door
      const yS = floor + o.sill, yH = floor + o.head, len = o.b - o.a;
      const inBay = o.ax === 'z' && o.lo > 10 && o.a > 4 && o.b < 6.7; // framed by the stone bay already
      if (!inBay) {
        fbox(e, 'trim', o.a - .12, o.a, yS - (o.sill ? .06 : 0), yH + .12, 0, .045);
        fbox(e, 'trim', o.b, o.b + .12, yS - (o.sill ? .06 : 0), yH + .12, 0, .045);
        fbox(e, 'trim', o.a - .16, o.b + .16, yH + .02, yH + .16, 0, .07);
      }
      if (o.sill > 0) fbox(e, 'trim', o.a - .16, o.b + .16, yS - .07, yS, 0, .09);
      // folding-back shutters each side
      if (!inBay) {
        const w = Math.min(len / 2, .62);
        const L1 = [o.a - .14 - w, o.a - .14], R1 = [o.b + .14, o.b + .14 + w];
        for (const [a, b] of [L1, R1]) {
          if (!free(e.key, a, b)) continue;
          fbox(e, 'shutter', a, b, yS, yH, .05, .09);
          busy[e.key].push([a, b]);
        }
      }
      // wrought-iron French balcony on full-height glass doors
      if (o.sill === 0 && o.kind === 'glass') {
        const y = floor, d0 = .03, d1 = .09;
        fbox(e, 'iron', o.a, o.b, y + .95, y + 1.0, d0, d1);
        fbox(e, 'iron', o.a, o.b, y + .1, y + .13, d0 + .01, d1 - .01);
        fbox(e, 'iron', o.a, o.b, y + .82, y + .84, d0 + .015, d1 - .015);
        const n = Math.round(len / .11);
        for (let i = 0; i <= n; i++) {
          const s = o.a + .02 + (len - .04) * i / n;
          fbox(e, 'iron', s - .009, s + .009, y + .1, y + .96, .05, .068);
        }
        colliders.push(o.ax === 'x'
          ? { x0: o.a, x1: o.b, z0: Math.min(e.face, e.face + e.dir * .1), z1: Math.max(e.face, e.face + e.dir * .1), y0: y, y1: y + 1 }
          : { z0: o.a, z1: o.b, x0: Math.min(e.face, e.face + e.dir * .1), x1: Math.max(e.face, e.face + e.dir * .1), y0: y, y1: y + 1 });
      }
    }
  }
  // string course at first floor level and a stepped cornice under the eaves
  // (rings round the outer walls only, so nothing spans the stair well)
  const band = (o, y0, y1, d = .2) => {
    const [x0, z0, x1, z1] = [-o, -o, 10.48 + o, 10.976 + o];
    put('first', 'trim', box(x0, y0, z0, x1, y1, d));
    put('first', 'trim', box(x0, y0, 10.976 - d, x1, y1, z1));
    put('first', 'trim', box(x0, y0, d, d, y1, 10.976 - d));
    put('first', 'trim', box(10.48 - d, y0, d, x1, y1, 10.976 - d));
  };
  band(.1, 3.38, 3.46);
  band(.09, 6.6, 6.69);
  put('first', 'trim', box(-.12, 6.52, -.12, 10.6, 6.6, 11.1));
  // carved stone corbels under the eaves, every half metre (Tuscan modiglioni); none in front of the south bay crown
  {
    const corbel = (u, side) => {
      // side: 'n' (z<0), 's' (z>11), 'w' (x<0), 'e' (x>10.5); two stacked blocks, the upper one longer
      for (const [d0, d1, y0, y1] of [[.14, .3, 6.82, 6.9], [.14, .23, 6.75, 6.82]]) {
        const g = side === 'n' ? box(u - .04, y0, -d1, u + .04, y1, -d0)
          : side === 's' ? box(u - .04, y0, 10.98 + d0, u + .04, y1, 10.98 + d1)
          : side === 'w' ? box(-d1, y0, u - .04, -d0, y1, u + .04)
          : box(10.48 + d0, y0, u - .04, 10.48 + d1, y1, u + .04);
        put('first', 'trim', g);
      }
    };
    for (let u = .25; u < 10.3; u += .5) { corbel(u, 'n'); corbel(u, 's'); }
    for (let u = .25; u < 10.8; u += .5) { corbel(u, 'w'); if (u < 3.95 || u > 7.05) corbel(u, 'e'); }
  }
  // wrought-iron wall lanterns either side of the front door and on the stone pilasters of the south bay
  {
    // (cx, cz) on the wall face, n = outward direction [nx, nz], y = height of the bracket arm
    const lantern = (cx, cz, [nx, nz], y) => {
      const P = (u, d) => [cx + (nz ? u : 0) + nx * d, cz + (nx ? u : 0) + nz * d];
      const B = (mat, u0, u1, d0, d1, y0, y1) => {
        const [ax, az] = P(u0, d0), [bx, bz] = P(u1, d1);
        put('ground', mat, box(Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz)));
      };
      B('iron', -.05, .05, 0, .02, y - .12, y + .04);            // wall plate
      B('iron', -.01, .01, 0, .24, y - .01, y + .01);            // arm
      B('iron', -.01, .01, .23, .25, y - .06, y);                // hook
      const c = .24, top = y - .06, bot = top - .32;
      B('iron', -.09, .09, c - .09, c + .09, top - .03, top);    // cap
      B('iron', -.05, .05, c - .05, c + .05, top, top + .02);
      B('iron', -.08, .08, c - .08, c + .08, bot, bot + .03);    // base
      for (const [a, b] of [[-.075, -.06], [.06, .075]]) for (const [e, f] of [[-.075, -.06], [.06, .075]]) B('iron', a, b, c + e, c + f, bot, top - .03);
      B('lampGlass', -.06, .06, c - .06, c + .06, bot + .03, top - .03);
    };
    lantern(3.4, 10.979, [0, 1], 2.5); lantern(5.38, 10.979, [0, 1], 2.5);
    lantern(10.93, 4.317, [1, 0], 2.55); lantern(10.93, 6.663, [1, 0], 2.55);
  }

  // arched stone portal round the front door (west front)
  {
    const c = (3.894 + 4.89) / 2, r = (4.89 - 3.894) / 2, R = r + .22, h = 2.15, z = 10.979;
    const s = new THREE.Shape();
    s.moveTo(-R, 0); s.lineTo(-R, h); s.absarc(0, h, R, Math.PI, 0, true); s.lineTo(R, 0);
    s.lineTo(r, 0); s.lineTo(r, h); s.absarc(0, h, r, 0, Math.PI, false); s.lineTo(-r, 0); s.lineTo(-R, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: false, curveSegments: 24 });
    g.translate(c, .44, z);
    put('ground', 'stone', worldUV(g));
    const fan = new THREE.CircleGeometry(r, 24, 0, Math.PI); fan.translate(c, .44 + h, z + .01);
    put('ground', 'fan', worldUV(fan));
    for (const [a, b] of [[c - R, c - r], [c + r, c + R]]) colliders.push({ x0: a, x1: b, z0: z, z1: z + .14, y0: .44, y1: 3 });
  }

  // stair well (U) cut out of the first floor, the core alcove stays floored
  const well = [[.251, 7.335], [2.364, 7.335], [2.364, 8.332], [1.247, 8.332], [1.247, 9.729], [2.364, 9.729], [2.364, 10.725], [.251, 10.725]];
  put('first', 'trim', prism(R4(-.06, -.06, 10.54, 11.04), 3.44, 3.69, [well]));
  // plastered ceilings (the slabs themselves are the stone string course you see from outside)
  put('first', 'ceil', prism(R4(.2, .2, 10.28, 10.78), 3.425, 3.442, [well]));
  put('first', 'ceil', box(.2, 6.503, .2, 10.28, 6.523, 10.78));
  colliders.push({ x0: 2.34, x1: 2.39, z0: 9.729, z1: 10.725, y0: 3.69, y1: 4.69 });
  put('first', 'plaster', box(2.34, 3.69, 9.729, 2.39, 4.69, 10.725));
  put('first', 'wood', flat(R4(0, 0, 10.48, 10.976), 3.693, [well]), true);
  put('first', 'trim', box(-.14, 6.69, -.14, 10.62, 6.94, 11.12));

  // ground slab, floor finish, stair
  put('ground', 'plinth', box(-.03, 0, -.03, 10.51, .44, 11.01));
  put('ground', 'trav', flat(R4(0, 0, 10.48, 10.979), .443), true);
  stairTreads().forEach((pts, i) => put('ground', 'trav', prism(pts, .44, .44 + (i + 1) * RISE), true));

  // entrance steps (west front) and garden steps (south bay)
  [[11.66, 11.94, .147], [11.38, 11.66, .293], [10.98, 11.38, .44]].forEach(([z0, z1, y]) => put('ground', 'plinth', box(3.13, 0, z0, 5.55, y, z1), true));
  [[11.21, 11.49, .147], [10.93, 11.21, .293], [10.48, 10.93, .44]].forEach(([x0, x1, y]) => put('ground', 'plinth', box(x0, 0, 4.49, x1, y, 6.49), true));
  // stone crown of the south bay, rising above the eaves
  put('roof', 'stone', box(10.23, 6.69, 4.141, 10.93, 7.3, 6.837));
  put('roof', 'stone', box(10.0, 6.94, 4.141, 10.23, 7.3, 6.837));
  put('roof', 'trim', box(9.96, 7.3, 4.08, 10.99, 7.46, 6.9));

  // site
  put('site', 'paving', flat(R4(-1.8, -1.8, 12.4, 13.2), .004), true);

  // roof: hip with a 3 m ridge (sheet 006)
  {
    const x0 = -.285, x1 = 10.765, z0 = -.36, z1 = 11.34, y0 = 6.96, yR = 8.29, zc = (z0 + z1) / 2, xa = 3.74, xb = 6.74;
    const A = [x0, y0, z0], B = [x1, y0, z0], C = [x1, y0, z1], D = [x0, y0, z1], P = [xa, yR, zc], Q = [xb, yR, zc];
    const tris = [[A, Q, B], [A, P, Q], [C, P, D], [C, Q, P], [D, P, A], [B, Q, C]];
    const pos = [], uv = [];
    tris.forEach((t, i) => t.forEach(v => { pos.push(...v); const ew = i >= 4; uv.push(ew ? v[2] : v[0], ew ? Math.abs(v[0] - (v[0] < 5 ? x0 : x1)) : Math.abs(v[2] - (v[2] < 5 ? z0 : z1))); }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    put('roof', 'roof', g);
    put('roof', 'trim', box(x0, 6.9, z0, x1, 6.97, z1));
    // half-round terracotta caps along the ridge and the four hips
    const up = new THREE.Vector3(0, 1, 0);
    for (const [a, b] of [[A, P], [D, P], [B, Q], [C, Q], [P, Q]]) {
      const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
      const dir = vb.clone().sub(va), len = dir.length();
      const cyl = new THREE.CylinderGeometry(.09, .09, len + .1, 10, 1, false, 0, Math.PI * 2);
      cyl.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir.normalize()));
      const mid = va.add(vb).multiplyScalar(.5);
      cyl.translate(mid.x, mid.y + .03, mid.z);
      put('roof', 'rcap', worldUV(cyl));
    }
  }

  // the land: terraces, pool, grill pavilion, trees, boundary (site.js)
  landscape({ put, box, flat, worldUV, colliders, THREE, R4, stage: { add: m => groups.site.add(m), grassBlades: M._grassBlades, grassAmount: () => FX.grass } });

  const models = furnish({ put, box, worldUV, colliders, LV, THREE });

  // merge bins into meshes
  const walk = [];
  for (const [key, list] of bins) {
    const [grp, mat, w] = key.split('|');
    const geo = mergeGeometries(list, false);
    // 'ink': furniture that only exists as outlines in the plan drawing (the real model stands in its place)
    if (mat === 'ink') { groups[grp].add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), EDGE)); continue; }
    const mesh = new THREE.Mesh(geo, M[mat]); mesh.name = grp + '|' + mat + (w ? '|w' : '');
    mesh.castShadow = !['glass', 'grass', 'paving', 'cap', 'water', 'deck', 'blade', 'lavFlower'].includes(mat);
    if (mat === 'water') mesh.renderOrder = 1;
    // big surfaces that are mostly hidden behind the house and the trees are drawn after them
    if (mat === 'grass') mesh.renderOrder = 6;
    if (mat === 'paving') mesh.renderOrder = 5;
    if (/Leaf$|^bougFlower$/.test(mat)) mesh.renderOrder = 3;
    if (['cyLeaf', 'olLeaf', 'blade', 'lavLeaf', 'lavFlower', 'lemLeaf', 'bougFlower'].includes(mat)) mesh.userData.noAO = true;
    mesh.receiveShadow = mat !== 'cap';
    if (mat === 'glass') mesh.renderOrder = 2;
    groups[grp].add(mesh);
    if (w) walk.push(mesh);
    if (!['glass', 'grass', 'paving', 'cap', 'leaf', 'bark', 'iron', 'shutter', 'rcap', 'fan', 'plant', 'pot', 'soil', 'shade', 'chrome', 'brass', 'ceramic', 'rug', 'rug2', 'linen', 'duvet', 'throw', 'black', 'mirror', 'deck', 'tile', 'water', 'lavender', 'olive', 'canvas', 'cyLeaf', 'cyCore', 'olLeaf', 'blade', 'lavLeaf', 'lavFlower', 'barkT', 'curtain', 'potT', 'lemon', 'lemLeaf', 'bougFlower', 'lampGlass'].includes(mat) && !mat.startsWith('art')) {
      groups[grp].add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), EDGE));
    }
  }

  // the calculated light: hand every mesh its place in the picture
  fetch('assets/light/gi.bin?v=16').then(q => q.ok ? q.arrayBuffer() : Promise.reject(q.status)).then(async buf => {
    const n = new Uint32Array(buf, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    const [dx, dy, dz] = h.dim, size = dx * dy * dz * 24;
    const pr = new THREE.Data3DTexture(new Uint8Array(buf, 4 + n, size), dx, dy, dz * 6);
    pr.minFilter = pr.magFilter = THREE.LinearFilter; pr.needsUpdate = true;
    const lm = await TL.loadAsync('assets/light/gi.webp?v=16'); lm.generateMipmaps = false; lm.minFilter = THREE.LinearFilter;
    let o = 4 + n + size;
    const byName = {}; for (const g of Object.values(groups)) for (const m of g.children) if (m.isMesh && m.name) byName[m.name] = m;
    for (const [name, count] of h.m) {
      const m = byName[name], g = m && m.geometry;
      if (g && g.attributes.position.count === count) g.setAttribute('aLM', new THREE.BufferAttribute(new Uint16Array(buf, o, count * 2), 2, true));
      else console.warn('light: the house changed since it was calculated', name);
      o += count * 4;
    }
    GI.uPR.value = pr; GI.uLM.value = lm; GI.uG0.value.set(...h.g0); GI.uGD.value.set(dx, dy, dz); GI.uGS.value = h.step; giReady = true; GI.uGI.value = giWant;
    FX.redraw = true;
  }).catch(e => console.warn('light', e));

  // the countryside out to the horizon (country.js)
  groups.site.add(makeCountry({ THREE, M }));

  // real furniture models, loaded in the background and placed where the plans put them
  const upstairs = [], downstairs = [];
  for (const [grp, list] of [['first', upstairs], ['ground', downstairs]]) for (const o of groups[grp].children)
    if (/\|(fabric2?|linen|duvet|throw|ceramic|chrome|mirror|oak|walnut|rug2?|cabK?|orange|lemon|basket)$/.test(o.name)) list.push(o);
  {
    const loader = new GLTFLoader(), cache = {}, v = new THREE.Vector3();
    const load = f => (cache[f] ||= loader.loadAsync(`assets/models/${f}`).then(g => {
      const drop = [];
      g.scene.traverse(o => {
        if (!o.isMesh) return;
        if (/pebbles/.test(o.name)) { drop.push(o); return; } // 57k triangles hidden under the leaves
        o.castShadow = !/leaves/.test(o.name);                 // dense indoor foliage: no sun shadow
        o.receiveShadow = true;
        for (const mt of [].concat(o.material)) if (!mt.userData.sk) {
          if (f.startsWith('dining_chair')) mt.color.setRGB(2.9, 2.5, 1.95); // the leather photo is nearly black: worn brown instead
          M._patch(mt); mt.userData.sk = 1; }
      });
      drop.forEach(o => o.removeFromParent());
      return g.scene;
    }));
    for (const s of models) load(s.file).then(src => {
      const o = src.clone(true), wrap = new THREE.Group();
      wrap.add(o);
      let bb = new THREE.Box3().setFromObject(o);
      if (s.h) o.scale.multiplyScalar(s.h / bb.getSize(v).y);
      bb = new THREE.Box3().setFromObject(o);
      const c = bb.getCenter(v);
      o.position.set(-c.x, -bb.min.y, s.align === 'back' ? -bb.min.z : -c.z);
      wrap.position.set(s.x, s.y, s.z); wrap.rotation.y = s.rot;
      groups[s.grp].add(wrap);
      if (s.cord) {
        const top = s.y + bb.max.y - bb.min.y, cord = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, s.cord - top, 6), M.black);
        cord.position.set(s.x, (top + s.cord) / 2, s.z);
        wrap.attach(cord);
      }
      (s.grp === 'first' ? upstairs : downstairs).push(wrap);
      FX.shadows = true;
    }).catch(e => console.warn('model', s.file, e));
  }

  // hinged doors: closed by default, swing open while the viewer is close, close again behind them
  const doors = doorSpecs.map(d => {
    const pivot = new THREE.Group();
    pivot.position.set(d.hx, d.y0, d.hz);
    const g = new THREE.BoxGeometry(d.w, d.y1 - d.y0, d.t);
    g.translate(-d.w / 2, (d.y1 - d.y0) / 2, 0);
    const leaf = new THREE.Mesh(g, M.door); leaf.castShadow = leaf.receiveShadow = true;
    const knob = new THREE.Mesh(new THREE.BoxGeometry(.03, .18, .12), M.brass); knob.position.set(.1 - d.w, 1.0, 0);
    pivot.add(leaf, knob, new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), EDGE));
    groups[d.grp].add(pivot);
    return { pivot, cx: d.hx - d.w / 2, cz: d.hz, y: d.y0, open: 0, side: -1 };
  });
  let floorShown = '';
  // farOff: hide all furniture when the viewer is well away from the house (the walking tour uses this)
  // way: how the door behaves. A number sets it directly (0 shut .. 1 open: the scroll page ties it to the camera
  // path); a direction [x, z] is where the walker looks: from inside, it opens only for someone heading to it
  const updateDoors = (pos, dt, farOff = false, way = null) => {
    for (const d of doors) {
      if (typeof way === 'number') { d.open = way; d.side = -1; }
      else {
        const dx = d.cx - pos.x, dz = d.cz - pos.z, dist = Math.hypot(dx, dz);
        const level = pos.y > d.y - .8 && pos.y < d.y + 2.6, inside = pos.z < d.cz;
        let want = level && dist < 2.4;
        // from inside, the hall leads past the door to the stairs: open only right in front of it and looking at
        // it. After coming in, stay open until the walker is clear of the leaf
        if (want && way && inside) want = dist < 1.15 && (d.side < 0 && d.open > .5 || (dx * way[0] + dz * way[1]) / Math.max(.01, dist) > .85);
        // a shut door always swings away from the walker, so the leaf never passes through them
        if (d.open < .02) d.side = way && inside ? 1 : -1;
        d.goal = want ? 1 : 0;
        d.open += (d.goal - d.open) * Math.min(1, dt * 5);
      }
      if (Math.abs(d.pivot.rotation.y - d.side * d.open * 1.5) > 1e-4) FX.shadows = true;
      d.pivot.rotation.y = d.side * d.open * 1.5;
    }
    // inside the house only the furniture of the floor you stand on is drawn (the other is out of sight)
    const inside = pos.x > .2 && pos.x < 10.3 && pos.z > .2 && pos.z < 10.8 && pos.y < 6.6;
    const away = Math.hypot(Math.max(0, -pos.x, pos.x - 10.48), Math.max(0, -pos.z, pos.z - 10.98));
    const f = inside ? (pos.y > 3.75 ? 'first' : 'ground') : farOff && away > 9 ? 'none' : 'both';
    if (f !== floorShown) {
      floorShown = f; FX.shadows = true;
      if (f !== 'none') for (const w of upstairs) w.visible = f === 'first' || f === 'both';
      else for (const w of upstairs) w.visible = !!w.name; // from far away the built-in pieces stay, the loaded models go
      for (const w of downstairs) w.visible = f === 'ground' || f === 'both' || f === 'none' && !!w.name;
    }
  };

  // sky dome: the photographed sky, read the same way three.js reads the lighting HDR,
  // fading to paper with the drawing. It follows the camera so it never gets closer.
  {
    const skyTex = TL.load('assets/tex/sky.jpg');
    skyTex.generateMipmaps = false; skyTex.minFilter = THREE.LinearFilter;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(240, 48, 24), new THREE.ShaderMaterial({
      uniforms: { map: { value: skyTex }, uSketch: SK, uSun: SUN_DIR, uSolid: SKY_SOLID, uGain: SKY_GAIN },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * .999999; }',
      // late afternoon: a warm band along the horizon (matched by the haze) and a soft glow around the sun
      fragmentShader: `uniform sampler2D map; uniform float uSketch, uSolid, uGain; uniform vec3 uSun; varying vec3 vD;
        void main(){
          vec3 d = normalize(vD);
          vec2 uv = vec2(atan(d.z, d.x) * 0.1591549 + 0.5, max(asin(clamp(d.y, -1.0, 1.0)) * 0.3183099 + 0.5, 0.503));
          vec3 c = texture2D(map, uv).rgb;
          float band = .85 * (1.0 - smoothstep(-.05, .35, d.y));
          c *= mix(vec3(1.0), vec3(${WARM.join(',')}), band);
          float s = max(dot(d, uSun), 0.0);
          // the photo is washed out towards the sun: bring back blue there, keep the sun itself bright
          float side = pow(max(dot(normalize(vec3(d.x, 0.0, d.z) + 1e-5), normalize(vec3(uSun.x, 0.0, uSun.z) + 1e-5)), 0.0), 1.5);
          float wash = side * (1.0 - smoothstep(.02, .75, d.y)) * (1.0 - smoothstep(.93, .995, s));
          float lum = dot(c, vec3(.299, .587, .114));
          c = mix(vec3(lum), c, 1.0 + 1.1 * wash) * (1.0 - .2 * wash);
          c += vec3(1.0, .82, .58) * (.03 * pow(s, 12.0) + .1 * pow(s, 120.0));
          gl_FragColor = vec4(mix(c * uGain, vec3(${PAPER.join(',')}), uSketch), uSolid);
        }`,
      side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    }));
    dome.frustumCulled = false; dome.renderOrder = 9; // last of the solid things, at the far plane: only drawn where nothing covers it
    dome.onBeforeRender = (r, s, cam) => { dome.position.copy(cam.position); dome.updateMatrixWorld(); };
    root.add(dome);
  }

  // ink outlines belong to the drawing only: gone completely once the house is "real"
  // the calculated light belongs to the complete house: with a floor or the roof taken off, daylight pours in instead
  const setClosed = v => { giWant = v; if (giReady) GI.uGI.value = v; };
  const setSketch = v => { SK.value = v; EDGE.opacity = .95 * v; EDGE.visible = v > .01; };
  setSketch(0);
  return { root, groups, colliders, walk, setSketch, setClosed, updateDoors, center: new THREE.Vector3(5.24, 3.5, 5.49) };
}

// three.js's AgX tone curve (tonemapping_pars_fragment, r170), linear sRGB in and out
const mul3 = (m, v) => [0, 1, 2].map(r => m[0][r] * v[0] + m[1][r] * v[1] + m[2][r] * v[2]); // m: columns
function agx(c, exposure) {
  const S2R = [[.6274, .0691, .0164], [.3293, .9195, .0880], [.0433, .0113, .8956]];
  const R2S = [[1.6605, -.1246, -.0182], [-.5876, 1.1329, -.1006], [-.0728, -.0083, 1.1187]];
  const IN = [[.856627153315983, .137318972929847, .11189821299995], [.0951212405381588, .761241990602591, .0767994186031903], [.0482516061458583, .101439036467562, .811302368396859]];
  const OUT = [[1.1271005818144368, -.1413297634984383, -.14132976349843826], [-.11060664309660323, 1.157823702216272, -.11060664309660294], [-.016493938717834573, -.016493938717834257, 1.2519364065950405]];
  const lo = -12.47393, hi = 4.026069;
  let v = mul3(IN, mul3(S2R, c.map(x => x * exposure)));
  v = v.map(x => Math.min(1, Math.max(0, (Math.log2(Math.max(x, 1e-10)) - lo) / (hi - lo))));
  v = v.map(x => { const x2 = x * x, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + .4298 * x2 + .1191 * x - .00232; });
  v = mul3(OUT, v).map(x => Math.pow(Math.max(0, x), 2.2));
  return mul3(R2S, v).map(x => Math.min(1, Math.max(0, x)));
}

// ---------- shared scene setup ----------
// the sun never moves, so its shadow map is redrawn only when something in the scene does
export const FX = { shadows: true, redraw: true, grass: 1 };
THREE.DefaultLoadingManager.onProgress = () => { FX.redraw = true; FX.shadows = true; };
// like an eye or a camera, the picture opens up indoors
const EXPO = { out: 1.1, in: 5, now: 0 }, SKY_GAIN = { value: 1 };
export function makeStage(canvas, { alpha = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
  // fewer pixels on sharp screens and phones, a smaller shadow map on phones: keeps the frame rate up
  const small = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight('#e4eef7', '#e6dccb', 1.4);
  // light bouncing up off floors and paving onto ceilings and eaves (cheap stand-in for global illumination)
  // (outside only: in and around the house the calculated light takes over, see addGI)
  const bounce = new THREE.HemisphereLight('#000000', '#f5dcbc', .75);
  scene.add(hemi, bounce);
  const sun = new THREE.DirectionalLight('#ffd8a8', 3.5);
  // image-based light from the sky photo; the sun is moved to where the photo's sun is
  new RGBELoader().load('assets/tex/sky_1k.hdr', hdr => {
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromEquirectangular(hdr).texture;
    scene.environmentIntensity = .85;
    hemi.intensity = .35;
    const { data, width, height } = hdr.image;
    const val = data instanceof Uint16Array ? THREE.DataUtils.fromHalfFloat : v => v;
    let best = -1, bi = 0;
    for (let i = 0; i < width * height; i++) { const g = val(data[i * 4 + 1]); if (g > best) { best = g; bi = i; } }
    const u = (bi % width + .5) / width, v = 1 - (Math.floor(bi / width) + .5) / height;
    // same compass direction as the photo's sun, but lower: late afternoon, long warm shadows
    const phi = (u - .5) * Math.PI * 2, lat = .5;
    SUN_DIR.value.set(Math.cos(phi) * Math.cos(lat), Math.sin(lat), Math.sin(phi) * Math.cos(lat));
    sun.position.copy(SUN_DIR.value).multiplyScalar(40).add(sun.target.position);
    hdr.dispose(); pm.dispose();
    FX.shadows = true;
  });
  // shadows cover the villa, the garden terrace, the pavilion and the pool
  sun.position.set(13 + 16, 22, 2 + 13);
  sun.target.position.set(13, 0, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 3072);
  Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 27, bottom: -27, near: 1, far: 90 });
  // haze over the distance (aerial perspective), in the colour of the sky photo at the horizon,
  // so the far hills and the sea melt into the sky
  scene.fog = new THREE.FogExp2('#c9d3d8', .00026);
  // the plain renderer mixes fog in after tone mapping, the composer before it: each needs its own
  // fog colour to land on the same sky colour (fogLinear is found by inverting three's AgX curve)
  const fogScreen = new THREE.Color(), fogLinear = new THREE.Color(), fogOut = new THREE.Color();
  {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 1;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, Math.round(img.height * .494), img.width, 2, 0, 0, 256, 1);
      const d = g.getImageData(0, 0, 256, 1).data; let r = 0, gg = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
      // the sky dome writes the photo's values straight out, so the fog takes them unconverted
      const band = warmBand(0);
      const target = [r, gg, b].map((v, i) => v / 256 / 255 * (1 + (WARM[i] - 1) * band));
      fogScreen.setRGB(...target, THREE.LinearSRGBColorSpace);
      // fixed-point search for the linear colour that AgX + sRGB turn into the target
      const want = target.map(v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4));
      let x = want.slice();
      for (let k = 0; k < 60; k++) { const y = agx(x, EXPO.out); x = x.map((v, i) => v * Math.pow(want[i] / Math.max(1e-5, y[i]), .7)); }
      fogOut.setRGB(...x, THREE.LinearSRGBColorSpace); fogLinear.copy(fogOut);
      scene.fog.color.copy(fogScreen);
      FX.redraw = true;
    };
    img.src = 'assets/tex/sky.jpg';
  }
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  scene.add(sun, sun.target);
  const camera = new THREE.PerspectiveCamera(55, 1, .05, 16000);
  // ambient occlusion (soft contact shadows in corners and under furniture) on computers only
  let composer = null, gtao = null, aoAmount = 1;
  if (!small) {
    // multisampled like the plain renderer, so edges stay the same when the occlusion fades in
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, camera));
    gtao = new GTAOPass(scene, camera, 2, 2);
    gtao.updateGtaoMaterial({ radius: .45, distanceExponent: 1.2, thickness: 1.2, scale: 1.1, samples: 12, distanceFallOff: 1 });
    // computed at half resolution: soft shading doesn't need every pixel
    const size = gtao.setSize.bind(gtao);
    gtao.setSize = (w, h) => size(Math.ceil(w / 2), Math.ceil(h / 2));
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    // leaf cards are cut-outs: keep their full rectangles out of the occlusion pass
    const hide = gtao.overrideVisibility.bind(gtao);
    gtao.overrideVisibility = () => { hide(); scene.traverse(o => { if (o.userData.noAO) o.visible = false; }); };
    composer.addPass(gtao);
    // tone mapping for everything except the sky photo, which the dome marks with alpha 0
    // (the plain renderer never tone-maps the dome either, so both paths show the same sky)
    const out = new OutputPass();
    out.material.fragmentShader = out.material.fragmentShader
      .replace('gl_FragColor = texture2D( tDiffuse, vUv );', 'vec4 src = texture2D( tDiffuse, vUv ); gl_FragColor = src;')
      .replace(/}\s*$/, ' gl_FragColor = vec4(mix(src.rgb, gl_FragColor.rgb, clamp(src.a, 0., 1.)), 1.0);\n}');
    composer.addPass(out);
  }
  // pixel budget: big windows and scaled screens (125%, 150%) get a lower pixel ratio,
  // so the frame costs about the same as a full-HD window at 85%
  const BUDGET = small ? 1.2e6 : 1.7e6;
  // slower devices: when most frames in motion come late, step down to a lighter picture. It never steps back
  // up by itself, so the picture doesn't flicker between two looks
  const LEVELS = [{ px: 1, grass: 1, ao: true }, { px: .85, grass: .7, ao: true }, { px: .7, grass: .4, ao: false }, { px: .55, grass: 0, ao: false }];
  let stillN = 0, stillSum = 0, lastCall = 0, heavyAO = false, skip = false, resized = true;
  let slow = 0, level = 0, locked = false, times = [], lastDraw = 0, firstMid = 0, calmFrom = performance.now() + 2500;
  const setLevel = n => { level = n; FX.grass = LEVELS[n].grass; FX.redraw = true; times = []; calmFrom = performance.now() + 700; };
  const watch = now => {
    const gap = now - lastDraw; lastDraw = now;
    if (locked || document.hidden || now < calmFrom || gap > 400) return; // loading, a pause, or a tab in the background
    times.push(gap);
    if (times.length < 45) return;
    const mid = times.slice().sort((a, b) => a - b)[22]; times = [];
    if (mid < 24) { slow = 0; return; }
    if (++slow < 2) return;                                                // one bad stretch can be a hiccup
    slow = 0;
    if (level === 0) firstMid = mid;
    if (level < LEVELS.length - 1) return setLevel(level + 1);
    locked = true;
    if (mid > firstMid * .85) setLevel(1);                                 // it didn't help (a 30 Hz screen, say): give the quality back
  };
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const pr = Math.round(Math.min(devicePixelRatio, small ? 1.25 : 1.5, Math.sqrt(BUDGET / Math.max(1, w * h))) * LEVELS[level].px * 20) / 20;
    // three.js rounds the canvas size down: compare the same way, or it is rebuilt on every single frame
    if (pr !== renderer.getPixelRatio() || canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) {
      resized = true;
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
      if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
    }
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  // ao fades out for the paper drawing (v = 0) and in for the real house (v = 1)
  const setAO = v => { aoAmount = v; };
  // redraw the shadow map only when a floor or roof moved or was hidden (scroll page, level buttons) or FX says so
  let clock = performance.now(), lastKey = '', shadowDue = true, settled = 0, sinceShadow = 0;
  // prepare every shader and upload every texture up front (hidden parts too), so nothing stalls
  // the first time a floor, the roof or a room comes into view
  const warm = () => {
    const hidden = [];
    scene.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    try {
      renderer.compile(scene, camera);
      scene.traverse(o => {
        if (!o.material) return;
        for (const m of [].concat(o.material)) for (const k in m) {
          const t = m[k];
          if (t && t.isTexture && t.image && t.image.width) renderer.initTexture(t);
        }
      });
    } finally { for (const o of hidden) o.visible = false; }
  };
  THREE.DefaultLoadingManager.onLoad = () => { warm(); FX.redraw = true; };
  // the ambient occlusion pass is the most expensive part of a frame: it is skipped while the camera
  // moves (you don't see it in motion) and fades back in over about a quarter second once it stops
  let aoFade = 1;
  const lastCam = new Float32Array(16);
  const render = () => {
    { const t = performance.now(); TIME.value = (TIME.value + Math.min(.05, (t - clock) / 1000)) % 600; clock = t; } // never jumps after a pause
    let key = '';
    for (const o of scene.children) for (const c of o.children) key += (c.visible ? 1 : 0) + ':' + c.position.y.toFixed(3) + ':' + c.children.length + '|';
    // while floors and the roof are dropping in, the key changes every frame: redraw the shadow map
    // only every 6th frame then, and once more as soon as things settle
    if (key !== lastKey || FX.shadows) { shadowDue = true; settled = 0; lastKey = key; FX.shadows = false; } else settled++;
    sinceShadow++;
    if (shadowDue && (settled >= 1 || sinceShadow >= 6)) { renderer.shadowMap.needsUpdate = true; shadowDue = false; sinceShadow = 0; }
    camera.updateMatrixWorld();
    const m = camera.matrixWorld.elements;
    let moving = false;
    for (let i = 0; i < 16; i++) { if (Math.abs(m[i] - lastCam[i]) > 1e-4) moving = true; lastCam[i] = m[i]; }
    aoFade = moving ? 0 : Math.min(1, aoFade + .07);
    const ao = LEVELS[level].ao && !heavyAO ? aoAmount * aoFade * aoFade : 0;
    const now = performance.now();
    // after a pause the graphics card needs a moment to speed up again: don't mistake that for a slow device
    if (now - lastCall > 700) { calmFrom = Math.max(calmFrom, now + 3500); times = []; slow = 0; }
    if (moving) { watch(now); stillN = stillSum = 0; }
    else {
      times = []; lastDraw = 0;
      // the soft-shadow pass is the dearest part of a still frame: leave it out where it can't keep up
      if (!heavyAO && ao > .9 && now > calmFrom && now - lastCall < 400 && !document.hidden) {
        stillSum += now - lastCall;
        if (++stillN === 60) { if (stillSum / 60 > 38) heavyAO = true; stillN = stillSum = 0; }
      }
    }
    {
      const p = camera.position, inside = GI.uGI.value > 0 && p.x > .1 && p.x < 10.4 && p.z > .1 && p.z < 10.9 && p.y > .4 && p.y < 6.7 ? 1 : 0;
      const step = now - lastCall > 400 ? 1 : (now - lastCall) / 600;
      const v = EXPO.now + Math.max(-step, Math.min(step, inside - EXPO.now));
      if (v !== EXPO.now) resized = true;
      EXPO.now = v;
      const e = EXPO.out * Math.pow(EXPO.in / EXPO.out, v);
      renderer.toneMappingExposure = e; fogLinear.copy(fogOut).multiplyScalar(EXPO.out / e); SKY_GAIN.value = 1 + .45 * v;
    }
    lastCall = now;
    // standing still, only leaves and water move: every second frame is plenty
    if (!moving && aoFade === 1 && !resized && !shadowDue && !renderer.shadowMap.needsUpdate && (skip = !skip)) return;
    resized = false;
    // moving frames and the paper drawing go straight to the screen; still frames add the occlusion
    if (!composer || ao <= .01) { scene.fog.color.copy(fogScreen); SKY_SOLID.value = 1; return renderer.render(scene, camera); }
    scene.fog.color.copy(fogLinear); SKY_SOLID.value = 0;
    gtao.blendIntensity = ao;
    return composer.render();
  };
  return { renderer, scene, camera, fit, render, setAO, warm, setLevel, level: () => level };
}

export function skyTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#7fa7c9'); gr.addColorStop(.55, '#cfe0ea'); gr.addColorStop(1, '#f2e6d2');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
