// Villa Ajdini — furniture, placed from the furniture plans (sheets 004 / 005).
// Same units and axes as villa.js: metres, x across the sheet, z down the sheet.
// Every piece is built in a local frame: u runs along its back wall, v runs out
// from the back wall towards its front ("face" = the way the front looks: +x -x +z -z).

// Real models (Poly Haven CC0, Wayfair CC0) are placed where the plans put each piece; the old block
// versions stay behind as ink only ('ink' = drawn as outlines in the plan drawing, never as solid).
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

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
  const F = { g: LV.g.floor + .003, f: LV.f.floor + .003, s: 0 };
  const G = { g: 'ground', f: 'first', s: 'site' };
  let L = 'g';
  let INK = false;
  const ink = fn => { INK = true; fn(); INK = false; };
  const m = mat => (INK ? 'ink' : mat);
  // models: native front assumed +z, long side along x, real-world size unless h (height) is given
  const models = [];
  const model = (kind, x, z, face = '+z', o = {}) => models.push({ file: MODEL[kind], grp: G[L], x, z, rot: ROT[face], ...o, y: F[L] + (o.y || 0), cord: o.cord && F[L] + o.cord });

  const B = (mat, x0, y0, z0, x1, y1, z1) => put(G[L], m(mat), box(x0, F[L] + y0, z0, x1, F[L] + y1, z1));
  // soft, rounded box (cushions, mattresses, upholstery)
  const RB = (mat, x0, y0, z0, x1, y1, z1, r = .04, seg = 3) => {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    const g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
    g.translate((x0 + x1) / 2, F[L] + (y0 + y1) / 2, (z0 + z1) / 2);
    put(G[L], m(mat), worldUV(g));
  };
  // stuffed fabric. crown: how far the middle swells, crease: depth of the folds, pinch: how much the sides
  // draw in between the corners (scatter cushions). A different seed gives every piece its own folds.
  let seed = 1;
  const SOFT = (mat, x0, y0, z0, x1, y1, z1, { r = .05, crown = .02, crease = .004, pinch = 0, cell = .05, sag = 0, turn = 0, tilt = 0 } = {}) => {
    const h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], thin = h.indexOf(Math.min(...h)), k = ++seed * 1.37;
    const seg = h.map(v => Math.max(3, Math.min(44, Math.round(2 * v / cell))));
    let g = new THREE.BoxGeometry(2, 2, 2, ...seg);
    for (const a of ['uv', 'normal']) g.deleteAttribute(a);
    g = mergeVertices(g, 1e-4);
    const p = g.attributes.position, rr = h.map(v => Math.min(r, v * .98));
    const R = Math.min(...rr);
    for (let i = 0; i < p.count; i++) {
      const c = [p.getX(i), p.getY(i), p.getZ(i)], q = c.map((v, a) => Math.sign(v) * (1 - Math.pow(1 - Math.abs(v), 1.35)) * h[a]);
      const inn = q.map((v, a) => Math.max(-(h[a] - R), Math.min(h[a] - R, v)));
      let d = q.map((v, a) => v - inn[a]); const l = Math.hypot(...d) || 1; d = d.map(v => v / l);
      const o = inn.map((v, a) => v + d[a] * R);
      // the two long directions, -1..1
      const [a, b] = [0, 1, 2].filter(v => v !== thin), u = q[a] / h[a], v = q[b] / h[b];
      const dome = (1 - u * u) * (1 - v * v), W = o[a] + k * 3.1, V = o[b] - k * 1.7;
      const corner = Math.pow(Math.max(Math.abs(u), Math.abs(v)), 3);
      // long folds running in from the edges, finer ones on top
      const fold = Math.sin(W * 13 + 2.2 * Math.sin(V * 7 + k)) * Math.sin(V * 9 + 1.7 * Math.sin(W * 6 - k)) * (.35 + .65 * corner) + .45 * Math.sin((W + V) * 27 + 2 * Math.sin(W * 11));
      const s = Math.sign(q[thin]) * (Math.abs(q[thin]) / h[thin]);
      if (pinch) { const thinner = Math.pow(Math.max(0, (1 - Math.pow(Math.abs(u), 2.6)) * (1 - Math.pow(Math.abs(v), 2.6))), .42); o[thin] *= .1 + .9 * thinner; o[a] *= 1 - pinch * (1 - v * v); o[b] *= 1 - pinch * (1 - u * u); }
      o[thin] += s * (crown * dome + crease * fold * (pinch ? .3 + .7 * dome : 1));
      if (sag) o[1] -= sag * dome * (q[1] > 0 ? 1 : 0);
      p.setXYZ(i, ...o);
    }
    if (tilt) g.rotateZ(tilt);
    if (turn) g.rotateY(turn);
    g.computeVertexNormals();
    g.translate((x0 + x1) / 2, F[L] + (y0 + y1) / 2, (z0 + z1) / 2);
    // the weave follows the main side it lies on
    g = g.toNonIndexed(); put(G[L], m(mat), worldUV(g));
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
    const soft = (mat, u0, v0, u1, v1, y0, y1, o) => {
      const [ax, az] = P(u0, v0), [bx, bz] = P(u1, v1);
      SOFT(mat, Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz), o);
    };
    const c = (mat, u, v, r0, r1, y0, y1, seg) => { const [x, z] = P(u, v); cyl(mat, x, z, r0, r1, y0, y1, seg); };
    const s = (mat, u, v, y, r, sy) => { const [x, z] = P(u, v); ball(mat, x, y, z, r, sy); };
    return { W, D, b, rb, soft, c, s, P };
  };

  // ---------- pieces ----------
  const bed = (r, face) => {
    const f = frame(...r, face), { W, D } = f;
    f.rb('fabric', 0, 0, W, .1, .05, 1.2, .045);             // upholstered headboard
    f.rb('fabric2', .02, .1, W - .02, D, .1, .33, .03);       // upholstered base
    for (const u of [.06, W - .12]) for (const v of [.16, D - .1]) f.b('walnut', u, v, u + .06, v + .06, 0, .1);
    f.rb('linen', .03, .12, W - .03, D - .01, .31, .52, .05); // mattress
    f.soft('duvet', -.03, .7, W + .03, D + .03, .36, .6, { r: .07, crown: .035, crease: .011, cell: .055 }); // duvet falling over the sides
    f.soft('throw', -.045, D - .62, W + .045, D - .12, .34, .665, { r: .07, crown: .03, crease: .004, cell: .05 }); // throw at the foot
    const n = W > 1.3 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const a = .1 + i * (W - .2) / n + .03, b = .1 + (i + 1) * (W - .2) / n - .03;
      f.soft('linen', a, .12, b, .3, .52, .95, { r: .08, crown: .02, crease: .007, pinch: .05, cell: .045 }); // sleeping pillows, propped up
      f.soft('linen', a + .03, .28, b - .03, .7, .52, .7, { r: .08, crown: .02, crease: .007, pinch: .05, cell: .045 });
    }
    f.soft('throw', W / 2 - .24, .52, W / 2 + .2, .7, .56, .97, { r: .07, crown: .02, crease: .006, pinch: .07, cell: .04, turn: .1 }); // cushion
    col(...r, .6);
  };
  // nightstand: real side table with a brass lamp on top
  let stands = 0;
  const stand = (r, face) => {
    const f = frame(...r, face), { W, D } = f;
    ink(() => f.b('walnut', 0, 0, W, D, .06, .5));
    const [x, z] = f.P(W / 2, D / 2);
    model('side', x, z, face, { h: .55 });
    const [lx, lz] = f.P(W / 2, D / 2 - .03);
    cyl('brass', lx, lz, .07, .07, .55, .57);
    cyl('brass', lx, lz, .01, .01, .57, .82, 6);
    cyl('shade', lx, lz, .15, .1, .74, .96, 32);
    // what lies by a bed: a book, a glass of water
    const [bx, bz] = f.P(W / 2 + (W > .39 ? .1 : .08), D / 2 + .12); book(++stands % 2 ? 'throw' : 'cabK', bx, .55, bz, .11, .17, .022, stands * .7);
    if (stands % 2) { const [gx, gz] = f.P(W / 2 - .11, D / 2 + .12); turn('glass', gx, .55, gz, [[0, .004], [.027, 0], [.032, .09], [.03, .09], [.026, .008], [0, .009]]); }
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
    RB(top, x0, h - .04, z0, x1, h, z1, .008, 1);
    for (const x of [x0 + .05, x1 - .11]) for (const z of [z0 + .05, z1 - .11]) RB(top, x, 0, z, x + .06, h - .04, z + .06, .006, 1);
    col(...r, h);
  };
  const sofa = (r, face) => {
    const f = frame(...r, face), { W, D } = f;
    f.b('walnut', .06, .06, W - .06, D - .06, 0, .09);                 // recessed plinth
    f.rb('fabric', .012, .012, W - .012, .22, .1, .8, .06);              // back frame (a little inside the arms)
    f.rb('fabric', 0, 0, .18, D, .09, .63, .07); f.rb('fabric', W - .18, 0, W, D, .09, .63, .07); // arms
    const n = Math.max(2, Math.round((W - .36) / .7));
    for (let i = 0; i < n; i++) {
      const a = .18 + (W - .36) * i / n + .006, b = .18 + (W - .36) * (i + 1) / n - .006;
      f.rb('fabric2', a, .2, b, D - .03, .09, .3, .03);
      f.soft('fabric2', a, .2, b, D - .01, .29, .47, { r: .05, crown: .014, crease: .005, cell: .05, sag: .012 }); // seat cushion
      f.soft('fabric2', a + .005, .19, b - .005, .4, .44, .88, { r: .07, crown: .03, crease: .007, pinch: .02, cell: .05 }); // back cushion
    }
    f.soft('throw', .24, .37, .7, .56, .45, .9, { r: .07, crown: .02, crease: .006, pinch: .07, cell: .04, turn: .22 }); f.soft('rug2', .6, .4, 1.02, .57, .45, .85, { r: .07, crown: .02, crease: .006, pinch: .07, cell: .04, turn: -.12 });
    f.soft('throw', W - .72, .37, W - .27, .55, .45, .89, { r: .07, crown: .02, crease: .006, pinch: .07, cell: .04, turn: -.3 });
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
  const rug = (x0, z0, x1, z1, mat = 'rug') => RB(mat, x0, 0, z0, x1, .014, z1, .006, 1);
  // a writing desk that is in use: lamp, open notebook, books, a cup of pencils. (lx, lz): lamp, (nx, nz): notebook
  const desk = (r, lx, lz, nx, nz, a, c = 'throw') => {
    table(r); const y = .76;
    cyl('brass', lx, lz, .075, .07, y, y + .018, 28); cyl('brass', lx, lz, .007, .007, y, y + .34, 8); cyl('shade', lx, lz, .12, .08, y + .27, y + .43, 28);
    for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(.15, .008, .21); g.rotateZ(s * -.05); g.translate(s * .076, .006, 0); worldUV(g); g.rotateY(a); g.translate(nx, F[L] + y, nz); put(G[L], m('linen'), g); }
    const px = nx + Math.cos(a) * .24, pz = nz - Math.sin(a) * .24;
    turn('potT', px, y, pz, [[0, 0], [.034, 0], [.036, .1], [.032, .1], [.03, .01], [0, .01]]);
    for (const [dx, dz, h] of [[.012, 0, .17], [-.01, .012, .185], [0, -.014, .16]]) { const g = new THREE.CylinderGeometry(.0035, .0035, h, 6); g.rotateZ(dx * 9); g.rotateX(dz * 9); g.translate(px + dx, F[L] + y + h / 2 + .008, pz + dz); put(G[L], m('oak'), worldUV(g)); }
    const bx = nx - Math.cos(a) * .32, bz = nz + Math.sin(a) * .32;
    book(c, bx, y, bz, .17, .24, .03, a + .15); book('cabK', bx, y + .03, bz, .15, .22, .022, a - .2);
  };
  // turned pieces: bowls, bottles, glasses. pts: [radius, height] from the foot up
  const turn = (mat, x, y, z, pts) => { const g = new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), 28); g.translate(x, F[L] + y, z); put(G[L], m(mat), worldUV(g)); };
  const bowl = (mat, x, y, z, R, h) => turn(mat, x, y, z, [[0, .004], [R * .45, 0], [R * .5, .008], [R * .82, h * .5], [R, h], [R * .97, h + .003], [R * .93, h], [R * .76, h * .52], [R * .4, .02], [0, .016]]);
  const fruit = (mat, x, y, z, r, long = 1) => { const g = new THREE.SphereGeometry(r, 14, 10); g.scale(1, .94, long); g.rotateY(x * 40); g.translate(x, F[L] + y, z); put(G[L], m(mat), worldUV(g)); };
  // a book lying flat: cover, page block, turned a little
  const book = (mat, x, y, z, w, d, h, a) => {
    for (const [mt, bw, bd, y0, y1, dx] of [[mat, w, d, 0, .003, 0], [mat, w, d, h - .003, h, 0], ['linen', w - .01, d - .012, .003, h - .003, .002], [mat, .004, d, 0, h, -w / 2 + .002]]) {
      const g = new THREE.BoxGeometry(bw, y1 - y0, bd); g.translate(dx, (y0 + y1) / 2, 0); worldUV(g); g.rotateY(a); g.translate(x, F[L] + y, z); put(G[L], m(mt), g);
    }
  };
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
    const at = (u, v) => f.P(u, v);
    { const [x, z] = at(.1, .16); turn('potT', x, .86, z, [[0, 0], [.03, 0], [.032, .11], [.012, .13], [.012, .15], [0, .15]]); f.b('brass', .092, .15, .108, .21, 1.01, 1.02); }
    { const [x, z] = at(W - .09, .13); turn('ceramic', x, .86, z, [[0, 0], [.033, 0], [.036, .1], [.032, .1], [.03, .01], [0, .01]]);
      for (const [d, mt] of [[-.01, 'throw'], [.012, 'cabK']]) { const g = new THREE.CylinderGeometry(.004, .004, .17, 6); g.rotateZ(d * 12); g.translate(x + d, F[L] + .955, z + d); put(G[L], m(mt), worldUV(g)); } }
    col(...r, .86);
  };
  // a bath towel thrown over the glass, a mat in front
  const towelOver = (x, z0, z1, mat) => {
    SOFT(mat, x + .012, 1.22, z0, x + .034, 2.012, z1, { r: .01, crown: 0, crease: .006, cell: .045 });
    SOFT(mat, x - .034, 1.5, z0, x - .012, 2.012, z1, { r: .01, crown: 0, crease: .006, cell: .045 });
    RB(mat, x - .034, 1.996, z0 + .002, x + .034, 2.018, z1 - .002, .01);
  };
  const mat = (x0, z0, x1, z1, c = 'linen') => SOFT(c, x0, 0, z0, x1, .022, z1, { r: .01, crown: 0, crease: .002, cell: .06 });
  const shower = (x0, z0, x1, z1, openX) => {
    B('ceramic', x0, 0, z0, x1, .05, z1);
    put(G[L], 'glass', box(openX - .01, F[L] + .05, z0, openX + .01, F[L] + 2.0, z0 + (z1 - z0) * .55));
    B('chrome', openX - .015, 1.98, z0, openX + .015, 2.0, z0 + (z1 - z0) * .55);
    cyl('chrome', x0 + .12, (z0 + z1) / 2, .1, .1, 2.0, 2.02, 16);
    B('chrome', x0, 2.03, (z0 + z1) / 2 - .01, x0 + .12, 2.05, (z0 + z1) / 2 + .01);
    colliders.push({ x0: openX - .02, x1: openX + .02, z0, z1: z0 + (z1 - z0) * .55, y0: F[L], y1: F[L] + 2 });
  };
  // glazed tiles round a bathroom: chest high, higher in the shower, stone on the floor. win / door: gaps along z
  const tiled = (z0, z1, win, door, wet, sill = 1.2) => {
    const X0 = .251, X1 = 3.542, d = .012, h = 1.25, H = 2.25, cap = (x0, z0, x1, z1, y = h) => RB('trav', x0, y, z0, x1, y + .025, z1, .004, 1);
    const w = wet ? 1.17 : X0;
    B('trav', X0, -.002, z0, X1, .005, z1);
    for (const [a, b] of [[z0, z0 + d], [z1 - d, z1]]) {
      if (wet) B('zellige', X0, 0, a, w, H, b);
      B('zellige', w, 0, a, X1, h, b); cap(w, a === z0 ? a : a - .006, X1, a === z0 ? b + .006 : b);
    }
    const top = wet ? H : h;
    B('zellige', X0, 0, z0, X0 + d, sill, z1); B('zellige', X0, sill, z0, X0 + d, top, win[0]); B('zellige', X0, sill, win[1], X0 + d, top, z1);
    for (const [a, b] of [[z0, door[0] - .06], [door[1] + .06, z1]]) if (b > a + .02) { B('zellige', X1 - d, 0, a, X1, h, b); cap(X1 - d - .006, a, X1, b); }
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
  desk([4.39, .5, 4.99, 2.95], 4.8, .78, 4.66, 2.1, Math.PI / 2);
  chair(4.12, 1.0, '+x'); chair(4.12, 2.1, '+x');
  rug(1.9, .9, 3.4, 2.25, 'rug2');

  tiled(4.193, 5.688, [4.74, 5.538], [4.493, 5.291], true); tiled(5.939, 6.938, [5.964, 6.762], [6.137, 6.938], false);
  // bathroom (shower left, fixtures on the wall towards the WC)
  shower(.26, 4.21, 1.17, 5.68, 1.17);
  bathroomSet(5.688, '-z', [['toilet', 1.44, 1.84, .6], ['bidet', 2.08, 2.48, .55], ['vanity', 2.72, 3.47, .48]]);
  towelOver(1.17, 4.42, 4.86, 'linen'); mat(1.3, 4.36, 1.85, 4.98); mat(2.75, 4.62, 3.42, 5.1, 'cabK');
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
    for (const u of [0, W - .45]) {                                // tall cabinets: carcass, two doors with fine gaps, slim pulls
      f.b('cab', u, 0, u + .45, D - .02, 0, 2.3);
      for (const [y0, y1] of [[.08, .9], [.905, 2.29]]) f.rb('cab', u + .003, D - .02, u + .447, D, y0, y1, .003);
      const h = u ? u + .03 : .42; for (const y of [.7, 1.0]) f.b('brass', h - .004, D, h + .004, D + .018, y, y + .14);
    }
    f.b('walnut', .45, 0, W - .45, D, 1.95, 2.0);
    f.b('black', W / 2 - .75, .02, W / 2 + .75, .06, 1.0, 1.85);
    const [cx, cz] = f.P(W / 2, 0);
    model('console', cx, cz, '+x', { align: 'back' });
    col(5.24, .31, 5.62, 3.84, 2.3);
  }
  plant(5.62, 4.25, 1.5); plant(9.93, 4.2, 1.3);
  // traces of people: books on the coffee table and the shelf, a throw left on the sofa, a basket with a blanket
  book('cabK', 8.5, .4, 2.1, .24, .3, .035, .2); book('linen', 8.49, .435, 2.09, .21, .27, .024, -.12); book('throw', 8.5, .459, 2.1, .16, .22, .02, .5);
  bowl('walnut', 8.32, .4, 1.86, .1, .05);
  { let z = 1.55; for (const [mt, w, h] of [['throw', .03, .21], ['linen', .022, .24], ['cabK', .035, .19], ['duvet', .026, .23], ['walnut', .03, .2], ['linen', .024, .22], ['throw', .02, .18]]) { RB(mt, 5.27, 2.0, z, 5.44, 2.0 + h, z + w, .003, 1); z += w + .002; } }
  bowl('ceramic', 5.36, 2.0, 2.3, .11, .08); turn('potT', 5.36, 2.0, 2.62, [[0, 0], [.05, 0], [.085, .08], [.075, .16], [.035, .21], [.04, .24], [.032, .24], [.028, .2], [0, .19]]);
  SOFT('rug2', 9.72, .44, .5, 10.23, .67, 1.12, { r: .05, crown: .012, crease: .012, cell: .04 });
  turn('basket', 6.72, 0, .62, [[0, 0], [.17, 0], [.21, .12], [.2, .3], [.185, .3], [.19, .12], [.15, .02], [0, .02]]);
  SOFT('fabric2', 6.56, .16, .48, 6.88, .38, .77, { r: .08, crown: .03, crease: .02, cell: .035, turn: .5 });

  // dining for eight
  table([6.65, 5.26, 8.64, 6.17]);
  for (const x of [7.05, 7.65, 8.25]) { chair(x, 5.0, '+z'); chair(x, 6.43, '-z'); }
  chair(6.39, 5.72, '+x'); chair(8.9, 5.72, '-x');
  pendant(7.25, 5.72); pendant(8.05, 5.72);
  model('vase', 7.4, 5.72, '+z', { y: .76, h: .28 });
  // a linen runner and a bowl of oranges and lemons
  RB('linen', 6.95, .76, 5.55, 8.34, .763, 5.89, .0015, 1);
  bowl('ceramic', 7.95, .763, 5.72, .17, .085);
  for (const [dx, dz, dy, k, a] of [[-.07, 0, .06, 'orange', 1], [.05, -.06, .06, 'orange', 1], [.05, .065, .06, 'lemon', 1.25], [-.01, .01, .115, 'orange', 1], [-.045, -.085, .075, 'lemon', 1.25]]) fruit(k, 7.95 + dx, .763 + dy, 5.72 + dz, k === 'lemon' ? .031 : .04, a);
  for (const [x, z] of [[8.42, 5.45], [8.36, 5.98]]) turn('glass', x, .76, z, [[0, .004], [.03, 0], [.036, .1], [.034, .1], [.029, .008], [0, .009]]);

  // kitchen: island with stools, run along the window wall, tall fridge
  B('cabK', 7.1, .1, 8.5, 9.0, .88, 9.0);
  B('black', 7.16, 0, 8.56, 8.94, .1, 8.94);                   // shadow-gap plinth
  for (let i = 0; i < 3; i++) {                                 // drawer fronts towards the stools
    const a = 7.1 + i * (1.9 / 3) + .003, b = 7.1 + (i + 1) * (1.9 / 3) - .003;
    for (const [y0, y1] of [[.12, .5], [.504, .86]]) B('cabK', a, y0, 8.488, b, y1, 8.5);
  }
  RB('trav', 7.04, .88, 8.27, 9.06, .92, 9.04, .005, 1);
  // on the island: a chopping board with lemons, a stack of plates
  RB('oak', 7.25, .92, 8.55, 7.7, .945, 8.83, .01, 2);
  fruit('lemon', 7.4, .976, 8.66, .031, 1.25); fruit('lemon', 7.47, .976, 8.74, .031, 1.25); fruit('lemon', 7.56, .976, 8.64, .031, 1.25);
  for (let i = 0; i < 5; i++) turn('ceramic', 8.75, .92 + i * .011, 8.7, [[0, 0], [.07, 0], [.13, .016], [.128, .019], [.07, .005], [0, .005]]);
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
    // by the window: oil bottles, jars, a crock of wooden spoons
    f.c('black', ux(8.75), .2, .033, .033, .9, 1.1, 20); f.c('black', ux(8.75), .2, .012, .012, 1.1, 1.19, 12);
    f.c('potT', ux(8.63), .26, .03, .03, .9, 1.07, 20); f.c('oak', ux(8.63), .26, .012, .012, 1.07, 1.1, 10);
    for (const [x, h] of [[6.72, .2], [6.58, .16], [6.46, .12]]) { f.c('ceramic', ux(x), .16, .052, .052, .9, .9 + h, 24); f.c('oak', ux(x), .16, .05, .05, .9 + h, .915 + h, 24); }
    f.c('potT', ux(8.42), .18, .055, .062, .9, 1.05, 24);
    for (const [dx, dv, h] of [[-.02, 0, .3], [.02, .015, .27], [0, -.02, .32]]) f.c('oak', ux(8.42) + dx, .18 + dv, .006, .006, .95, .9 + h, 8);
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
  // a slim console by the front door: mirror, lamp, a bowl for the keys, the post
  RB('oak', 4.8, .78, 8.68, 5.09, .82, 9.72, .008, 2);
  for (const z of [8.72, 9.64]) for (const x of [4.83, 5.04]) RB('oak', x, 0, z, x + .035, .78, z + .035, .005, 1);
  RB('oak', 4.82, .2, 8.7, 5.08, .222, 9.7, .006, 1);
  col(4.8, 8.68, 5.09, 9.72, .82);
  { const ring = (mat, r0, r1, x0, x1) => { const g = new THREE.CylinderGeometry(r1, r0, x1 - x0, 48); g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, F[L] + 1.52, 9.2); put(G[L], m(mat), worldUV(g)); };
    ring('oak', .37, .37, 5.062, 5.092); ring('mirror', .335, .335, 5.056, 5.062); }
  cyl('brass', 4.95, 8.88, .07, .065, .82, .838, 28); cyl('brass', 4.95, 8.88, .008, .008, .838, 1.12, 8); cyl('shade', 4.95, 8.88, .125, .085, 1.08, 1.26, 32);
  bowl('ceramic', 4.95, .82, 9.22, .1, .06);
  book('cabK', 4.94, .82, 9.52, .17, .24, .028, .1); book('linen', 4.94, .848, 9.52, .15, .21, .02, -.15);
  turn('basket', 4.95, .222, 9.42, [[0, 0], [.1, 0], [.125, .1], [.12, .24], [.108, .24], [.112, .1], [.09, .015], [0, .015]]);
  SOFT('throw', 4.87, .32, 9.34, 5.03, .5, 9.5, { r: .06, crown: .02, crease: .014, cell: .03, turn: .3 });
  RB('walnut', 4.85, .222, 8.86, 4.95, .3, 9.1, .03, 3); RB('walnut', 4.97, .222, 8.88, 5.06, .3, 9.12, .03, 3);   // a pair of shoes
  // coat hooks between the doors, a straw hat and a linen shirt left on them
  RB('oak', 3.692, 1.68, 5.42, 3.712, 1.76, 6.02, .006, 1);
  for (const z of [5.5, 5.64, 5.8, 5.94]) RB('brass', 3.712, 1.69, z - .008, 3.755, 1.706, z + .008, .005, 1);
  { const g = new THREE.LatheGeometry([[0, .115], [.07, .11], [.09, .08], [.1, .02], [.19, 0], [.195, .006], [.1, .028], [0, .1]].map(q => new THREE.Vector2(...q)), 32); g.rotateZ(-Math.PI / 2 + .12); g.translate(3.725, F[L] + 1.62, 5.52); put(G[L], 'basket', worldUV(g)); }
  SOFT('linen', 3.715, .98, 5.76, 3.765, 1.7, 6.0, { r: .022, crown: .012, crease: .02, cell: .035 });

  // flat ceiling lamps where little daylight comes in (their light is part of the calculated light)
  const ceilingLamp = (x, z, c) => {
    // they hang on the ceiling, so they go when it is lifted off
    for (const [mat, r0, r1, y0, y1] of [['brass', .19, .19, c - .02, c], ['shade', .16, .18, c - .08, c - .02]]) {
      const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, 32); g.translate(x, F[L] + (y0 + y1) / 2, z); put(L === 'g' ? 'first' : 'roof', mat, worldUV(g));
    }
  };
  for (const [x, z] of [[4.39, 5.6], [4.39, 9.3], [1.9, 4.9], [1.9, 6.44], [3.03, 7.8], [2.6, 2.1]]) ceilingLamp(x, z, 2.98);

  // ======================= FIRST FLOOR =======================
  L = 'f';
  for (const [x, z] of [[4.39, 4.9], [3.7, 9.0], [1.9, 4.9], [1.9, 6.5], [2.7, 2.0], [7.95, 1.9], [7.95, 5.45], [7.95, 9.2]]) ceilingLamp(x, z, 2.81);
  // bedroom 1
  bed([.26, .75, 2.36, 2.55], '+x');
  stand([.26, .35, .66, .75], '+x'); stand([.26, 2.55, .66, 2.95], '+x');
  wardrobe([.26, 3.44, 2.63, 4.04], '-z');
  desk([4.49, .3, 5.08, 2.27], 4.88, .5, 4.75, 1.72, Math.PI / 2, 'duvet');
  chair(4.22, .85, '+x'); chair(4.22, 1.75, '+x');
  rug(1.9, .95, 3.3, 2.35, 'rug2');

  // bathroom and shower room
  tiled(4.19, 5.688, [4.738, 5.538], [4.239, 5.037], true); tiled(5.936, 7.183, [5.962, 6.759], [6.134, 6.935], false);
  shower(.26, 4.21, 1.17, 5.68, 1.17);
  bathroomSet(5.688, '-z', [['toilet', 1.44, 1.84, .6], ['bidet', 2.08, 2.48, .55], ['vanity', 2.72, 3.47, .48]]);
  towelOver(1.17, 4.42, 4.86, 'throw'); mat(1.3, 4.36, 1.85, 4.98); mat(2.75, 4.62, 3.42, 5.1);
  bathroomSet(5.936, '+z', [['toilet', .52, .92, .6], ['bidet', 1.19, 1.59, .55], ['vanity', 1.85, 2.54, .48]]);

  // bedroom 2
  bed([7.04, .3, 8.85, 2.4], '+z');
  stand([6.64, .3, 7.04, .7], '+z'); stand([8.85, .3, 9.25, .7], '+z');
  wardrobe([5.24, .3, 5.84, 2.32], '+x');
  desk([7.73, 3.24, 10.22, 3.735], 8.0, 3.55, 8.55, 3.44, Math.PI);
  chair(8.5, 2.98, '+z'); chair(9.85, 2.98, '+z');
  rug(6.75, 1.4, 9.15, 2.85);

  // bedroom 3
  bed([7.14, 3.94, 8.93, 6.04], '+z');
  stand([6.74, 3.94, 7.14, 4.34], '+z'); stand([8.93, 3.94, 9.33, 4.34], '+z');
  wardrobe([5.24, 3.94, 5.84, 5.9], '+x');
  desk([7.73, 6.73, 10.22, 7.23], 8.0, 7.05, 8.55, 6.93, Math.PI, 'cabK');
  chair(8.5, 6.48, '+z');
  rug(6.85, 5.0, 9.2, 6.3);

  // bedroom 4
  bed([7.01, 8.62, 8.8, 10.72], '-z');
  stand([6.61, 10.32, 7.01, 10.72], '-z'); stand([8.8, 10.32, 9.2, 10.72], '-z');
  wardrobe([5.24, 8.93, 5.84, 10.72], '+x');
  desk([7.73, 7.39, 10.22, 7.89], 8.0, 7.57, 8.55, 7.69, 0, 'duvet');
  chair(8.5, 8.14, '-z'); chair(9.85, 8.14, '-z');
  rug(6.75, 8.35, 9.1, 9.75);

  // landing: a runner, a bench to sit on by the window, pictures
  plant(4.8, 2.72, .75);
  rug(3.98, 3.1, 4.8, 7.0, 'rug2');
  table([4.62, 8.72, 5.08, 10.1], .42);
  SOFT('fabric2', 4.63, .42, 8.74, 5.07, .5, 10.08, { r: .035, crown: .008, crease: .004, cell: .06 });
  SOFT('throw', 4.9, .5, 8.8, 5.07, .9, 9.22, { r: .07, crown: .02, crease: .006, pinch: .07, cell: .04 }); SOFT('rug2', 4.86, .5, 9.18, 5.04, .86, 9.56, { r: .07, crown: .02, crease: .006, pinch: .07, cell: .04, turn: .12 });
  SOFT('duvet', 4.6, .43, 9.72, 5.075, .53, 10.0, { r: .03, crown: .006, crease: .01, cell: .04 });
  book('cabK', 4.76, .5, 9.42, .15, .21, .026, .4);
  art(1, '-x', 5.088, 9.41, 1.0, .7, 1.25);
  art(0, '+z', 3.0, 7.333, .95, .7, 1.25);
  art(3, '+x', 3.693, 5.58, .72, .55, 1.4);

  // a painting above each bed
  art(1, '+x', .251, 1.65, 1.3, .7, 1.4);
  art(0, '+z', 7.945, .248, 1.4, .7, 1.4);
  art(2, '+z', 8.035, 3.891, 1.2, .8, 1.35);
  art(3, '-z', 7.905, 10.725, 1.4, .7, 1.4);

  // a picture frame on each bedroom desk
  model('frame', 9.4, 3.55, '-z', { y: .76, h: .3 });
  model('frame', 9.4, 7.05, '-z', { y: .76, h: .3 });
  model('frame', 9.4, 7.57, '+z', { y: .76, h: .3 });

  // ======================= OUTSIDE =======================
  L = 's';
  // loungers (frames in site.js): thick cushions, folded towels, a towel left lying, a straw hat
  const y = .02; let k = 0;
  for (const zc of [.6, 5.0, 9.4]) for (const s of [-.45, .45]) {
    const z = zc + s; k++;
    SOFT('fabric2', 30.12, y + .295, z - .32, 31.52, y + .385, z + .32, { r: .035, crown: .008, crease: .004, cell: .06 });
    SOFT('fabric2', 31.29, y + .625, z - .32, 32.09, y + .71, z + .32, { r: .035, crown: .008, crease: .004, cell: .06, tilt: .85 });
    if (k === 1 || k === 4) SOFT(k === 1 ? 'throw' : 'cabK', 30.3, y + .384, z - .24, 31.2, y + .402, z + .3, { r: .008, crown: 0, crease: .009, cell: .045, turn: .09 });
    if (k === 2 || k === 6) for (let i = 0; i < 3; i++) SOFT(['linen', 'cabK', 'linen'][i], 30.32 + i * .006, y + .386 + i * .045, z - .17, 30.6 - i * .004, y + .434 + i * .045, z + .17, { r: .022, crown: .004, crease: .002, cell: .04 });
    if (k === 5) turn('basket', 30.75, y + .39, z, [[0, .125], [.07, .12], [.09, .09], [.1, .02], [.2, 0], [.205, .006], [.1, .028], [0, .11]]);
  }
  for (const [zc, c] of [[1.85, 'glass'], [6.25, 'ceramic'], [10.65, 'glass']]) turn(c, 31.2, y + .43, zc, [[0, .004], [.03, 0], [.036, .12], [.034, .12], [.029, .008], [0, .009]]);
  book('throw', 31.1, y + .43, 6.18, .13, .2, .025, .6);
  // a towel hanging on the edge of the pool side, a pair of sandals
  for (const d of [0, .12]) { SOFT('walnut', 29.72, y, 3.0 + d, 29.96, y + .022, 3.09 + d, { r: .01, crown: 0, crease: 0, cell: .04, turn: .2 - d }); }
  // the long table under the pavilion, laid for lunch
  const cx = 14.2, tz = -8.175, ty = .78;
  SOFT('linen', cx - 1.2, ty - .002, tz - .19, cx + 1.0, ty + .006, tz + .19, { r: .003, crown: 0, crease: .0015, cell: .06 });
  const plate = (x, z) => { turn('ceramic', x, ty, z, [[0, 0], [.08, 0], [.135, .018], [.132, .022], [.08, .006], [0, .006]]); turn('ceramic', x, ty + .01, z, [[0, 0], [.05, 0], [.1, .016], [.098, .019], [.05, .005], [0, .005]]); };
  const cup = (x, z) => turn('glass', x, ty, z, [[0, .004], [.03, 0], [.037, .105], [.035, .105], [.029, .008], [0, .009]]);
  for (const x of [cx - 1.0, cx - .1, cx + .8]) for (const s of [-1, 1]) { plate(x, tz + s * .35); cup(x + .19, tz + s * .27); SOFT(s > 0 ? 'cabK' : 'throw', x - .26, ty, tz + s * .35 - .09, x - .17, ty + .014, tz + s * .35 + .09, { r: .005, crown: .002, crease: .002, cell: .03 }); }
  bowl('ceramic', cx - .35, ty + .005, tz, .18, .09);
  for (const [dx, dz, dy, c, a] of [[-.07, 0, .065, 'lemon', 1.25], [.05, -.06, .065, 'orange', 1], [.05, .065, .065, 'lemon', 1.25], [-.01, .01, .12, 'orange', 1]]) fruit(c, cx - .35 + dx, ty + dy, tz + dz, c === 'lemon' ? .031 : .038, a);
  turn('ceramic', cx + .3, ty + .005, tz, [[0, 0], [.05, 0], [.075, .07], [.06, .16], [.035, .2], [.045, .24], [.04, .24], [.03, .2], [0, .18]]);
  turn('oak', cx - .75, ty + .006, tz, [[0, 0], [.14, 0], [.145, .012], [.14, .02], [0, .02]]);
  SOFT('duvet', cx - .87, ty + .024, tz - .05, cx - .64, ty + .1, tz + .05, { r: .045, crown: .01, crease: .004, cell: .03, turn: .4 }); // a loaf of bread
  // seat pads on the chairs, one chair left pulled back is in site.js
  for (const x of [cx - 1.0, cx - .1, cx + .8]) for (const z of [tz - .825, tz + .825]) SOFT('fabric2', x - .2, .468, z - .2, x + .2, .505, z + .2, { r: .018, crown: .008, crease: .002, cell: .05 });
  // potted herbs on the outdoor worktop, split logs beside the wood grill
  for (const [x, h] of [[13.0, .12], [13.18, .1]]) turn('potT', x, .92, -10.85, [[0, 0], [h * .42, 0], [h * .6, h], [h * .52, h], [h * .5, h * .85], [0, h * .85]]);
  for (let i = 0; i < 14; i++) { const row = i < 5 ? 0 : i < 9 ? 1 : i < 12 ? 2 : 3, n = i - [0, 5, 9, 12][row]; const g = new THREE.CylinderGeometry(.052, .056, .42 + (i % 3) * .02, 9); g.rotateX(Math.PI / 2); g.rotateY((i % 4 - 1.5) * .04); g.translate(11.72 + (n + row * .5) * .108, .055 + row * .094, -10.2); put('site', 'barkT', worldUV(g)); }

  return models;
}
