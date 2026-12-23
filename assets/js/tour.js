// Free walkthrough: first-person walking with collisions, or orbit with floor cutaways.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildVilla, makeStage, ROOMS, LV, roomAt } from './villa.js?v=16';
import { heightAt } from './site.js?v=16';

const $ = id => document.getElementById(id);
const canvas = $('view');
const { renderer, scene, camera, fit, render, setAO, warm, setLevel: setQuality, level } = makeStage(canvas);
renderer.setClearColor(0x000000, 0);
camera.rotation.order = 'YXZ';
const villa = buildVilla();
scene.add(villa.root);
warm();
if (location.search === '?debug') window.__w = { renderer, scene, camera, render, villa, THREE, setLevel: setQuality, level };
const G = villa.groups;
G.caps.visible = false;

// ---- player ----
const EYE = 1.62, RAD = .22, STEP = .36;
const me = { x: 4.39, z: 17, feet: 0, vy: 0, yaw: 0, pitch: -.05 };
window.villaPlayer = me; // handy for debugging in the console
const ray = new THREE.Raycaster(); ray.far = 60;
const down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
function groundAt(x, z, feet) {
  from.set(x, feet + STEP + .05, z); ray.set(from, down);
  const h = ray.intersectObjects(villa.walk, false)[0];
  return h ? h.point.y : -Infinity;
}
function blocked(x, z, feet) {
  for (const c of villa.colliders) {
    if (c.y1 <= feet + STEP || c.y0 >= feet + 1.8) continue;
    const cx = Math.max(c.x0, Math.min(x, c.x1)), cz = Math.max(c.z0, Math.min(z, c.z1));
    if ((x - cx) ** 2 + (z - cz) ** 2 < RAD * RAD) return true;
  }
  return groundAt(x, z, me.feet) > me.feet + STEP;
}

// ---- input ----
const keys = new Set();
addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT') return;
  keys.add(e.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

let drag = null;
canvas.addEventListener('pointerdown', e => { if (mode !== 'walk') return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const k = e.pointerType === 'touch' ? .006 : .004;
  me.yaw += (e.clientX - drag.x) * k; me.pitch += (e.clientY - drag.y) * k;
  me.pitch = Math.max(-1.3, Math.min(1.3, me.pitch));
  drag.x = e.clientX; drag.y = e.clientY;
});
const endDrag = e => { if (drag && e.pointerId === drag.id) drag = null; };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);

// touch joystick
const stick = $('stick'), knob = $('knob'), joy = { x: 0, y: 0, id: null };
const setJoy = e => {
  const r = stick.getBoundingClientRect(), R = r.width / 2;
  let dx = e.clientX - r.left - R, dy = e.clientY - r.top - R;
  const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; }
  joy.x = dx / R; joy.y = dy / R;
  knob.style.transform = `translate(${dx}px,${dy}px)`;
};
stick.addEventListener('pointerdown', e => { joy.id = e.pointerId; stick.setPointerCapture(e.pointerId); setJoy(e); });
stick.addEventListener('pointermove', e => { if (e.pointerId === joy.id) setJoy(e); });
const endJoy = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; };
stick.addEventListener('pointerup', endJoy); stick.addEventListener('pointercancel', endJoy);

// ---- modes ----
let mode = 'walk';
const orbit = new OrbitControls(camera, canvas);
orbit.enabled = false; orbit.enableDamping = true;
orbit.target.copy(villa.center); orbit.maxPolarAngle = Math.PI * .49; orbit.minDistance = 6; orbit.maxDistance = 120;
function setMode(m) {
  mode = m;
  $('mWalk').setAttribute('aria-pressed', m === 'walk');
  $('mFly').setAttribute('aria-pressed', m === 'fly');
  $('lvls').hidden = m !== 'fly';
  $('help').textContent = m === 'walk' ? 'Tërhiq për të parë · WASD ose shigjetat për të ecur · Shift për të vrapuar' : 'Tërhiq për ta rrotulluar · tërhiq me butonin e djathtë për ta zhvendosur · rrota për zmadhim';
  orbit.enabled = m === 'fly';
  canvas.style.cursor = m === 'fly' ? 'move' : '';
  if (m === 'fly') {
    camera.up.set(0, 1, 0);
    camera.position.set(villa.center.x + 17, 13, villa.center.z + 17);
    orbit.update();
  } else setLevel('all');
}
function setLevel(l) {
  for (const b of $('lvls').children) b.setAttribute('aria-pressed', b.dataset.l === l);
  G.roof.visible = l === 'all';
  G.first.visible = l !== 'g';
  villa.setClosed(l === 'all' ? 1 : 0);
  G.caps.visible = l === 'g';
}
$('mWalk').onclick = () => setMode('walk');
$('mFly').onclick = () => setMode('fly');
$('lvls').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setLevel(b.dataset.l); });

