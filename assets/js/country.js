// The countryside around the plot, out to the horizon: farmland in parcels with hedgerows and
// olive groves, wooded hills rising to mountains in the north-east, the Adriatic to the west,
// a few hamlets. Built to be cheap: one terrain mesh whose fields are painted by its shader,
// instanced trees and houses, no shadows. Same axes as villa.js: +x south, +z west.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { heightAt } from './site.js?v=17';

export const SEA = -48;
// the plot's own ground meshes cover this box (site.js); the terrain stays just under them here
export const NEAR_BOX = { x0: -45, x1: 110, z0: -55, z1: 65 };
const CX = 25, CZ = 5;

// ---- noise (the same integer hash in JS and GLSL, so trees land on the fields the shader paints) ----
const hash2 = (ix, iy) => {
  const x = (ix + 100000) >>> 0, y = (iy + 100000) >>> 0;
  let h = (Math.imul(x, 1664525) ^ Math.imul(y, 1013904223)) >>> 0;
  h ^= h >>> 16; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489917) >>> 0; h ^= h >>> 16;
  return (h & 0xffffff) / 16777216;
};
const vnoise = (x, z) => {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
};
const fbm = (x, z, o = 4) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + i * 17.3, z * f - i * 9.1); f *= 2.03; a *= .5; } return s; };
const ridge = (x, z) => { let s = 0, a = .55, f = 1; for (let i = 0; i < 4; i++) { s += a * (1 - Math.abs(vnoise(x * f + i * 5.1, z * f + i * 3.7))); f *= 2.1; a *= .5; } return s - .55; };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// height of the land anywhere
export function landH(x, z) {
  const near = heightAt(Math.min(x, NEAR_BOX.x1), z) - .25;
  const ox = Math.max(0, NEAR_BOX.x0 - x, x - NEAR_BOX.x1), oz = Math.max(0, NEAR_BOX.z0 - z, z - NEAR_BOX.z1);
  const w = sstep(0, 380, Math.hypot(ox, oz));
  if (w <= 0) return near;
  const dx = x - CX, dz = z - CZ, d = Math.hypot(dx, dz);
  let h = -6 + 24 * fbm(x / 520, z / 520) + 6 * fbm(x / 130 + 5, z / 130 - 3, 3);
  h -= 16 * sstep(300, 1600, d);                                  // the villa sits on a low rise
  const coast = z + .35 * dx - 1900 + 300 * Math.sin(x / 1100) + 140 * fbm(x / 420, 3.3, 3);
  h -= 75 * sstep(-1100, 120, coast);                             // falling to the sea in the west
  const ne = -(dx * .55 + dz * .83);
  const m = sstep(1300, 4300, ne);                                 // hills, then mountains, in the north-east
  if (m > 0) h += m * (300 + 620 * ridge(x / 1700, z / 1700)) + m * 50 * fbm(x / 300, z / 300, 3);
  return near + (h - near) * w;
}

// the field pattern, mirrored in the terrain shader below
const parcel = (x, z) => {
  let qx = .866 * x + .5 * z, qz = -.5 * x + .866 * z;
  qx += Math.sin(z * .0031) * 40; qz += Math.sin(x * .0027) * 40;
  const cx = qx / 190, cz = qz / 120, ix = Math.floor(cx), iz = Math.floor(cz), fx = cx - ix, fz = cz - iz;
  return { h: hash2(ix + 7, iz + 7), edge: Math.min(fx * 190, (1 - fx) * 190, fz * 120, (1 - fz) * 120) };
};

const GLSL = /* glsl */`
varying vec3 vWP; varying float vUp;
float hsh(vec2 id){ uvec2 u = uvec2(ivec2(id) + 100000); uint h = (u.x*1664525u) ^ (u.y*1013904223u);
  h ^= h>>16u; h *= 2246822519u; h ^= h>>13u; h *= 3266489917u; h ^= h>>16u; return float(h & 16777215u)/16777216.; }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*(3.-2.*f);
  return mix(mix(hsh(i), hsh(i+vec2(1,0)), u.x), mix(hsh(i+vec2(0,1)), hsh(i+vec2(1,1)), u.x), u.y); }
vec3 land(vec3 p, float up){
  vec2 q = vec2(.866*p.x + .5*p.z, -.5*p.x + .866*p.z) + vec2(sin(p.z*.0031), sin(p.x*.0027))*40.;
  vec2 cs = vec2(190., 120.), cell = q/cs, f = fract(cell);
  float h = hsh(floor(cell) + 7.);
  float px = length(fwidth(q));                       // metres per pixel: fine detail fades out with distance
  float aa = clamp(px/5., 0., 1.);
  vec3 c;
  if (h < .2) c = vec3(.76,.68,.44);                  // hay and stubble
  else if (h < .36) c = vec3(.52,.60,.33);            // pasture
  else if (h < .48) c = mix(vec3(.58,.45,.33), vec3(.50,.39,.29), step(.5, fract(q.y/2.4))*(1.-aa)); // ploughed
  else if (h < .74) {                                  // olive grove: grey-green crowns in rows on dry soil
    vec2 g = fract(q/7.) - .5; float t = smoothstep(.2, .34, length(g));
    c = mix(mix(vec3(.42,.47,.33), vec3(.68,.60,.45), t), vec3(.56,.54,.41), aa);
  } else c = vec3(.36,.42,.26);                        // scrub
  c *= .86 + .28*vn(p.xz*.03);
  vec2 e2 = min(f, 1.-f)*cs; float e = min(e2.x, e2.y), hw = 3. + px;
  c = mix(c, vec3(.27,.33,.2), (1. - smoothstep(hw*.4, hw, e)) * (1. - .6*aa));      // hedgerows
  float alt = p.y + 60.*(vn(p.xz*.004) - .5);
  c = mix(c, vec3(.29,.35,.22), smoothstep(70., 200., alt));                        // wooded hills
  c = mix(c, vec3(.56,.53,.47), smoothstep(.8, .6, up) * smoothstep(160., 420., alt)); // bare rock
  c = mix(c, vec3(.84,.77,.62), smoothstep(${(SEA + 5).toFixed(1)}, ${(SEA + 1.5).toFixed(1)}, p.y)); // beaches
  return pow(c, vec3(2.2));
}`;

