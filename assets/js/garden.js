// Villa Lalz — plants built from photographed leaves (ambientCG, CC0): Italian cypress, olive, lavender, lawn tufts.
// Each plant is many small cut-out "cards" carrying a leaf photo. Leaf normals point out of the crown,
// so a tree is lit as one soft mass instead of a pile of flat cards.

// atlas rectangles [u0, v0, u1, v1] (v from the bottom); the spray / leaf runs from u0/v0 (base) to u1/v1 (tip)
const CY = [[.07, .40, .90, .70], [.03, .03, .93, .37], [.28, .73, .72, .94]]; // three sprays, tip to the right
const BLADE = i => [i / 9 + .01, .06, (i + 1) / 9 - .01, .94];               // nine grass blades, tip up

export function makeGarden(THREE, put, heightAt) {
  let seed = 7;
  const rnd = (a = 0, b = 1) => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return a + (b - a) * (((t ^ t >>> 14) >>> 0) / 4294967296);
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // a batch of quads that ends up as one geometry per material
  const batch = () => {
    const pos = [], nor = [], uv = [], idx = [];
    return {
      // centre-bottom c, along = base->tip direction, across = width direction, n = lighting normal
      quad(c, along, across, len, wid, r, n, alongIsU = true) {
        const k = pos.length / 3, a = along.clone().multiplyScalar(len), w = across.clone().multiplyScalar(wid / 2);
        const P = [c.clone().sub(w), c.clone().add(w), c.clone().add(w).add(a), c.clone().sub(w).add(a)];
        const [u0, v0, u1, v1] = r;
        const T = alongIsU ? [[u0, v0], [u0, v1], [u1, v1], [u1, v0]] : [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
        P.forEach((p, i) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(...T[i]); });
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      },
      flush(grp, mat) {
        if (!pos.length) return;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(idx);
        put(grp, mat, g);
      },
    };
  };
  const cyL = batch(), olL = batch(), blades = batch(), lavL = batch(), lavF = batch();
  const S = 'site';

  // a random unit vector perpendicular to d
  const perp = d => { const t = Math.abs(d.y) < .9 ? V(0, 1, 0) : V(1, 0, 0); return t.cross(d).normalize().applyAxisAngle(d, rnd(0, Math.PI * 2)); };
  // a lighting normal: mostly "out of the crown", a little towards the sky
  const crownN = (p, c) => p.clone().sub(c).setY((p.y - c.y) * .5).normalize().add(V(0, .35, 0)).normalize();

  // bark: a tapering, bending limb as a tube
  const limb = (pts, r0, r1, grp = S) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(curve, Math.max(4, pts.length * 3), 1, 7, false);
    const p = g.attributes.position, n = g.attributes.normal, segs = Math.max(4, pts.length * 3);
    for (let i = 0; i < p.count; i++) {
      const t = Math.floor(i / 8) / segs, r = r0 + (r1 - r0) * t, c = curve.getPointAt(Math.min(1, t));
      p.setXYZ(i, c.x + n.getX(i) * r, c.y + n.getY(i) * r, c.z + n.getZ(i) * r);
    }
    // bark texture: u around the limb, v along it (in metres)
    const uv = g.attributes.uv, len = curve.getLength();
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len * .9, uv.getY(i) * .5);
    put(grp, 'barkT', g);
  };

  // ---------- Italian cypress: a tight, tall flame of upward sprays ----------
  const cypress = (x, z, h) => {
    const y = heightAt(x, z), R = .55 + h * .03, base = y + .35;
    limb([V(x, y - .1, z), V(x, y + .5, z), V(x, y + 1.0, z)], .13, .1);
    const prof = t => R * (t < .1 ? .55 + 4.5 * t : 1) * Math.pow(1 - t, .75) * (1 + .08 * Math.sin(t * 19));
    // a dark core so the column reads as solid from afar
    const core = new THREE.LatheGeometry(Array.from({ length: 12 }, (_, i) => new THREE.Vector2(prof(i / 11) * .72, base + h * i / 11)), 10);
    core.translate(x, 0, z); put(S, 'cyCore', core);
    const n = Math.round(h * 90), c = V(x, base + h * .45, z);
    for (let i = 0; i < n; i++) {
      const t = Math.pow(rnd(), .85), a = rnd(0, Math.PI * 2), r = prof(t) * rnd(.6, 1.02);
      const p = V(x + Math.cos(a) * r, base + t * h, z + Math.sin(a) * r);
      const out = V(Math.cos(a), 0, Math.sin(a));
      const along = out.clone().multiplyScalar(rnd(.15, .45)).add(V(0, 1, 0)).normalize(); // sprays climb upward
      const len = rnd(.3, .5) * (1 - t * .35);
      cyL.quad(p.clone().addScaledVector(along, -len * .45), along, perp(along), len, len * .38, CY[Math.floor(rnd(0, 2.99))], crownN(p, c));
    }
  };

  // ---------- olive: a leaning, twisting trunk splitting into limbs; silvery leaf clusters ----------
  const olive = (x, z, s, y0) => {
    const y = y0 ?? heightAt(x, z);
    const lean = rnd(0, Math.PI * 2), lx = Math.cos(lean) * .35 * s, lz = Math.sin(lean) * .35 * s;
    const fork = V(x + lx, y + 1.25 * s, z + lz);
    limb([V(x, y - .15, z), V(x + lx * .2 + .05 * s, y + .5 * s, z + lz * .3), fork], .24 * s, .16 * s);
    const tips = [];
    const nl = 3 + Math.floor(rnd(0, 2));
    for (let i = 0; i < nl; i++) {
      const a = lean + i * Math.PI * 2 / nl + rnd(-.4, .4), out = rnd(.9, 1.6) * s;
      const mid = V(fork.x + Math.cos(a) * out * .45, fork.y + rnd(.5, .8) * s, fork.z + Math.sin(a) * out * .45);
      const end = V(fork.x + Math.cos(a) * out, fork.y + rnd(1.1, 1.6) * s, fork.z + Math.sin(a) * out);
      limb([fork, mid, end], .13 * s, .05 * s);
      tips.push(end, mid.clone().lerp(end, .4).add(V(Math.cos(a + 1.3) * .4 * s, .25 * s, Math.sin(a + 1.3) * .4 * s)));
    }
    const c = V(fork.x, fork.y + 1.25 * s, fork.z);
    for (const tip of tips) {
      const R = rnd(.75, 1.05) * s, n = Math.round(85 * s * s + 20);
      for (let i = 0; i < n; i++) {
        const d = V(rnd(-1, 1), rnd(-.6, .8), rnd(-1, 1)); if (d.lengthSq() > 1) { i--; continue; }
        const p = tip.clone().addScaledVector(d, R);
        const along = d.clone().setY(d.y * .5 + .15).normalize(); if (!isFinite(along.x)) continue;
        const len = rnd(.32, .48) * Math.max(.75, s);
        // the whole atlas = a sprig of six leaves fanned side by side
        olL.quad(p, along, perp(along), len, len * 1.1, [0, .06, 1, .94], crownN(p, c), false);
      }
    }
  };

  // ---------- lavender: grey-green tufts with purple flower spikes ----------
  const lavender = (x, y, z) => {
    // a low, rounded cushion of grey-green leaves
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 6 + rnd(0, .4), w = V(Math.cos(a), 0, Math.sin(a));
      lavL.quad(V(x, y - .02, z), V(rnd(-.2, .2), 1, rnd(-.2, .2)).normalize(), w, rnd(.14, .2), .36, [.02, .06, .98, .94], V(0, 1, 0), false);
    }
    // many slim stems fanning out, each ending in a purple flower spike
    for (let i = 0; i < 26; i++) {
      const d = V(rnd(-.45, .45), 1, rnd(-.45, .45)).normalize(), len = rnd(.3, .44);
      const b = V(x + rnd(-.1, .1), y + .04, z + rnd(-.1, .1)), top = b.clone().addScaledVector(d, len);
      const sw = perp(d);
      lavL.quad(b, d, sw, len - .1, .025, BLADE(Math.floor(rnd(0, 8.99))), V(0, 1, 0));             // stem
      for (const k of [0, 1]) lavF.quad(top.clone().addScaledVector(d, -.12), d, k ? sw : sw.clone().cross(d), .14, .05, BLADE(Math.floor(rnd(0, 8.99))), V(0, 1, 0)); // spike
    }
  };

  // ---------- lawn: crossed tufts of blades, dense near the house, sparse further out ----------
  const lawn = (x0, z0, x1, z1, perM2, skip) => {
    const n = Math.round((x1 - x0) * (z1 - z0) * perM2);
    for (let i = 0; i < n; i++) {
      const x = rnd(x0, x1), z = rnd(z0, z1);
      if (skip(x, z)) continue;
      const y = heightAt(x, z), h = rnd(.13, .26), a = rnd(0, Math.PI);
      for (const k of [0, Math.PI / 2]) {
        const w = V(Math.cos(a + k), 0, Math.sin(a + k));
        blades.quad(V(x, y - .02, z), V(rnd(-.15, .15), 1, rnd(-.15, .15)).normalize(), w, h, rnd(.22, .34), [0, .05, 1, .95], V(0, 1, 0), false);
      }
    }
  };

  // ---------- lemon tree in a terracotta pot (entrance steps, garden steps) ----------
  const lemL = batch();
  const lemon = (x, z, y = 0) => {
    // a rolled-rim Tuscan pot
    const prof = [[0, 0], [.2, 0], [.22, .04], [.29, .5], [.33, .52], [.33, .6], [.29, .61], [.27, .56], [0, .56]].map(([r, h]) => new THREE.Vector2(r, y + h));
    const pot = new THREE.LatheGeometry(prof, 24); pot.translate(x, 0, z); put(S, 'potT', pot);
    const top = y + .56;
    limb([V(x, top - .1, z), V(x + .03, top + .45, z - .02), V(x - .02, top + .9, z + .02)], .035, .025);
    const c = V(x, top + 1.25, z);
    for (let i = 0; i < 260; i++) {
      const d = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)); if (d.lengthSq() > 1) { i--; continue; }
      const p = c.clone().add(d.clone().multiply(V(.48, .44, .48)));
      const along = d.clone().setY(d.y * .5 + .2).normalize(); if (!isFinite(along.x)) continue;
      const len = rnd(.2, .3);
      lemL.quad(p, along, perp(along), len, len * 1.1, [0, .06, 1, .94], crownN(p, c), false);
    }
    // lemons hanging on the outside of the crown
    for (let i = 0; i < 14; i++) {
      const a = rnd(0, Math.PI * 2), e = rnd(-.6, .4);
      const f = new THREE.SphereGeometry(.045, 8, 6); f.scale(1, 1.25, 1);
      f.translate(c.x + Math.cos(a) * Math.cos(e) * .46, c.y + Math.sin(e) * .4, c.z + Math.sin(a) * Math.cos(e) * .46);
      put(S, 'lemon', f);
    }
  };

  // ---------- bougainvillea climbing a wall: green leaves and magenta bracts ----------
  // (x0..x1 along the wall at a fixed z, facing +z or -z: dir)
  const bougL = batch(), bougF = batch();
  const bougainvillea = (x0, x1, z, dir, top) => {
    const xm = (x0 + x1) / 2;
    // a few woody stems climbing from the ground and fanning out under the top
    for (let k = 0; k < 4; k++) {
      const xe = x0 + (x1 - x0) * (k + .5) / 4;
      limb([V(xm + rnd(-.2, .2), -.05, z + dir * .1), V(xm + (xe - xm) * .3, top * .45, z + dir * .07), V(xe, top * .85, z + dir * .06), V(xe + rnd(-.4, .4), top, z + dir * .06)], .04, .015, 'ground');
    }
    const n = 2600, nW = V(0, 0, dir);
    for (let i = 0; i < n; i++) {
      // fuller near the top, draping down at the sides, a narrow stem cluster at the bottom
      const t = Math.pow(rnd(), .6), y = top * (1 - t * .95);
      const spread = (x1 - x0) / 2 * Math.min(1, .25 + (y / top) * 1.1);
      const x = xm + rnd(-1, 1) * spread;
      const p = V(x, y, z + dir * rnd(.04, .3));
      const along = V(rnd(-1, 1), rnd(-.9, .4), dir * rnd(.2, .8)).normalize();
      const len = rnd(.16, .26), n2 = nW.clone().add(V(0, .4, 0)).normalize();
      (rnd() < .55 ? bougF : bougL).quad(p, along, perp(along), len, len * 1.1, [0, .06, 1, .94], n2, false);
    }
  };

  const done = () => {
    cyL.flush(S, 'cyLeaf'); olL.flush(S, 'olLeaf'); blades.flush(S, 'blade'); lavL.flush(S, 'lavLeaf'); lavF.flush(S, 'lavFlower');
    lemL.flush(S, 'lemLeaf'); bougL.flush('ground', 'lemLeaf'); bougF.flush('ground', 'bougFlower');
  };
  return { cypress, olive, lavender, lawn, lemon, bougainvillea, done };
}
