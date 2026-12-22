// Villa Ajdini — furniture, placed from the furniture plans (sheets 004 / 005).
// Same units and axes as villa.js: metres, x across the sheet, z down the sheet.
// Every piece is built in a local frame: u runs along its back wall, v runs out
// from the back wall towards its front ("face" = the way the front looks: +x -x +z -z).

// Real models (Poly Haven CC0, Wayfair CC0) are placed where the plans put each piece; the old block
// versions stay behind as ink only ('ink' = drawn as outlines in the plan drawing, never as solid).
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const MODEL = {
  chair: 'dining_chair_02/dining_chair_02.gltf',
  armchair: 'SheenChair.glb',
  coffee: 'modern_coffee_table_01/modern_coffee_table_01.gltf',
  side: 'side_table_01/side_table_01.gltf',
  stool: 'bar_chair_round_01/bar_chair_round_01.gltf',
  pendant: 'modern_ceiling_lamp_01/modern_ceiling_lamp_01.gltf',
  console: 'modern_wooden_cabinet/modern_wooden_cabinet.gltf',
  tree: 'potted_plant_01/potted_plant_01.gltf',
  succulent: 'potted_plant_04/potted_plant_04.gltf',
  vase: 'ceramic_vase_01/ceramic_vase_01.gltf',
  tallVase: 'ceramic_vase_03/ceramic_vase_03.gltf',
  frame: 'standing_picture_frame_01/standing_picture_frame_01.gltf',
};
const ROT = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 };