export function makeCountry({ THREE, M }) {
  const out = new THREE.Group();
  const sketch = M._patch;

  // ---- terrain: one polar mesh around the villa, rings growing outwards ----
  {
    const R0 = 50, R1 = 14000, NR = 104, NA = 300;
    const pos = new Float32Array((NR + 1) * NA * 3), uv = new Float32Array((NR + 1) * NA * 2);
    for (let i = 0; i <= NR; i++) {
      const r = R0 * Math.pow(R1 / R0, i / NR);
      for (let j = 0; j < NA; j++) {
        const a = j / NA * Math.PI * 2, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r, k = i * NA + j;
        pos[k * 3] = x; pos[k * 3 + 1] = landH(x, z); pos[k * 3 + 2] = z;
        uv[k * 2] = x; uv[k * 2 + 1] = z;
      }
    }
    const idx = [];
    for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) {
      const a = i * NA + j, b = i * NA + (j + 1) % NA, c = a + NA, d = b + NA;
      idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    // the lawn's own photo texture near the plot, painted fields further out
    const G = M.grass;
    const mat = new THREE.MeshStandardMaterial({ map: G.map, normalMap: G.normalMap, roughnessMap: G.roughnessMap, aoMap: G.aoMap, normalScale: G.normalScale, color: G.color, roughness: 1 });
    const base = sketch(mat).onBeforeCompile;
    mat.onBeforeCompile = s => {
      base(s);
      s.vertexShader = 'varying vec3 vWP; varying float vUp;\n' + s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vUp = normalize(mat3(modelMatrix) * objectNormal).y;');
      s.fragmentShader = GLSL + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        // the same drier and lusher patches as the lawn (villa.js), so no edge shows where the two meet
        { vec2 g = vWP.xz; float a = .5 + .5 * sin(g.x * .9 + 1.7 * sin(g.y * .53)) * sin(g.y * .8 + 1.3 * sin(g.x * .41));
          float b = .5 + .5 * sin(g.x * .17 + 2. * sin(g.y * .11)) * sin(g.y * .21 + sin(g.x * .13));
          diffuseColor.rgb *= mix(vec3(1.1, 1.0, .84), vec3(.88, 1.02, .9), a) * mix(vec3(1.12, 1.02, .86), vec3(.92, 1.0, .95), b); }
        float fw = smoothstep(150., 520., length(vWP.xz - vec2(${CX}., ${CZ}.)));
        if (fw > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, land(vWP, vUp), fw);`)
        // matte soil, like the lawn in villa.js
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor *= .3; material.specularF90 = .15;');
    };
    const land = new THREE.Mesh(g, mat);
    land.frustumCulled = false; land.renderOrder = 8;
    out.add(land);
  }

  // ---- the sea ----
  {
    const g = new THREE.CircleGeometry(14000, 64); g.rotateX(-Math.PI / 2); g.translate(CX, SEA, CZ);
    out.add(new THREE.Mesh(g, sketch(new THREE.MeshStandardMaterial({ color: '#33627a', roughness: .12, metalness: 0, envMapIntensity: 1.2 }))));
  }

  // ---- trees: along hedgerows, in scrub and woods, never in fields or the sea ----
  const rnd = (() => { let s = 7; return () => (s = Math.imul(s ^ (s >>> 15), 2246822519) + 1013904223 >>> 0) / 4294967296; })();
  {
    const MAX = 2800, crowns = [];
    for (let n = 0; n < 90000 && crowns.length < MAX; n++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(230 * 230 + rnd() * (1500 * 1500 - 230 * 230));
      const x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r;
      if (x > NEAR_BOX.x0 - 15 && x < NEAR_BOX.x1 + 15 && z > NEAR_BOX.z0 - 15 && z < NEAR_BOX.z1 + 15) continue;
      const y = landH(x, z); if (y < SEA + 3) continue;
      const p = parcel(x, z), u = rnd();
      const keep = (p.edge < 3 && u < .55) || (p.h >= .74 && u < .16) || (y > 70 && u < .2);
      if (keep) crowns.push([x, y, z]);
    }
    // a crown of three lumps, not a ball
    const geo = mergeGeometries([[0, 0, 0, 1], [.55, -.2, .25, .7], [-.45, -.15, -.35, .75]].map(([x, y, z, r]) => {
      const g = new THREE.IcosahedronGeometry(r, 0); g.translate(x, y, z); return g;
    }));
    const mat = sketch(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }));
    const mesh = new THREE.InstancedMesh(geo, mat, crowns.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
    crowns.forEach(([x, y, z], i) => {
      const r = 2 + rnd() * 2.4;
      s.set(r, r * (.8 + rnd() * .35), r); p.set(x, y + r * .7, z);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.3);
      mesh.setMatrixAt(i, m4.compose(p, q, s));
      mesh.setColorAt(i, col.setRGB(.045 + rnd() * .03, .07 + rnd() * .035, .03 + rnd() * .015));
    });
    mesh.frustumCulled = false;
    out.add(mesh);
  }

  // ---- hamlets: white walls, terracotta roofs, a few cypresses ----
  {
    const houses = [];
    const site = (x, z) => { const y = landH(x, z); return y > SEA + 4 && y < 160 ? y : null; };
    const centres = [];
    for (let n = 0; n < 400 && centres.length < 6; n++) {
      const a = rnd() * Math.PI * 2, r = 500 + rnd() * 2600, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r;
      if (site(x, z) !== null && centres.every(([cx, cz]) => Math.hypot(cx - x, cz - z) > 700)) centres.push([x, z]);
    }
    for (const [cx, cz] of centres) {
      const n = 8 + Math.floor(rnd() * 12);
      for (let k = 0; k < n * 3 && houses.length < 400; k++) {
        const x = cx + (rnd() - .5) * 180, z = cz + (rnd() - .5) * 180, y = site(x, z);
        if (y !== null) houses.push([x, y, z]);
        if (houses.filter(h => Math.hypot(h[0] - cx, h[2] - cz) < 130).length >= n) break;
      }
    }
    for (let n = 0; n < 300 && houses.length < 150; n++) {                      // lone farmhouses
      const a = rnd() * Math.PI * 2, r = 260 + rnd() * 2200, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r, y = site(x, z);
      if (y !== null && rnd() < .3) houses.push([x, y, z]);
    }
    const wallG = new THREE.BoxGeometry(1, 1, 1); wallG.translate(0, .5, 0);
    const roofG = new THREE.ConeGeometry(.75, 1, 4, 1); roofG.rotateY(Math.PI / 4); roofG.translate(0, .5, 0);
    const walls = new THREE.InstancedMesh(wallG, sketch(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .9 })), houses.length);
    const roofs = new THREE.InstancedMesh(roofG, sketch(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .8 })), houses.length);
    const cyp = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 6), sketch(new THREE.MeshStandardMaterial({ color: '#2c3a22', roughness: 1 })), houses.length * 2);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0);
    let nc = 0;
    houses.forEach(([x, y, z], i) => {
      const w = 7 + rnd() * 5, d = 6 + rnd() * 3, h = 3 + (rnd() < .45 ? 3 : 0), yaw = rnd() * Math.PI;
      q.setFromAxisAngle(Y, yaw);
      walls.setMatrixAt(i, m4.compose(p.set(x, y - .6, z), q, s.set(w, h + .6, d)));
      walls.setColorAt(i, col.setRGB(.86 + rnd() * .08, .8 + rnd() * .08, .7 + rnd() * .08));
      roofs.setMatrixAt(i, m4.compose(p.set(x, y + h, z), q, s.set(w * 1.42, 2 + rnd() * .5, d * 1.42)));
      roofs.setColorAt(i, col.setRGB(.55 + rnd() * .1, .25 + rnd() * .06, .15 + rnd() * .04));
      for (let c = 0; c < 2; c++) if (rnd() < .55) {
        const cx = x + (rnd() - .5) * 26, cz = z + (rnd() - .5) * 26, ch = 9 + rnd() * 6;
        cyp.setMatrixAt(nc++, m4.compose(p.set(cx, landH(cx, cz) + ch / 2, cz), q.identity(), s.set(1.3, ch, 1.3)));
      }
    });
    cyp.count = nc;
    for (const m of [walls, roofs, cyp]) { m.frustumCulled = false; out.add(m); }
  }

  out.traverse(o => { o.castShadow = false; o.receiveShadow = false; });
  return out;
}
