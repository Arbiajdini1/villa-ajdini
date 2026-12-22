// Villa Ajdini — plants built from photographed leaves (ambientCG, CC0): Italian cypress, olive, lavender, lawn tufts.
// Each plant is many small cut-out "cards" carrying a leaf photo. Leaf normals point out of the crown,
// so a tree is lit as one soft mass instead of a pile of flat cards.

// atlas rectangles [u0, v0, u1, v1] (v from the bottom); the spray / leaf runs from u0/v0 (base) to u1/v1 (tip)
// whole twigs (tools/make_foliage.py): base at the bottom of each tile, tip up
const OLIVE = [.004, .504, .496, .996], LEMON = [.504, .504, .996, .996], BOUG = [.004, .004, .496, .496], CYPR = [.504, .004, .996, .496];
const BLADE = i => [i / 9 + .01, .06, (i + 1) / 9 - .01, .94];               // nine grass blades, tip up

export function makeGarden(THREE, put, heightAt, stage) {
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
        const L = n.length(), side = across.clone().multiplyScalar(.45 * L); // cards shade as if slightly curved, not flat
        P.forEach((p, i) => {
          const m = n.clone().addScaledVector(side, i === 1 || i === 2 ? 1 : -1).setLength(L);
          pos.push(p.x, p.y, p.z); nor.push(m.x, m.y, m.z); uv.push(...T[i]);
        });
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
  const cyL = batch(), olL = batch(), lavL = batch(), lavF = batch();
  const S = 'site';

  // a random unit vector perpendicular to d
  const perp = d => { const t = Math.abs(d.y) < .9 ? V(0, 1, 0) : V(1, 0, 0); return t.cross(d).normalize().applyAxisAngle(d, rnd(0, Math.PI * 2)); };
  // a lighting normal: mostly "out of the crown", a little towards the sky
  // (its length carries how open to the light the twig is: the leaf shader reads it to darken the inside)
  const crownN = (p, c, open = 1) => p.clone().sub(c).setY((p.y - c.y) * .5).normalize().add(V(0, .35, 0)).normalize().multiplyScalar(open);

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
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i) * len * 1.1);
    put(grp, 'barkT', g);
  };

  // ---------- Italian cypress: a tight, tall flame of upward sprays ----------
  const cypress = (x, z, h) => {
    const y = heightAt(x, z), R = .5 + h * .035, base = y + .2;
    limb([V(x, y - .1, z), V(x, y + .4, z), V(x, y + .8, z)], .13, .1);
    // widest a third of the way up, closing to a point; every tree a little different
    const ph = rnd(0, 6), lean = rnd(-.012, .012) * h, prof = t => R * Math.pow(Math.min(1, .35 + t * 2.6), .8) * Math.pow(1 - t, .62) * (1 + .07 * Math.sin(t * 15 + ph));
    // a dark core so the column reads as solid from afar
    const core = new THREE.LatheGeometry(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(prof(i / 9) * .62, base + .1 + h * .93 * i / 9)), 9);
    core.translate(x, 0, z); put(S, 'cyCore', core);
    const n = Math.round(h * 62), c = V(x, base + h * .4, z);
    for (let i = 0; i < n; i++) {
      const t = Math.pow((i + rnd()) / n, .92), a = i * 2.39996 + rnd(-.5, .5), deep = rnd(), r = prof(t) * (.62 + .36 * deep);
      const out = V(Math.cos(a), 0, Math.sin(a)), side = V(-out.z, 0, out.x);
      const p = V(x + out.x * r + lean * t, base + t * h * .97, z + out.z * r);
      const along = out.clone().multiplyScalar(rnd(.02, .3)).addScaledVector(side, rnd(-.16, .16)).add(V(0, 1, 0)).normalize(); // sprays climb upward
      const w = side.clone().addScaledVector(out, rnd(-.7, .7)).normalize(), len = rnd(.75, 1.05) * (1 - t * .45);
      cyL.quad(p.addScaledVector(along, -len * .4), along, w, len, len * .72, CYPR, crownN(p, c, .6 + .4 * deep), false);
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
    const c = V(fork.x, fork.y + 1.1 * s, fork.z);
    for (const tip of tips) {
      const R = rnd(.78, 1.05) * s, n = Math.round(62 * s * s + 14);
      for (let i = 0; i < n; i++) {
        // mostly in the outer shell of each clump, gathered into loose tufts with gaps between them
        const d = V(rnd(-1, 1), rnd(-.65, .85), rnd(-1, 1)); if (d.lengthSq() > 1 || d.lengthSq() < .04) { i--; continue; }
        const q = d.length(), dir = d.clone().normalize();
        const p = tip.clone().addScaledVector(dir, R * Math.pow(q, .6) * (.9 + .16 * Math.sin(dir.x * 5 + tip.x) * Math.sin(dir.z * 5 + tip.z)));
        const along = dir.clone().add(V(rnd(-.5, .5), rnd(-.45, .5), rnd(-.5, .5))).normalize();
        const len = rnd(.5, .68) * Math.max(.8, s), open = .66 + .34 * Math.min(1, p.distanceTo(c) / (1.75 * s));
        olL.quad(p.clone().addScaledVector(along, -len * .45), along, perp(along), len, len, OLIVE, crownN(p, c, open), false);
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

  // ---------- lawn: real blades, but only around the viewer ----------
  // One patch of SIDE x SIDE metres is laid in front of the camera and wraps as it moves, so walking anywhere
  // costs the same. Paving, walls and the pool are masked out; from the air it is not drawn at all.
  const lawn = (plot, skip) => {
    const PX = 6, W = (plot.x1 - plot.x0) * PX, H = (plot.z1 - plot.z0) * PX, data = new Uint8Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) data[j * W + i] = skip(plot.x0 + (i + .5) / PX, plot.z0 + (j + .5) / PX) ? 0 : 255;
    const mask = new THREE.DataTexture(data, W, H, THREE.RedFormat); mask.magFilter = mask.minFilter = THREE.LinearFilter; mask.unpackAlignment = 1; mask.needsUpdate = true;
    const SIDE = 18, N = 7000, PER = 6;
    const g = new THREE.InstancedBufferGeometry(), pos = [], uv = [], idx = [];
    for (let b = 0; b < PER; b++) { // one tuft: six bending, tapering blades
      const a = b * 2.4 + rnd(0, 1), r = rnd(.02, .15), x = Math.cos(a) * r, z = Math.sin(a) * r, h = rnd(.6, 1), w = rnd(.006, .011), f = rnd(0, 6.28), k = pos.length / 3, lx = Math.cos(a) * rnd(.02, .07), lz = Math.sin(a) * rnd(.02, .07);
      for (const [s, t] of [[-1, 0], [1, 0], [-.8, .55], [.8, .55], [0, 1]]) { pos.push(x + Math.cos(f) * w * s + lx * t * t, h * t * .14, z + Math.sin(f) * w * s + lz * t * t); uv.push(b / PER, t); }
      idx.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 4);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const off = new Float32Array(N * 4); for (let i = 0; i < N; i++) off.set([rnd(0, SIDE), rnd(0, SIDE), rnd(0, 6.283), rnd(.65, 1.25)], i * 4);
    g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = N;
    const centre = { value: new THREE.Vector2() }, f = new THREE.Vector3();
    const mesh = new THREE.Mesh(g, stage.grassBlades({ mask, centre, plot, SIDE }));
    mesh.renderOrder = 4; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.userData.noAO = true;
    mesh.onBeforeRender = (r, s, cam) => {
      const p = cam.position, up = p.y - Math.min(0, heightAt(p.x, p.z));
      const out = Math.max(plot.x0 - p.x, p.x - plot.x1, plot.z0 - p.z, p.z - plot.z1);
      g.instanceCount = up > 9 || out > SIDE ? 0 : Math.round(N * stage.grassAmount());
      cam.getWorldDirection(f); f.y = 0; f.normalize();
      centre.value.set(p.x + f.x * SIDE * .33, p.z + f.z * SIDE * .33);
    };
    stage.add(mesh);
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
    for (let i = 0; i < 150; i++) {
      const d = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)); if (d.lengthSq() > 1 || d.lengthSq() < .05) { i--; continue; }
      const q = d.length(), dir = d.clone().normalize(), p = c.clone().add(dir.clone().multiplyScalar(Math.pow(q, .6)).multiply(V(.4, .37, .4)));
      const along = dir.clone().add(V(rnd(-.45, .45), rnd(-.3, .5), rnd(-.45, .45))).normalize(), len = rnd(.27, .36);
      lemL.quad(p.clone().addScaledVector(along, -len * .4), along, perp(along), len, len, LEMON, crownN(p, c, .45 + .55 * q), false);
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
      limb([V(xm + rnd(-.2, .2), -.05, z + dir * .1), V(xm + (xe - xm) * .3, top * .45, z + dir * .07), V(xe, top * .75, z + dir * .06), V(xe + rnd(-.2, .2), top * .86, z + dir * .06)], .04, .015, 'ground');
    }
    const n = 1500, nW = V(0, 0, dir);
    for (let i = 0; i < n; i++) {
      // fuller near the top, spilling over unevenly at the sides, a narrow stem cluster at the bottom
      const t = Math.pow(rnd(), .62), u = rnd(-1, 1), y = top * (1 - t * .93) + .22 * Math.sin(u * 4.2 + 1) * (1 - t);
      const spread = (x1 - x0) / 2 * Math.min(1, .3 + (y / top) * 1.05) * (.9 + .16 * Math.sin(y * 5.1));
      const bulge = Math.max(0, .1 + .26 * (1 - u * u) * (.65 + .35 * Math.sin(u * 7 + y * 4))), q = rnd();
      const p = V(xm + u * spread, y, z + dir * (.03 + bulge * Math.sqrt(q)));
      const flower = rnd() < .3 + .45 * q, len = flower ? rnd(.27, .38) : rnd(.22, .3);
      const along = V(rnd(-1, 1), rnd(-.8, .6), dir * rnd(.05, .55)).normalize(), across = V(0, 0, dir).cross(along).add(V(0, 0, rnd(-.5, .5))).normalize();
      const n2 = V(u * .5 + rnd(-.3, .3), .35 + rnd(-.2, .3), dir).normalize().multiplyScalar(.45 + .55 * q);
      (flower ? bougF : bougL).quad(p.addScaledVector(along, -len / 2), along, across, len, len, flower ? BOUG : LEMON, n2, false);
    }
  };

  const done = () => {
    cyL.flush(S, 'cyLeaf'); olL.flush(S, 'olLeaf'); lavL.flush(S, 'lavLeaf'); lavF.flush(S, 'lavFlower');
    lemL.flush(S, 'lemLeaf'); bougL.flush('ground', 'lemLeaf'); bougF.flush('ground', 'bougFlower');
  };
  return { cypress, olive, lavender, lawn, lemon, bougainvillea, done };
}
