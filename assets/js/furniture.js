// Villa Lalz — furniture, placed from the furniture plans (sheets 004 / 005).
// Same units and axes as villa.js: metres, x across the sheet, z down the sheet.
// Every piece is built in a local frame: u runs along its back wall, v runs out
// from the back wall towards its front ("face" = the way the front looks: +x -x +z -z).

export function furnish({ put, box, worldUV, colliders, LV, THREE }) {
  const F = { g: LV.g.floor + .003, f: LV.f.floor + .003 };
  const G = { g: 'ground', f: 'first' };
  let L = 'g';

  const B = (mat, x0, y0, z0, x1, y1, z1) => put(G[L], mat, box(x0, F[L] + y0, z0, x1, F[L] + y1, z1));
  const col = (x0, z0, x1, z1, h) => colliders.push({ x0, x1, z0, z1, y0: F[L], y1: F[L] + h });
  const cyl = (mat, x, z, r0, r1, y0, y1, seg = 18) => {
    const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, seg); g.translate(x, F[L] + (y0 + y1) / 2, z); put(G[L], mat, worldUV(g));
  };
  const ball = (mat, x, y, z, r, sy = 1) => {
    const g = new THREE.SphereGeometry(r, 16, 12); g.scale(1, sy, 1); g.translate(x, F[L] + y, z); put(G[L], mat, worldUV(g));
  };
  const frame = (x0, z0, x1, z1, face) => {
    const alongX = face[1] === 'z';
    const W = alongX ? x1 - x0 : z1 - z0, D = alongX ? z1 - z0 : x1 - x0;
    const P = (u, v) => face === '+z' ? [x0 + u, z0 + v] : face === '-z' ? [x1 - u, z1 - v] : face === '+x' ? [x0 + v, z1 - u] : [x1 - v, z0 + u];
    const b = (mat, u0, v0, u1, v1, y0, y1) => {
      const [ax, az] = P(u0, v0), [bx, bz] = P(u1, v1);
      B(mat, Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz));
    };
    const c = (mat, u, v, r0, r1, y0, y1, seg) => { const [x, z] = P(u, v); cyl(mat, x, z, r0, r1, y0, y1, seg); };
    const s = (mat, u, v, y, r, sy) => { const [x, z] = P(u, v); ball(mat, x, y, z, r, sy); };
    return { W, D, b, c, s };
  };

  // ---------- pieces ----------
  const bed = (r, face) => {
    const f = frame(...r, face), { W, D } = f;
    f.b('walnut', 0, 0, W, .06, 0, 1.15);                 // headboard frame
    f.b('fabric', .05, .06, W - .05, .12, .35, 1.08);      // upholstered panel
    f.b('walnut', .02, .06, W - .02, D, .08, .3);          // base
    for (const u of [.04, W - .1]) f.b('walnut', u, D - .1, u + .06, D - .04, 0, .08);
    f.b('linen', .05, .12, W - .05, D - .03, .3, .52);     // mattress
    f.b('duvet', .02, .7, W - .02, D - .01, .47, .56);     // duvet
    f.b('throw', .02, D - .55, W - .02, D + .005, .5, .585); // throw at the foot
    const n = W > 1.3 ? 2 : 1;
    for (let i = 0; i < n; i++) f.b('linen', .1 + i * (W - .2) / n + .03, .16, .1 + (i + 1) * (W - .2) / n - .03, .55, .52, .67);
    f.b('throw', W / 2 - .2, .55, W / 2 + .2, .65, .52, .68); // cushion
    col(...r, .6);
  };
  const stand = (r, face) => {
    const f = frame(...r, face), { W, D } = f;
    f.b('walnut', 0, 0, W, D, .06, .5);
    f.b('cab', .03, D - .005, W - .03, D + .004, .3, .46);
    f.c('brass', W / 2, D / 2 - .03, .07, .07, .5, .52);
    f.c('brass', W / 2, D / 2 - .03, .01, .01, .52, .78, 6);
    f.c('shade', W / 2, D / 2 - .03, .15, .1, .7, .92, 20);
    col(...r, .5);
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
  const chair = (x, z, face, mat = 'oak', seat = 'fabric') => {
    const f = frame(x - .23, z - .23, x + .23, z + .23, face);
    f.b(seat, .01, .01, .45, .45, .43, .48);
    f.b(mat, 0, 0, .46, .045, .48, .9);
    for (const u of [.02, .4]) for (const v of [.02, .4]) f.b(mat, u, v, u + .04, v + .04, 0, .43);
  };
  const table = (r, h = .76, top = 'oak') => {
    const [x0, z0, x1, z1] = r;
    B(top, x0, h - .04, z0, x1, h, z1);
    for (const x of [x0 + .05, x1 - .11]) for (const z of [z0 + .05, z1 - .11]) B(top, x, 0, z, x + .06, h - .04, z + .06);
    col(...r, h);
  };
  const sofa = (r, face) => {
    const f = frame(...r, face), { W, D } = f;
    f.b('walnut', .04, .04, W - .04, D - .04, 0, .1);
    f.b('fabric', 0, 0, W, .2, .1, .82);
    f.b('fabric', 0, 0, .17, D, .1, .62); f.b('fabric', W - .17, 0, W, D, .1, .62);
    const n = Math.max(2, Math.round((W - .34) / .7));
    for (let i = 0; i < n; i++) {
      const a = .17 + (W - .34) * i / n + .005, b = .17 + (W - .34) * (i + 1) / n - .005;
      f.b('fabric2', a, .2, b, D - .02, .1, .44);
      f.b('fabric2', a, .2, b, .38, .44, .8);
    }
    f.b('throw', .24, .36, .64, .48, .44, .82); f.b('throw', W - .64, .36, W - .24, .48, .44, .82);
    col(...r, .82);
  };
  const plant = (x, z, h = 1.4) => {
    cyl('pot', x, z, .16, .21, 0, .42);
    cyl('soil', x, z, .19, .19, .42, .44, 12);
    cyl('walnut', x, z, .02, .02, .44, h * .55, 6);
    ball('plant', x, h * .7, z, .32, 1.3); ball('plant', x + .12, h * .55, z - .08, .22); ball('plant', x - .1, h * .88, z + .06, .2);
    col(x - .2, z - .2, x + .2, z + .2, h);
  };
  const pendant = (x, z, ceil = 3.0, drop = 2.15) => {
    cyl('black', x, z, .006, .006, drop + .2, ceil, 4);
    cyl('shade', x, z, .2, .08, drop, drop + .22, 24);
  };
  const rug = (x0, z0, x1, z1, mat = 'rug') => B(mat, x0, 0, z0, x1, .012, z1);

  // bathroom fixtures, backs against a wall
  const toilet = (r, face) => {
    const f = frame(...r, face), { W } = f;
    f.b('ceramic', .04, 0, W - .04, .17, .38, .78);
    f.c('ceramic', W / 2, .4, .15, .19, 0, .38);
    f.c('ceramic', W / 2, .4, .19, .19, .38, .41);
    col(...r, .5);
  };
  const bidet = (r, face) => {
    const f = frame(...r, face), { W } = f;
    f.c('ceramic', W / 2, .32, .15, .19, 0, .4);
    f.c('chrome', W / 2, .1, .02, .02, .4, .48, 8);
    col(...r, .4);
  };
  const vanity = (r, face) => {
    const f = frame(...r, face), { W, D } = f;
    f.b('walnut', 0, 0, W, D, .15, .8);
    f.b('ceramic', -.01, 0, W + .01, D + .01, .8, .86);
    f.b('chrome', W / 2 - .2, .12, W / 2 + .2, D - .08, .861, .865);
    f.c('chrome', W / 2, .06, .015, .015, .86, 1.04, 8);
    f.b('chrome', W / 2 - .012, .06, W / 2 + .012, .2, 1.02, 1.04);
    f.b('mirror', .05, 0, W - .05, .015, 1.1, 1.95);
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
  table([7.6, 1.68, 8.9, 2.32], .4, 'walnut');
  {
    const f = frame(5.24, .31, 5.62, 3.84, '+x'), { W, D } = f;
    f.b('cab', 0, 0, W, D, 0, .5);
    f.b('cab', 0, 0, .45, D, .5, 2.3); f.b('cab', W - .45, 0, W, D, .5, 2.3);
    f.b('walnut', .45, 0, W - .45, D, 1.95, 2.0);
    f.b('black', W / 2 - .75, .04, W / 2 + .75, .08, .95, 1.8);
    col(5.24, .31, 5.62, 3.84, 2.3);
  }
  plant(5.62, 4.25, 1.5); plant(9.93, 4.2, 1.3);

  // dining for eight
  table([6.65, 5.26, 8.64, 6.17]);
  for (const x of [7.05, 7.65, 8.25]) { chair(x, 5.0, '+z'); chair(x, 6.43, '-z'); }
  chair(6.39, 5.72, '+x'); chair(8.9, 5.72, '-x');
  pendant(7.25, 5.72); pendant(8.05, 5.72);

  // kitchen: island with stools, run along the window wall, tall fridge
  B('cabK', 7.1, 0, 8.5, 9.0, .88, 9.0);
  B('trav', 7.04, .88, 8.27, 9.06, .92, 9.04);
  col(7.04, 8.27, 9.06, 9.04, .92);
  for (const x of [7.3, 7.75, 8.3, 8.75]) {
    cyl('black', x, 8.02, .16, .16, 0, .02); cyl('chrome', x, 8.02, .025, .025, .02, .72, 8); cyl('walnut', x, 8.02, .18, .18, .72, .77);
  }
  pendant(7.55, 8.65, 3.0, 2.05); pendant(8.55, 8.65, 3.0, 2.05);
  {
    const f = frame(5.24, 10.14, 10.23, 10.725, '-z'), { W, D } = f; // u runs from x=10.23 towards x=5.24
    f.b('cabK', 0, 0, W, D - .03, .1, .86);
    f.b('walnut', 0, 0, W, D - .08, 0, .1);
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

  // entrance hall
  rug(3.95, 8.2, 4.85, 9.9, 'rug2');
  plant(4.82, 4.5, 1.2);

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
  plant(4.8, 2.72, 1.3);
}
