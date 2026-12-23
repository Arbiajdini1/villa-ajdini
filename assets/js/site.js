// Villa Ajdini — the land: a 6,000 m² plot (100 × 60 m) with the villa at its high end.
// Same axes as villa.js: +x is south (the garden front), +z is west (the entrance).
// One level for the villa, garden terrace, grill pavilion and pool;
// past the pool the land falls away through an olive grove.

import { makeGarden } from './garden.js?v=17';

export const PLOT = { x0: -14, x1: 86, z0: -25, z1: 35 };
export const TOP = 19, LOW = 36, DROP = 0;
const POOL = { x0: 24, x1: 29, z0: -1, z1: 11 };        // 5 × 12 m, on the villa's axis
const DECK = { x0: 21.6, x1: 32.6, z0: -4, z1: 14 };
const STAIR = { z0: 3.5, z1: 7.5 };                     // the gap in the planters on the villa's axis
const PAV = { x0: 11.2, x1: 17.2, z0: -11.4, z1: -5.4 }; // grill pavilion, east of the garden terrace

export function heightAt(x, z) {
  if (x < TOP) return 0;
  if (x <= LOW) return -DROP;
  const t = x - LOW, k = Math.min(1, t / 10);
  return -DROP - t * .1 + k * (.35 * Math.sin(z * .11) + .25 * Math.sin(x * .09 + 1) - .25);
}