export function furnish({ put, box, worldUV, colliders, LV, THREE }) {
  const F = { g: LV.g.floor + .003, f: LV.f.floor + .003 };
  const G = { g: 'ground', f: 'first' };
  let L = 'g';
  let INK = false;
  const ink = fn => { INK = true; fn(); INK = false; };
  const m = mat => (INK ? 'ink' : mat);
  // models: native front assumed +z, long side along x, real-world size unless h (height) is given
  const models = [];
  const model = (kind, x, z, face = '+z', o = {}) => models.push({ file: MODEL[kind], grp: G[L], x, z, y: F[L] + (o.y || 0), rot: ROT[face], ...o, cord: o.cord && F[L] + o.cord });

  const B = (mat, x0, y0, z0, x1, y1, z1) => put(G[L], m(mat), box(x0, F[L] + y0, z0, x1, F[L] + y1, z1));
  // soft, rounded box (cushions, mattresses, upholstery)
  const RB = (mat, x0, y0, z0, x1, y1, z1, r = .04) => {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    const g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
    g.translate((x0 + x1) / 2, F[L] + (y0 + y1) / 2, (z0 + z1) / 2);
    put(G[L], m(mat), worldUV(g));
  };
  const col = (x0, z0, x1, z1, h) => colliders.push({ x0, x1, z0, z1, y0: F[L], y1: F[L] + h });
  const cyl = (mat, x, z, r0, r1, y0, y1, seg = 18) => {
    const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, seg); g.translate(x, F[L] + (y0 + y1) / 2, z); put(G[L], m(mat), worldUV(g));
  };
  const ball = (mat, x, y, z, r, sy = 1) => {
    const g = new THREE.SphereGeometry(r, 16, 12); g.scale(1, sy, 1); g.translate(x, F[L] + y, z); put(G[L], m(mat), worldUV(g));
  };
  const frame = (x0, z0, x1, z1, face) => {
    const alongX = face[1] === 'z';
    const W = alongX ? x1 - x0 : z1 - z0, D = alongX ? z1 - z0 : x1 - x0;
    const P = (u, v) => face === '+z' ? [x0 + u, z0 + v] : face === '-z' ? [x1 - u, z1 - v] : face === '+x' ? [x0 + v, z1 - u] : [x1 - v, z0 + u];
    const b = (mat, u0, v0, u1, v1, y0, y1) => {
      const [ax, az] = P(u0, v0), [bx, bz] = P(u1, v1);
      B(mat, Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz));
    };
    const rb = (mat, u0, v0, u1, v1, y0, y1, rad) => {
      const [ax, az] = P(u0, v0), [bx, bz] = P(u1, v1);
      RB(mat, Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz), rad);
    };
    const c = (mat, u, v, r0, r1, y0, y1, seg) => { const [x, z] = P(u, v); cyl(mat, x, z, r0, r1, y0, y1, seg); };
    const s = (mat, u, v, y, r, sy) => { const [x, z] = P(u, v); ball(mat, x, y, z, r, sy); };
    return { W, D, b, rb, c, s, P };
  };

  // ---------- pieces ----------
  const bed = (r, face) => {
    const f = frame(...r, face), { W, D } = f;
    f.rb('fabric', 0, 0, W, .1, .05, 1.2, .045);             // upholstered headboard
    f.rb('fabric2', .02, .1, W - .02, D, .1, .33, .03);       // upholstered base
    for (const u of [.06, W - .12]) for (const v of [.16, D - .1]) f.b('walnut', u, v, u + .06, v + .06, 0, .1);
    f.rb('linen', .05, .12, W - .05, D - .03, .31, .53, .06); // mattress
    f.rb('duvet', 0, .72, W, D + .02, .43, .58, .05);         // duvet falling over the sides
    f.rb('throw', -.005, D - .55, W + .005, D + .03, .5, .6, .03); // throw at the foot
    const n = W > 1.3 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const a = .1 + i * (W - .2) / n + .03, b = .1 + (i + 1) * (W - .2) / n - .03;
      f.rb('linen', a, .13, b, .3, .52, .86, .07);            // sleeping pillows, propped up
      f.rb('linen', a + .04, .3, b - .04, .62, .53, .68, .07);
    }
    f.rb('throw', W / 2 - .22, .55, W / 2 + .22, .68, .55, .82, .06); // cushion
    col(...r, .6);
  };
  // nightstand: real side table with a brass lamp on top
  const stand = (r, face) => {
    const f = frame(...r, face), { W, D } = f;
    ink(() => f.b('walnut', 0, 0, W, D, .06, .5));
    const [x, z] = f.P(W / 2, D / 2);
    model('side', x, z, face, { h: .55 });
    const [lx, lz] = f.P(W / 2, D / 2 - .03);
    cyl('brass', lx, lz, .07, .07, .55, .57);
    cyl('brass', lx, lz, .01, .01, .57, .82, 6);
    cyl('shade', lx, lz, .15, .1, .74, .96, 24);
    col(...r, .55);
  };
  const wardrobe = (r, face, h = 2.3) => {
    const f = frame(...r, face), { W, D } = f;
    f.b('cab', 0, 0, W, D - .02, 0, h);
    const n = Math.max(2, Math.round(W / .5));
    for (let i = 0; i < n; i++) {
      const a = W * i / n + .004, b = W * (i + 1) / n - .004;
      f.b('cab', a, D - .02, b, D, .06, h - .02);
      const hu = i % 2 ? a + .06 : b - .06;
      f.b('brass', hu - .008, D, hu + .008, D + .025, .95, 1.35);
    }
    col(...r, h);
  };
  const chair = (x, z, face) => {
    const f = frame(x - .23, z - .23, x + .23, z + .23, face);
    ink(() => { f.b('fabric', .01, .01, .45, .45, .43, .48); f.b('oak', 0, 0, .46, .045, .48, .9); });
    model('chair', x, z, face);
  };
  const table = (r, h = .76, top = 'oak') => {
    const [x0, z0, x1, z1] = r;
    B(top, x0, h - .04, z0, x1, h, z1);
    for (const x of [x0 + .05, x1 - .11]) for (const z of [z0 + .05, z1 - .11]) B(top, x, 0, z, x + .06, h - .04, z + .06);
    col(...r, h);
  };
  const sofa = (r, face) => {
    const f = frame(...r, face), { W, D } = f;
    f.b('walnut', .06, .06, W - .06, D - .06, 0, .09);                 // recessed plinth
    f.rb('fabric', 0, 0, W, .22, .09, .8, .06);                          // back frame
    f.rb('fabric', 0, 0, .18, D, .09, .63, .07); f.rb('fabric', W - .18, 0, W, D, .09, .63, .07); // arms
    const n = Math.max(2, Math.round((W - .36) / .7));
    for (let i = 0; i < n; i++) {
      const a = .18 + (W - .36) * i / n + .006, b = .18 + (W - .36) * (i + 1) / n - .006;
      f.rb('fabric2', a, .2, b, D - .01, .09, .46, .07);                 // seat cushion
      f.rb('fabric2', a, .2, b, .42, .44, .86, .08);                     // back cushion
    }
    f.rb('throw', .26, .38, .7, .52, .44, .86, .06); f.rb('throw', W - .7, .38, W - .26, .52, .44, .86, .06);
    col(...r, .82);
  };
  // big plants: the real potted tree; small ones: the succulent
  const plant = (x, z, h = 1.4) => {
    ink(() => { cyl('pot', x, z, .16, .21, 0, .42); ball('plant', x, h * .7, z, .32, 1.3); });
    model(h >= 1.25 ? 'tree' : 'succulent', x, z, '+z', { h });
    col(x - .2, z - .2, x + .2, z + .2, h);
  };
  const pendant = (x, z, ceil = 3.0, drop = 2.15) => {
    ink(() => cyl('shade', x, z, .2, .08, drop, drop + .22, 24));
    model('pendant', x, z, '+z', { y: drop, h: .32, cord: ceil });
  };
  const rug = (x0, z0, x1, z1, mat = 'rug') => B(mat, x0, 0, z0, x1, .012, z1);
  // a framed painting on a wall: (wx, wz) is the centre on the wall's face, 'face' the way it looks
  const art = (i, face, wx, wz, w, h, y0) => {
    const d = .03, n = { '+x': [1, 0], '-x': [-1, 0], '+z': [0, 1], '-z': [0, -1] }[face];
    const [x0, x1] = n[0] ? [Math.min(wx, wx + n[0] * d), Math.max(wx, wx + n[0] * d)] : [wx - w / 2, wx + w / 2];
    const [z0, z1] = n[1] ? [Math.min(wz, wz + n[1] * d), Math.max(wz, wz + n[1] * d)] : [wz - w / 2, wz + w / 2];
    B('walnut', x0, y0, z0, x1, y0 + h, z1);
    const g = new THREE.PlaneGeometry(w - .07, h - .07);
    g.rotateY(ROT[face]);
    g.translate(wx + n[0] * (d + .002), F[L] + y0 + h / 2, wz + n[1] * (d + .002));
    put(G[L], m('art' + i), g);
  };

  // bathroom fixtures, backs against a wall
  const toilet = (r, face) => {
    const f = frame(...r, face), { W } = f;
    f.rb('ceramic', .04, 0, W - .04, .17, .38, .8, .04);    // cistern
    f.b('chrome', W / 2 - .06, .17, W / 2 + .06, .175, .7, .74); // flush plate
    f.c('ceramic', W / 2, .4, .15, .19, 0, .38, 32);
    f.c('ceramic', W / 2, .4, .19, .195, .38, .41, 32);
    f.c('ceramic', W / 2, .4, .19, .19, .41, .43, 32);            // lid
    col(...r, .5);
  };
  const bidet = (r, face) => {
    const f = frame(...r, face), { W } = f;
    f.c('ceramic', W / 2, .32, .15, .19, 0, .4, 32);
    f.c('chrome', W / 2, .1, .02, .02, .4, .48, 8);
    col(...r, .4);
  };
  const vanity = (r, face) => {
    const f = frame(...r, face), { W, D } = f;
    f.b('walnut', 0, 0, W, D, .25, .8);                         // wall-hung cabinet
    f.b('walnut', .01, D, W / 2 - .004, D + .012, .27, .78); f.b('walnut', W / 2 + .004, D, W - .01, D + .012, .27, .78);
    f.rb('ceramic', -.01, 0, W + .01, D + .01, .8, .86, .015);  // basin top
    f.rb('mirror', W / 2 - .2, .1, W / 2 + .2, D - .06, .855, .862, .05); // basin bowl
    f.c('chrome', W / 2, .06, .015, .015, .86, 1.04, 12);
    f.b('chrome', W / 2 - .012, .06, W / 2 + .012, .2, 1.02, 1.04);
    f.b('walnut', .03, 0, W - .03, .02, 1.07, 1.98);             // mirror frame
    f.b('mirror', .05, .02, W - .05, .025, 1.09, 1.96);
    col(...r, .86);
  };
  const shower = (x0, z0, x1, z1, openX) => {
    B('ceramic', x0, 0, z0, x1, .05, z1);
    put(G[L], 'glass', box(openX - .01, F[L] + .05, z0, openX + .01, F[L] + 2.0, z0 + (z1 - z0) * .55));
    B('chrome', openX - .015, 1.98, z0, openX + .015, 2.0, z0 + (z1 - z0) * .55);
    cyl('chrome', x0 + .12, (z0 + z1) / 2, .1, .1, 2.0, 2.02, 16);
    B('chrome', x0, 2.03, (z0 + z1) / 2 - .01, x0 + .12, 2.05, (z0 + z1) / 2 + .01);
    colliders.push({ x0: openX - .02, x1: openX + .02, z0, z1: z0 + (z1 - z0) * .55, y0: F[L], y1: F[L] + 2 });
  };
  const bathroomSet = (wallZ, face, items) => {
    // items: [kind, x0, x1, depth]
    for (const [kind, x0, x1, d] of items) {
      const r = face === '-z' ? [x0, wallZ - d, x1, wallZ] : [x0, wallZ, x1, wallZ + d];
      ({ toilet, bidet, vanity })[kind](r, face);
    }
  };

  // ======================= GROUND FLOOR =======================
  L = 'g';
  // guest bedroom
  bed([.26, .66, 2.36, 2.45], '+x');
  stand([.26, .26, .66, .64], '+x'); stand([.26, 2.47, .66, 2.86], '+x');
  wardrobe([.26, 3.44, 3.39, 4.04], '-z');
  table([4.39, .5, 4.99, 2.95]);
  chair(4.12, 1.0, '+x'); chair(4.12, 2.1, '+x');
  rug(1.9, .9, 3.4, 2.25, 'rug2');

  // bathroom (shower left, fixtures on the wall towards the WC)
  shower(.26, 4.21, 1.17, 5.68, 1.17);
  bathroomSet(5.688, '-z', [['toilet', 1.44, 1.84, .6], ['bidet', 2.08, 2.48, .55], ['vanity', 2.72, 3.47, .48]]);
  // guest WC
  bathroomSet(5.939, '+z', [['toilet', .5, .9, .6], ['bidet', 1.16, 1.56, .55], ['vanity', 1.84, 2.54, .48]]);

  // storage: shelving and laundry
  wardrobe([1.42, 8.95, 2.34, 9.57], '-z', 2.2);
  for (const [a, b] of [[2.37, 2.95], [2.96, 3.53]]) {
    const f = frame(a, 8.97, b, 9.57, '-z');
    f.b('ceramic', 0, 0, f.W, f.D, 0, .85);
    f.b('black', .14, f.D, f.W - .14, f.D + .005, .25, .55);
    f.b('chrome', .04, f.D, .3, f.D + .005, .74, .8);
    col(a, 8.97, b, 9.57, .85);
  }

  // living: two sofas facing each other, media wall, coffee table, rug
  sofa([6.99, .27, 10.2, 1.05], '+z');
  sofa([7.4, 3.05, 10.18, 3.82], '-z');
  rug(7.1, 1.1, 10.05, 3.0);
  ink(() => table([7.6, 1.68, 8.9, 2.32], .4, 'walnut'));
  model('coffee', 8.25, 2.0, '+z', { h: .4 });
  model('vase', 8.05, 2.0, '+z', { y: .4, h: .3 });
  model('armchair', 9.62, 2.05, '-x');                   // terracotta velvet armchair
  col(9.25, 1.65, 10.0, 2.45, .8);
  {
    // media wall: tall cabinets either side, slatted console, TV
    const f = frame(5.24, .31, 5.62, 3.84, '+x'), { W, D } = f;
    ink(() => f.b('cab', .45, 0, W - .45, D, 0, .5));
    f.b('cab', 0, 0, .45, D, 0, 2.3); f.b('cab', W - .45, 0, W, D, 0, 2.3);
    f.b('walnut', .45, 0, W - .45, D, 1.95, 2.0);
    f.b('black', W / 2 - .75, .02, W / 2 + .75, .06, 1.0, 1.85);
    const [cx, cz] = f.P(W / 2, 0);
    model('console', cx, cz, '+x', { align: 'back' });
    col(5.24, .31, 5.62, 3.84, 2.3);
  }
  plant(5.62, 4.25, 1.5); plant(9.93, 4.2, 1.3);

  // dining for eight
  table([6.65, 5.26, 8.64, 6.17]);
  for (const x of [7.05, 7.65, 8.25]) { chair(x, 5.0, '+z'); chair(x, 6.43, '-z'); }
  chair(6.39, 5.72, '+x'); chair(8.9, 5.72, '-x');
  pendant(7.25, 5.72); pendant(8.05, 5.72);
  model('vase', 7.65, 5.72, '+z', { y: .76, h: .28 });

  // kitchen: island with stools, run along the window wall, tall fridge
  B('cabK', 7.1, .1, 8.5, 9.0, .88, 9.0);
  B('black', 7.16, 0, 8.56, 8.94, .1, 8.94);                   // shadow-gap plinth
  for (let i = 0; i < 3; i++) {                                 // drawer fronts towards the stools
    const a = 7.1 + i * (1.9 / 3) + .003, b = 7.1 + (i + 1) * (1.9 / 3) - .003;
    for (const [y0, y1] of [[.12, .5], [.504, .86]]) B('cabK', a, y0, 8.488, b, y1, 8.5);
  }
  B('trav', 7.04, .88, 8.27, 9.06, .92, 9.04);
  col(7.04, 8.27, 9.06, 9.04, .92);
  for (const x of [7.3, 7.75, 8.3, 8.75]) model('stool', x, 8.0, '+z', { h: .72 });
  pendant(7.55, 8.65, 3.0, 2.05); pendant(8.55, 8.65, 3.0, 2.05);
  {
    const f = frame(5.24, 10.14, 10.23, 10.725, '-z'), { W, D } = f; // u runs from x=10.23 towards x=5.24
    f.b('cabK', 0, 0, W, D - .03, .1, .86);
    f.b('black', 0, 0, W, D - .08, 0, .1);
    for (let u = 0; u < W - .05; u += .6) {                     // door fronts with fine gaps
      const b = Math.min(W, u + .6);
      f.b('cabK', u + .003, D - .03, b - .003, D - .015, .12, .84);
    }
    f.b('trav', 0, 0, W, D, .86, .9);
    const ux = x => 10.23 - x; // world x -> u
    f.b('chrome', ux(7.75), .12, ux(6.95), .48, .9, .905);
    f.c('chrome', ux(7.35), .06, .018, .018, .9, 1.2, 8);
    f.b('chrome', ux(7.35) - .015, .06, ux(7.35) + .015, .26, 1.18, 1.2);
    f.b('black', ux(9.6), .08, ux(9.0), .52, .9, .908);
    for (const [a, b] of [[10.23, 9.05], [6.4, 5.9]]) f.b('cabK', ux(a), 0, ux(b), .35, 1.5, 2.25);
    f.b('chrome', ux(9.6), 0, ux(9.0), .45, 1.45, 1.52); // hood
    col(5.24, 10.14, 10.23, 10.725, .9);
  }
  B('cabK', 5.25, 0, 8.93, 5.85, 2.25, 9.8);           // fridge column
  B('chrome', 5.85, 1.0, 9.0, 5.865, 1.6, 9.03);
  col(5.25, 8.93, 5.85, 9.8, 2.25);

  // paintings: guest bed, the living-room wall by the hall, the dining wall
  art(3, '+x', .251, 1.555, 1.3, .7, 1.4);
  art(0, '+x', 5.239, 4.95, 1.1, .8, 1.3);
  art(2, '+x', 5.239, 6.34, .8, 1.0, 1.2);

  // entrance hall
  rug(3.95, 8.2, 4.85, 9.9, 'rug2');
  plant(4.78, 4.55, 1.3);
  model('tallVase', 4.93, 6.6, '-x', { h: .62 });

  // ======================= FIRST FLOOR =======================
  L = 'f';
  // bedroom 1
  bed([.26, .75, 2.36, 2.55], '+x');
  stand([.26, .35, .66, .75], '+x'); stand([.26, 2.55, .66, 2.95], '+x');
  wardrobe([.26, 3.44, 2.63, 4.04], '-z');
  table([4.49, .3, 5.08, 2.27]);
  chair(4.22, .85, '+x'); chair(4.22, 1.75, '+x');
  rug(1.9, .95, 3.3, 2.35, 'rug2');

  // bathroom and shower room
  shower(.26, 4.21, 1.17, 5.68, 1.17);
  bathroomSet(5.688, '-z', [['toilet', 1.44, 1.84, .6], ['bidet', 2.08, 2.48, .55], ['vanity', 2.72, 3.47, .48]]);
  bathroomSet(5.936, '+z', [['toilet', .52, .92, .6], ['bidet', 1.19, 1.59, .55], ['vanity', 1.85, 2.54, .48]]);

  // bedroom 2
  bed([7.04, .3, 8.85, 2.4], '+z');
  stand([6.64, .3, 7.04, .7], '+z'); stand([8.85, .3, 9.25, .7], '+z');
  wardrobe([5.24, .3, 5.84, 2.32], '+x');
  table([7.73, 3.24, 10.22, 3.735]);
  chair(8.5, 2.98, '+z'); chair(9.85, 2.98, '+z');
  rug(6.75, 1.4, 9.15, 2.85);

  // bedroom 3
  bed([7.14, 3.94, 8.93, 6.04], '+z');
  stand([6.74, 3.94, 7.14, 4.34], '+z'); stand([8.93, 3.94, 9.33, 4.34], '+z');
  wardrobe([5.24, 3.94, 5.84, 5.9], '+x');
  table([7.73, 6.73, 10.22, 7.23]);
  chair(8.5, 6.48, '+z');
  rug(6.85, 5.0, 9.2, 6.3);

  // bedroom 4
  bed([7.01, 8.62, 8.8, 10.72], '-z');
  stand([6.61, 10.32, 7.01, 10.72], '-z'); stand([8.8, 10.32, 9.2, 10.72], '-z');
  wardrobe([5.24, 8.93, 5.84, 10.72], '+x');
  table([7.73, 7.39, 10.22, 7.89]);
  chair(8.5, 8.14, '-z'); chair(9.85, 8.14, '-z');
  rug(6.75, 8.35, 9.1, 9.75);

  // landing
  plant(4.8, 2.72, .75);

  // a painting above each bed
  art(1, '+x', .251, 1.65, 1.3, .7, 1.4);
  art(0, '+z', 7.945, .248, 1.4, .7, 1.4);
  art(2, '+z', 8.035, 3.891, 1.2, .8, 1.35);
  art(3, '-z', 7.905, 10.725, 1.4, .7, 1.4);

  // a picture frame on each bedroom desk
  model('frame', 9.4, 3.55, '-z', { y: .76, h: .3 });
  model('frame', 9.4, 7.05, '-z', { y: .76, h: .3 });
  model('frame', 9.4, 7.57, '+z', { y: .76, h: .3 });

  return models;
}