// ---- jump to room ----
const SPOTS = [
  { n: 'Kopshti i përparmë', x: 4.39, z: 17, f: 0, yaw: 0 },
  { n: 'Fasada nga kopshti (jug)', x: 15.5, z: 5.5, f: 0, yaw: Math.PI / 2 },
  { n: 'Pavijoni i skarës', x: 14.2, z: -3.4, f: 0, yaw: 0 },
  { n: 'Tarraca e pishinës', x: 21.3, z: 5.5, f: .02, yaw: -Math.PI / 2 },
  { n: 'Ullishtja', x: 47, z: 8, f: heightAt(47, 8) + .05, yaw: Math.PI / 2 },
  // each room: stand just inside its door, facing into the room
  ...ROOMS.filter(r => r.door).map(r => {
    const [x, z, tx, tz] = r.door;
    return { n: `${r.n}${r.f === 'f' ? ' · kati i parë' : ''}`, x, z, f: LV[r.f].floor, yaw: Math.atan2(-(tx - x), -(tz - z)) };
  }),
];
$('go').innerHTML = SPOTS.map((s, i) => `<option value="${i}">${s.n}</option>`).join('');
$('go').addEventListener('change', e => {
  const s = SPOTS[+e.target.value];
  if (mode !== 'walk') setMode('walk');
  Object.assign(me, { x: s.x, z: s.z, feet: s.f, vy: 0, yaw: s.yaw, pitch: -.12 });
  e.target.blur();
});

// ---- loop ----
let last = performance.now(), lastRoom = '', turn = 0;
const pace = { f: 0, s: 0 };
function frame(now) {
  const dt = Math.min(.12, (now - last) / 1000); last = now; // same walking pace down to 8 frames a second
  fit();
  // wider lens indoors so a whole room fits on screen (wider still on portrait phones)
  const fov = mode === 'walk' ? (camera.aspect < 1 ? 88 : 72) : 50;
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (mode === 'walk') {
    let f = 0, s = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
    if (keys.has('KeyA')) s -= 1;
    if (keys.has('KeyD')) s += 1;
    turn += ((keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0) - turn) * Math.min(1, dt * 8);
    me.yaw += 1.15 * turn * dt;
    f -= joy.y; s += joy.x;
    const len = Math.hypot(f, s);
    if (len > 1) { f /= len; s /= len; }
    // a strolling pace that eases in and out
    const run = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2 : 1, ease = Math.min(1, dt * 7);
    pace.f += (f * run - pace.f) * ease; pace.s += (s * run - pace.s) * ease;
    if (Math.abs(pace.f) + Math.abs(pace.s) < .01) pace.f = pace.s = 0;
    f = pace.f; s = pace.s;
    const speed = 1.5 * dt;
    const sy = Math.sin(me.yaw), cy = Math.cos(me.yaw);
    const dx = (-sy * f + cy * s) * speed, dz = (-cy * f - sy * s) * speed;
    if (dx && !blocked(me.x + dx, me.z, me.feet)) me.x += dx;
    if (dz && !blocked(me.x, me.z + dz, me.feet)) me.z += dz;
    const g = groundAt(me.x, me.z, me.feet);
    if (g > me.feet - .02 && g <= me.feet + STEP) { me.feet += (g - me.feet) * Math.min(1, dt * 18); me.vy = 0; }
    else { me.vy -= 9.8 * dt; me.feet = Math.max(g, me.feet + me.vy * dt); if (me.feet === g) me.vy = 0; }
    if (me.feet < -40) Object.assign(me, { x: 4.39, z: 17, feet: 0, vy: 0 });
    camera.up.set(0, 1, 0);
    camera.position.set(me.x, me.feet + EYE, me.z);
    camera.rotation.set(me.pitch, me.yaw, 0);
    // where am I
    const lvl = me.feet > 2.5 ? 'f' : 'g';
    const rm = roomAt(me.x, me.z, lvl);
    const inside = me.x > 0 && me.x < 10.48 && me.z > 0 && me.z < 10.98;
    const name = rm ? rm.n : inside ? (lvl === 'f' ? 'Holli i katit' : 'Holli') : 'Kopshti';
    const key = name + lvl;
    if (key !== lastRoom) {
      lastRoom = key;
      $('rN').textContent = name;
      $('rF').textContent = !inside && !rm ? 'Jashtë' : lvl === 'f' ? 'Kati i parë' : 'Kati përdhe';
    }
  } else {
    orbit.update();
  }
  villa.updateDoors(camera.position, dt, mode === 'walk', mode === 'walk' ? [-Math.sin(me.yaw), -Math.cos(me.yaw)] : null);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