export function landscape({ put, box, flat, worldUV, colliders, THREE, R4, stage }) {
  const S = 'site';
  const garden = makeGarden(THREE, put, heightAt, stage);
  const B =(mat, x0, y0, z0, x1, y1, z1, walk = false) => put(S, mat, box(x0, y0, z0, x1, y1, z1), walk);
  const solid = (mat, x0, y0, z0, x1, y1, z1, walk = false) => { B(mat, x0, y0, z0, x1, y1, z1, walk); colliders.push({ x0, x1, z0, z1, y0, y1 }); };
  const cyl = (mat, x, y0, z, r0, r1, y1, seg = 12) => {
    const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, seg); g.translate(x, (y0 + y1) / 2, z); put(S, mat, worldUV(g));
  };
  const ball = (mat, x, y, z, r, sy = 1, seg = 10) => {
    const g = new THREE.SphereGeometry(r, seg, Math.max(5, Math.round(seg * .7))); g.scale(1, sy, 1); g.translate(x, y, z); put(S, mat, worldUV(g));
  };
  const rbox = (mat, w, h, d, rz, x, y, z) => {
    const g = new THREE.BoxGeometry(w, h, d); g.rotateZ(rz); g.translate(x, y, z); put(S, mat, worldUV(g));
  };
  const hipRoof = (x0, x1, z0, z1, y0, yR, xa, xb) => {
    const zc = (z0 + z1) / 2;
    const A = [x0, y0, z0], Bq = [x1, y0, z0], C = [x1, y0, z1], D = [x0, y0, z1], P = [xa, yR, zc], Q = [xb, yR, zc];
    const tris = [[A, Q, Bq], [A, P, Q], [C, P, D], [C, Q, P], [D, P, A], [Bq, Q, C]];
    const pos = [], uv = [];
    tris.forEach((t, i) => t.forEach(v => {
      pos.push(...v); const ew = i >= 4;
      uv.push(ew ? v[2] : v[0], ew ? Math.abs(v[0] - (v[0] < (x0 + x1) / 2 ? x0 : x1)) : Math.abs(v[2] - (v[2] < zc ? z0 : z1)));
    }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    put(S, 'roof', g);
    const up = new THREE.Vector3(0, 1, 0);
    for (const [a, b] of [[A, P], [D, P], [Bq, Q], [C, Q], [P, Q]]) {
      const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), dir = vb.clone().sub(va), len = dir.length();
      const c = new THREE.CylinderGeometry(.08, .08, len + .08, 8);
      c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir.normalize()));
      const m = va.add(vb).multiplyScalar(.5); c.translate(m.x, m.y + .03, m.z);
      put(S, 'rcap', worldUV(c));
    }
  };

  // ---------------- ground ----------------
  // the plot and a margin round it; the countryside beyond is country.js (its NEAR_BOX matches these edges)
  put(S, 'grass', flat(R4(-45, -55, TOP, 65), -.002), true);
  {
    const xs = [], zs = [];
    for (let x = TOP; x < 90; x += 1) xs.push(x);
    for (let x = 90; x <= 110; x += 4) xs.push(x);
    zs.push(-55);
    for (let z = -50; z < 60; z += 1) zs.push(z);
    zs.push(60, 65);
    const pos = [], p = (x, z) => [x, heightAt(x, z) - .002, z];
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
      const a = xs[i], b = xs[i + 1], c = zs[j], d = zs[j + 1];
      if (a >= POOL.x0 && a < POOL.x1 && c >= POOL.z0 && c < POOL.z1) continue; // the pool is cut out
      pos.push(...p(a, c), ...p(a, d), ...p(b, d), ...p(a, c), ...p(b, d), ...p(b, c));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    put(S, 'grass', worldUV(g), true);
  }

  // paving: garden terrace, pavilion strip, driveway from the gate (the villa surround is in villa.js)
  put(S, 'paving', flat(R4(12.4, -12.2, TOP - .3, 14), .004), true);
  put(S, 'paving', flat(R4(10.2, -12.2, 12.4, -1.8), .004), true);
  put(S, 'paving', flat(R4(2.6, 13.2, 6.2, PLOT.z1 + 1.5), .004), true);

  // a paved path through the planters, straight from the terrace onto the pool deck (same level)
  put(S, 'paving', flat(R4(TOP - .3, STAIR.z0, DECK.x0, STAIR.z1), .004), true);

  // lavender planters along the terrace edge, with small olive trees
  const planter = (x0, z0, x1, z1) => {
    solid('stone', x0, 0, z0, x1, .5, z1);
    B('soil', x0 + .06, .5, z0 + .06, x1 - .06, .52, z1 - .06);
    const n = Math.floor((z1 - z0) / .42);
    for (let i = 0; i < n; i++) for (const [r, o] of [[.3, 0], [.7, .5]]) {
      const x = x0 + (x1 - x0) * r, z = z0 + (z1 - z0) * Math.min(1, (i + .3 + o * .5) / n);
      garden.lavender(x, .52, z);
    }
  };
  planter(TOP - 1.0, -12.2, TOP - .3, STAIR.z0 - .2);
  planter(TOP - 1.0, STAIR.z1 + .2, TOP - .3, 14);
  for (const z of [-9.5, -4.5, .5, 10, 12.8]) {
    garden.olive(TOP - .65, z, .55, .5);
  }

  // ---------------- pool ----------------
  {
    const P = POOL, bot = -2.35, wl = -DROP - .16, cw = .35, y = -DROP;
    B('tile', P.x0, bot - .05, P.z0, P.x1, bot, P.z1);
    B('tile', P.x0, bot, P.z0, P.x0 + .05, y, P.z1); B('tile', P.x1 - .05, bot, P.z0, P.x1, y, P.z1);
    B('tile', P.x0, bot, P.z0, P.x1, y, P.z0 + .05); B('tile', P.x0, bot, P.z1 - .05, P.x1, y, P.z1);
    B('tile', P.x0 + .05, bot, P.z1 - 2.6, P.x0 + 2.6, -1.4, P.z1 - .05);           // sun shelf
    for (let i = 0; i < 3; i++) B('tile', P.x1 - .05 - .35 * (i + 1), bot, P.z0 + .05, P.x1 - .05, -1.25 - i * .35, P.z0 + 1.6); // entry steps
    put(S, 'water', flat(R4(P.x0, P.z0, P.x1, P.z1), wl));
    B('trav', P.x0 - cw, y, P.z0 - cw, P.x1 + cw, y + .05, P.z0, true);
    B('trav', P.x0 - cw, y, P.z1, P.x1 + cw, y + .05, P.z1 + cw, true);
    B('trav', P.x0 - cw, y, P.z0, P.x0, y + .05, P.z1, true);
    B('trav', P.x1, y, P.z0, P.x1 + cw, y + .05, P.z1, true);
    colliders.push({ x0: P.x0, x1: P.x1, z0: P.z0, z1: P.z1, y0: -3, y1: 0 });
    put(S, 'deck', flat(R4(DECK.x0, DECK.z0, DECK.x1, DECK.z1), y + .02, [R4(P.x0 - cw, P.z0 - cw, P.x1 + cw, P.z1 + cw)]), true);
    for (const [x0, z0, x1, z1] of [[DECK.x0, DECK.z0, DECK.x1, DECK.z0 + .04], [DECK.x0, DECK.z1 - .04, DECK.x1, DECK.z1], [DECK.x1 - .04, DECK.z0, DECK.x1, DECK.z1]])
      B('deck', x0, y - .1, z0, x1, y + .02, z1);
  }

  // loungers and umbrellas on the deck, south of the pool
  const lounger = z => {
    const x0 = 30.1, x1 = 32.1, y = -DROP + .02;
    B('walnut', x0, y + .22, z - .34, x1, y + .3, z + .34);
    for (const lx of [x0 + .05, x1 - .1]) for (const lz of [z - .31, z + .26]) B('walnut', lx, y, lz, lx + .05, y + .22, lz + .05);
    rbox('walnut', .74, .05, .68, .85, x1 - .38, y + .6, z);
    colliders.push({ x0, x1, z0: z - .34, z1: z + .34, y0: y, y1: y + .5 });
  };
  const umbrella = (x, z, y) => {
    B('stone', x - .22, y, z - .22, x + .22, y + .1, z + .22);
    cyl('walnut', x, y, z, .03, .03, y + 2.45, 8);
    const c = new THREE.ConeGeometry(1.5, .45, 10); c.translate(x, y + 2.3, z); put(S, 'canvas', worldUV(c));
    colliders.push({ x0: x - .22, x1: x + .22, z0: z - .22, z1: z + .22, y0: y, y1: y + 2.4 });
  };
  for (const zc of [.6, 5.0, 9.4]) {
    lounger(zc - .45); lounger(zc + .45);
    umbrella(32.35, zc, -DROP + .02);
    cyl('ceramic', 31.2, -DROP + .02, zc + 1.25, .2, .2, -DROP + .45, 14); // side table
  }

  // ---------------- grill pavilion ----------------
  {
    const { x0, x1, z0, z1 } = PAV, H = 2.6, pil = .45, cx = (x0 + x1) / 2;
    for (const [x, z] of [[x0, z1 - pil], [x1 - pil, z1 - pil], [x0, z0], [x1 - pil, z0]]) solid('stone', x, 0, z, x + pil, H, z + pil);
    solid('stone', x0 + pil, 0, z0, x1 - pil, H, z0 + .3);           // back wall
    solid('stone', x0, 0, z0 + pil, x0 + .3, 1.0, z0 + 2.4);         // low side wall
    B('oak', x0 - .12, H, z0 - .12, x1 + .12, H + .22, z1 + .12);     // timber ceiling
    for (let x = x0 + .5; x < x1 - .3; x += .9) B('walnut', x, H - .14, z0, x + .12, H, z1);
    hipRoof(x0 - .5, x1 + .5, z0 - .5, z1 + .5, H + .22, H + 1.5, cx - .45, cx + .45);
    // outdoor kitchen along the back wall: worktop, sink, gas grill
    const kz0 = z0 + .3, kz1 = z0 + .95;
    solid('stone', x0 + .7, 0, kz0, x1 - 1.9, .86, kz1);
    B('trav', x0 + .66, .86, kz0, x1 - 1.86, .92, kz1 + .04);
    B('chrome', x0 + 1.0, .92, kz0 + .12, x0 + 1.6, .925, kz1 - .1);
    cyl('chrome', x0 + 1.3, .92, kz0 + .06, .016, .016, 1.15, 8);
    B('black', cx - .5, .92, kz0 + .08, cx + .55, 1.02, kz1 - .05);
    B('chrome', cx - .5, 1.02, kz0 + .06, cx + .55, 1.42, kz0 + .2);
    B('chrome', cx - .4, .55, kz1, cx + .45, .62, kz1 + .03);
    // masonry wood-fired grill with its own chimney through the roof
    const gx0 = x1 - 1.85, gx1 = x1 - .5;
    solid('stone', gx0, 0, z0 + .3, gx1, 1.0, z0 + 1.1);
    B('black', gx0 + .15, 1.0, z0 + .45, gx1 - .15, 1.55, z0 + 1.12);
    B('chrome', gx0 + .2, 1.18, z0 + .5, gx1 - .2, 1.2, z0 + 1.05);
    B('stone', gx0 - .05, 1.55, z0 + .3, gx1 + .05, 1.75, z0 + 1.14);
    B('stone', gx0 + .1, 1.75, z0 + .3, gx1 - .1, H, z0 + .95);
    const fx = (gx0 + gx1) / 2;
    B('stone', fx - .3, H, z0 + .35, fx + .3, H + 2.3, z0 + .9);
    B('trav', fx - .38, H + 2.3, z0 + .27, fx + .38, H + 2.4, z0 + .98);
    // dining for eight under the roof
    const tx0 = cx - 1.45, tx1 = cx + 1.25, tz0 = z0 + 2.7, tz1 = z0 + 3.75;
    B('walnut', tx0, .74, tz0, tx1, .78, tz1);
    for (const x of [tx0 + .08, tx1 - .16]) for (const z of [tz0 + .08, tz1 - .16]) B('walnut', x, 0, z, x + .08, .74, z + .08);
    colliders.push({ x0: tx0, x1: tx1, z0: tz0, z1: tz1, y0: 0, y1: .78 });
    const chair = (x, z, fx_, fz_) => {
      B('walnut', x - .22, .43, z - .22, x + .22, .47, z + .22);
      const bx = x - fx_ * .2, bz = z - fz_ * .2;
      B('walnut', fx_ ? bx - .025 : x - .22, .47, fz_ ? bz - .025 : z - .22, fx_ ? bx + .025 : x + .22, .92, fz_ ? bz + .025 : z + .22);
      for (const dx of [-.2, .17]) for (const dz of [-.2, .17]) B('walnut', x + dx, 0, z + dz, x + dx + .03, .43, z + dz + .03);
    };
    for (const x of [tx0 + .45, cx - .1, tx1 - .45]) { chair(x, tz0 - .3, 0, 1); chair(x, tz1 + .3, 0, -1); }
    chair(tx0 - .32, (tz0 + tz1) / 2, 1, 0); chair(tx1 + .32, (tz0 + tz1) / 2, -1, 0);
    for (const x of [cx - .7, cx + .5]) { cyl('black', x, 1.95, (tz0 + tz1) / 2, .006, .006, H, 4); cyl('shade', x, 1.75, (tz0 + tz1) / 2, .22, .09, 1.97, 20); }
  }

  // ---------------- trees ----------------
  const cypress = (x, z, h) => {
    const y = heightAt(x, z);
    garden.cypress(x, z, h);
    colliders.push({ x0: x - .4, x1: x + .4, z0: z - .4, z1: z + .4, y0: y, y1: y + 8 });
  };
  // cypress avenue up the drive, a screen behind the villa and along the east boundary
  [16, 20.5, 25, 29.5].forEach((z, i) => { cypress(1.4, z, 6.2 + (i % 2) * .9); cypress(7.4, z, 6.6 - (i % 2) * .7); });
  [[-4, -3], [-4.5, 3], [-4, 9], [-8, -10], [-9, 15], [-2, -21.5], [4, -21.5], [21, -21.5], [27, -21.5]].forEach(([x, z], i) => cypress(x, z, 6 + (i % 3) * 1.1));

  const olive = (x, z, s) => {
    const y = heightAt(x, z);
    garden.olive(x, z, s);
    colliders.push({ x0: x - .3, x1: x + .3, z0: z - .3, z1: z + .3, y0: y, y1: y + 3 });
  };
  // a suggestion of an olive grove on the slope, not every tree on the land
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++)
    olive(42 + i * 9 + Math.sin(j * 1.7 + i) * 1.5, -18 + j * 10.5 + Math.cos(i * 2.1 + j) * 1.5, .9 + .3 * ((i * 7 + j * 3) % 5) / 4);
  olive(34.2, -9, 1); olive(34.4, 19, 1.1); olive(25, -16, 1.15); olive(25, 26, 1.05);

  // ---------------- lawn ----------------
  const inR = (x, z, x0, z0, x1, z1, m = .15) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m;
  const paved = (x, z) =>
    inR(x, z, -1.8, -1.8, 12.4, 13.2) || inR(x, z, 12.4, -12.2, TOP, 14) || inR(x, z, 10.2, -12.2, 12.4, -1.8) ||
    inR(x, z, 2.6, 13.2, 6.2, PLOT.z1 + 2) || inR(x, z, TOP - .3, STAIR.z0, DECK.x0, STAIR.z1) ||
    inR(x, z, DECK.x0, DECK.z0, DECK.x1, DECK.z1, .1) || !inR(x, z, PLOT.x0, PLOT.z0, PLOT.x1, PLOT.z1, -.4);
  garden.lawn(PLOT, paved);
  // lemon trees in terracotta pots either side of both flights of steps,
  // and a bougainvillea climbing the blank west wall beside the front door
  for (const [x, z] of [[2.75, 11.65], [5.95, 11.65], [11.35, 3.8], [11.35, 7.2]]) {
    garden.lemon(x, z);
    colliders.push({ x0: x - .34, x1: x + .34, z0: z - .34, z1: z + .34, y0: 0, y1: 2 });
  }
  garden.bougainvillea(.45, 2.85, 11.02, 1, 3.3);
  garden.done();

  // ---------------- fallen leaves: under the trees and gathered along walls and planters ----------------
  {
    let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const leafAt = (x, y, z, k) => {
      const l = .022 + rnd() * .02, w = l * (.28 + rnd() * .25), a = rnd() * 6.283, c = Math.cos(a), n = Math.sin(a), up = rnd() * .012;
      const P = [[-l, 0, .001], [0, -w, .003 + up * .4], [l, 0, .001 + up], [0, w, .003 + up]].map(([u, v, h]) => [x + u * c - v * n, y + h, z + u * n + v * c]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...P[0], ...P[2], ...P[1], ...P[0], ...P[3], ...P[2]], 3)); g.computeVertexNormals();
      put(S, ['leafDry', 'leafOl', 'leafDry', 'leafRed'][k & 3], worldUV(g));
    };
    // [x range, z range, height, how many, pulled towards the low x / z side]
    for (const [x0, x1, z0, z1, y, n] of [
      [TOP - 1.9, TOP - 1.02, -12, 3.2, .006, 170], [TOP - 1.9, TOP - 1.02, 7.8, 13.9, .006, 90],   // along the planters
      [12.6, 18, -12, 14, .006, 110], [10.9, 11.9, 2.6, 8.4, .006, 40], [2.7, 6.1, 13, 34, .006, 130], // terrace, garden steps, drive
      [DECK.x0 + .1, 23.5, -3.9, 13.9, .023, 60], [29.5, 32.5, -3.9, 13.9, .023, 70], [1.2, 3.4, 11.1, 12.9, .006, 45]]) // deck, under the bougainvillea
      for (let i = 0; i < n; i++) { const q = rnd(); leafAt(x1 - (x1 - x0) * Math.pow(q, 1.5), y, z0 + (z1 - z0) * rnd(), i); }
  }

  // ---------------- boundary wall and gate ----------------
  const seg = (x0, z0, x1, z1) => {
    const hs = [heightAt(x0, z0), heightAt(x1, z1), heightAt((x0 + x1) / 2, (z0 + z1) / 2)];
    const top = Math.max(...hs) + .7, bot = Math.min(...hs) - .5;
    solid('stone', x0, bot, z0, x1, top, z1);
    B('trav', x0 - .03, top, z0 - .03, x1 + .03, top + .06, z1 + .03);
  };
  const gate = [1.6, 8.2];
  // 4 m runs, stepping down with the slope; the front (west) side leaves a gap for the gate
  for (let x = PLOT.x0; x < PLOT.x1; x += 4) {
    seg(x, PLOT.z0 - .35, x + 4, PLOT.z0);
    const a = x, b = x + 4;
    if (b <= gate[0] || a >= gate[1]) seg(a, PLOT.z1, b, PLOT.z1 + .35);
    else { if (a < gate[0]) seg(a, PLOT.z1, gate[0] - .55, PLOT.z1 + .35); if (b > gate[1]) seg(gate[1] + .55, PLOT.z1, b, PLOT.z1 + .35); }
  }
  for (let z = PLOT.z0 - .35; z < PLOT.z1 + .35; z += 4) {
    const z1 = Math.min(z + 4, PLOT.z1 + .35);
    seg(PLOT.x0 - .35, z, PLOT.x0, z1);
    seg(PLOT.x1, z, PLOT.x1 + .35, z1);
  }
  for (const x of [gate[0] - .55, gate[1]]) {
    solid('stone', x, 0, PLOT.z1 - .1, x + .55, 1.9, PLOT.z1 + .45);
    B('trav', x - .05, 1.9, PLOT.z1 - .15, x + .6, 2.0, PLOT.z1 + .5);
    ball('ceramic', x + .275, 2.15, PLOT.z1 + .175, .14, 1, 12);
  }
}
