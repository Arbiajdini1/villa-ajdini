// Scroll-driven walk: the plan drawing becomes the house, then the camera walks in.
import * as THREE from 'three';
import { filmAt, LENGTH } from './film.js?v=16';
import { makeCompare } from './compare.js?v=16';
import { makePen } from './pen.js?v=16';
import { buildVilla, makeStage, ROOMS, FX, PAPER, GI } from './villa.js?v=16';

const $ = id => document.getElementById(id);

// ---- loader ----
let shown = 0, goal = 10;
const tickLoader = () => {
  shown += (goal - shown) * .12;
  if (goal - shown < .5) shown = goal;
  $('ldBar').style.width = shown + '%';
  $('ldPct').textContent = Math.round(shown) + '%';
  if (shown >= 100) { setTimeout(() => $('loader').classList.add('done'), 250); return; }
  requestAnimationFrame(tickLoader);
};
requestAnimationFrame(tickLoader);

// ---- story ----
const CARDS = {
  ground: ['Kati përdhe', '115 m² · 10,48 × 10,98 m', 'Ndenja, ngrënia dhe kuzhina zënë gjithë anën jugore. Dhoma e miqve, banjoja, WC-ja dhe shkallët janë rreth një holli qendror.'],
  house: ['Villa Ajdini', '2 kate · kulmi në +8,29 m', 'Suva e ngrohtë okër, çati me tjegulla me katër ujëra, gurë qosheje në çdo cep, grila të gjelbra dhe ballkone hekuri.'],
  front: ['Fasada perëndimore', 'Portal me hark · 3 shkallë · dritarja e shkallëve', 'Tri shkallë deri te dera kryesore me hark guri. Dritarja e lartë mbi të ndriçon hollin e katit të parë.'],
  entry: ['Holli i hyrjes', '1,40 × 6,54 m · 9,2 m²', 'Përpara është krahu i miqve, në të djathtë ndenja, në të majtë shkallët.'],
  living: ['Ndenja · ngrënia · kuzhina', '52 m² · 4,99 × 10,48 m', 'Një hapësirë e vetme me dyer xhami në tri anë. Erkeri prej guri në mes hapet nga kopshti.'],
  stair: ['Shkallët', '20 ngritje · 16 cm secila', 'Shkalla në formë U-je ngjitet rreth depos deri në katin e parë.'],
  landing: ['Kati i parë', '4 dhoma gjumi · 2 banjo', 'Çdo dhomë hapet nga i njëjti holl, i ndriçuar nga dritarja e lartë perëndimore.'],
  bed: ['Dhoma e gjumit 3', '16,7 m² · 4,99 × 3,34 m', 'Xham nga dyshemeja deri në tavan te erkeri prej guri, me ballkon francez mbi kopsht.'],
  pool: ['Pishina & skara', 'Pishinë 5 × 12 m · pavijon me skarë', 'Tarraca e kopshtit vazhdon drejt e te pishina, në të njëjtin nivel me pavijonin prej guri të skarës dhe tryezën për tetë veta.'],
  site: ['Toka', '6.000 m² · vila në pjesën më të lartë', 'Vila, pishina dhe skara janë në të njëjtin nivel, në pjesën më të lartë të tokës. Përtej pishinës, toka zbret mes ullinjve.'],
  out: ['Shëtit vetë', 'Model 3D interaktiv', 'Kjo ishte një rrugë nëpër shtëpi. Hap modelin dhe eksploro çdo dhomë me ritmin tënd.'],
};
// p: camera, l: look-at, sk: drawing amount, fl/rf: first floor / roof in place, lab: plan labels, sh: shift for the hero text
const K = [
  { p: [5.24, 21, 5.5], l: [5.24, 0, 5.49], up: 1, sk: 1, fl: 0, rf: 0, lab: 1, sh: 1, c: 'plan' },
  { p: [5.24, 18, 8.5], l: [5.24, 0, 5.3], up: .6, sk: 1, fl: 0, rf: 0, lab: 1, sh: .6, c: 'ground' },
  { p: [19, 16, 21], l: [5.2, .5, 5.5], sk: .6, fl: 0, rf: 0, lab: 0, c: 'ground' },
  { p: [18, 8, 25], l: [5.2, 3, 5.5], sk: .1, c: 'house' },
  { p: [4.39, 2.3, 19], l: [4.39, 2.2, 10], c: 'front' },
  { p: [4.39, 2.06, 13.6], l: [4.39, 2.0, 8], c: 'front' },
  { p: [4.39, 2.06, 10.0], l: [4.39, 1.95, 5.0], c: 'entry' },
  { p: [4.35, 2.06, 8.0], l: [8.5, 1.8, 7.9], c: 'entry' },
  { p: [6.2, 2.06, 7.9], l: [9.8, 1.7, 3.0], c: 'living' },
  { p: [8.7, 2.06, 7.75], l: [8.0, 1.6, .5], c: 'living' },
  { p: [9.0, 2.06, 2.2], l: [6.0, 1.7, 9.5], c: 'living' },
  { p: [6.2, 2.06, 7.9], l: [3.0, 1.9, 7.9], c: 'living' },
  { p: [4.45, 2.06, 8.0], l: [4.4, 1.9, 10.5], c: 'stair' },
  { p: [4.3, 2.06, 10.15], l: [1.2, 1.3, 10.2], c: 'stair' },
  { p: [2.6, 2.1, 10.25], l: [.6, 2.3, 9.0], c: 'stair' },
  { p: [1.2, 2.95, 10.2], l: [.75, 3.5, 7.5], c: 'stair' },
  { p: [.75, 3.7, 8.9], l: [1.6, 4.5, 7.8], c: 'stair' },
  { p: [1.3, 4.66, 7.85], l: [4.0, 5.2, 8.3], c: 'stair' },
  { p: [3.2, 5.31, 8.4], l: [4.4, 5.2, 4.5], c: 'landing' },
  { p: [4.4, 5.31, 6.4], l: [8.0, 5.1, 6.4], c: 'landing' },
  { p: [6.6, 5.31, 6.0], l: [10.4, 5.0, 5.5], c: 'bed' },
  { p: [8.6, 5.31, 5.02], l: [12, 5.0, 5.1], c: 'bed' },
  { p: [15, 6.0, 5.02], l: [5.2, 4.5, 5.5], c: 'bed' },
  { p: [20.6, 2.1, 5.5], l: [28, -.4, 5.5], c: 'pool' },
  { p: [37, 3.6, 16], l: [17, .6, -3], c: 'pool' },
  { p: [92, 46, 52], l: [32, -4, 5], c: 'site' },
  { p: [42, 20, 34], l: [11, 1, 1], c: 'out' },
];
{ // fill defaults
  let prev = { sk: 0, fl: 1, rf: 1, lab: 0, up: 0, sh: 0 };
  for (const k of K) { for (const key of ['sk', 'fl', 'rf', 'lab']) if (k[key] === undefined) k[key] = key === 'sk' ? 0 : key === 'lab' ? 0 : 1; k.up ??= 0; k.sh ??= 0; prev = k; }
}
const ORDER = [...new Set(K.map(k => k.c))].filter(c => c !== 'plan');

// ---- scene ----
const canvas = $('c3d');
const { renderer, scene, camera, fit, render, setAO, warm, setLevel, level } = makeStage(canvas);
renderer.setClearColor(0x000000, 0);
goal = 40;
const villa = buildVilla();
scene.add(villa.root);
warm();
if (location.search === '?debug') window.__w = { get compare() { return compare; }, get film() { return { film, seekFilm, playFilm, openFilm, closeFilm, filmAt, LENGTH }; }, renderer, scene, camera, render, villa, THREE, K, setLevel, level, GI };
goal = 80;

// plan labels
const labWrap = $('labels');
const dec = (v, n) => v.toFixed(n).replace('.', ',');
const labRooms = ROOMS.filter(r => r.f === 'g' && !['utility', 'store'].includes(r.id));
labWrap.innerHTML = labRooms.map(r => r.area < 12
  ? `<div class="lab"><b>${r.n}</b></div>`
  : `<div class="lab"><b>${r.n}</b>${dec(r.area, 1)} m² <span>·</span> ${dec(r.w, 2)} × ${dec(r.d, 2)}</div>`).join('');
const labEls = [...labWrap.children];

// chapters
$('chap').innerHTML = ORDER.map((c, i) => `<button data-c="${c}" aria-label="Shko te ${CARDS[c][0]}">${String(i + 1).padStart(2, '0')}</button>`).join('');
const walkSec = $('walk');
const SEG_VH = 80; // scroll distance per camera stop: more = slower, smoother
walkSec.style.height = `${(K.length - 1) * SEG_VH + 100}vh`;
const scrollToKey = i => {
  const span = walkSec.offsetHeight - innerHeight;
  scrollTo({ top: walkSec.offsetTop + span * i / (K.length - 1), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
};
$('chap').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  scrollToKey(K.findIndex(k => k.c === b.dataset.c));
});

// ---- per-frame state ----
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let cur = 0, lastCard = '', last = performance.now();
let lastCur = -1, lastW = 0, lastH = 0, idle = 0;
const v3 = (a, b, s) => new THREE.Vector3(a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s);
const lerp = (a, b, s) => a + (b - a) * s;
const tmp = new THREE.Vector3();

function target() {
  const r = walkSec.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
  $('mark').style.top = `calc(${(p * 100).toFixed(2)}% - 1.5px)`;
  return p * (K.length - 1);
}

// ---- the film (film.js says where the camera is, second by second) ----
const film = { on: false, play: false, t: 0, shot: -1, stir: 0, back: null };
const fEl = $('film');
const playFilm = v => { film.play = v; $('fPlay').textContent = v ? 'Ndalo' : 'Vazhdo'; };
const seekFilm = t => { film.t = t; film.shot = -1; $('fEnd').hidden = true; };
const stir = () => { film.stir = performance.now(); fEl.classList.remove('idle'); };
function openFilm(e) {
  film.back = e && e.currentTarget; film.on = true; fEl.hidden = false;
  document.documentElement.classList.add('filming');
  seekFilm(0); playFilm(true); stir();
  $('fPlay').focus({ preventScroll: true });
}
function closeFilm() {
  if (document.fullscreenElement) document.exitFullscreen();
  film.on = film.play = false; fEl.hidden = true;
  document.documentElement.classList.remove('filming');
  $('fBlack').style.opacity = 0;
  FX.redraw = true; // the page draws only on change: give it its own view back
  if (film.back) film.back.focus({ preventScroll: true });
}
for (const b of document.querySelectorAll('[data-film]')) b.addEventListener('click', openFilm);
$('fPlay').onclick = () => { if (film.t >= LENGTH) seekFilm(0); playFilm(!film.play); };
$('fAgain').onclick = () => { seekFilm(0); playFilm(true); $('fPlay').focus({ preventScroll: true }); };
$('fX').onclick = closeFilm;
$('fPos').oninput = e => { seekFilm(e.target.value / 1000 * (LENGTH - .01)); };
$('fFull').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
fEl.addEventListener('pointermove', stir); fEl.addEventListener('pointerdown', stir);
addEventListener('keydown', e => {
  if (!film.on) return;
  stir();
  if (e.key === 'Escape') closeFilm();
  else if (e.key === ' ' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { e.preventDefault(); $('fPlay').click(); }
  else if (e.key === 'Tab') { // stay inside the film
    const all = [...fEl.querySelectorAll('button,a,input')].filter(x => x.offsetParent), i = all.indexOf(document.activeElement);
    e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && film.play) playFilm(false); });

function filmFrame(now, dt) {
  if (film.play) film.t = Math.min(LENGTH, film.t + dt);
  const F = filmAt(film.t), over = film.t >= LENGTH;
  fit();
  camera.fov = F.fov; camera.up.set(0, 1, 0);
  camera.position.set(...F.p); camera.lookAt(...F.l); camera.updateProjectionMatrix();
  houseState(F.sk, F.fl, F.rf);
  villa.updateDoors(camera.position, dt, false, F.door);
  if (F.n !== film.shot) { film.shot = F.n; $('fT').textContent = F.t[0]; $('fS').textContent = F.t[1]; }
  $('fBlack').style.opacity = over ? 1 : F.black.toFixed(3);
  $('fCap').style.opacity = over ? 0 : F.cap.toFixed(3);
  if (film.play) $('fPos').value = film.t / LENGTH * 1000;
  if (over && film.play) { playFilm(false); $('fPlay').textContent = 'Përsëri'; $('fEnd').hidden = false; stir(); }
  if (film.play && now - film.stir > 2500) fEl.classList.add('idle');
  FX.redraw = false;
  if (!over) render();
}
// how much of the drawing is left (sk), and whether the first floor (fl) and roof (rf) are in place
function houseState(sk, fl, rf) {
  villa.setSketch(sk);
  setAO(1 - sk);
  const G = villa.groups;
  G.first.visible = fl > .01; G.first.position.y = (1 - fl) * 9;
  G.roof.visible = rf > .01; G.roof.position.y = (1 - rf) * 14;
  G.caps.visible = fl < .6;
  villa.setClosed(Math.max(0, Math.min(fl, rf) * 2 - 1));
  $('lens').style.opacity = (1 - sk).toFixed(3);
}

const compare = makeCompare({ canvas, camera, villa, fit, render, houseState, FX, pen: makePen({ renderer, scene, camera, paper: PAPER }) });

function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (compare.on) { compare.frame(dt); return requestAnimationFrame(frame); }
  if (film.on) { filmFrame(now, dt); return requestAnimationFrame(frame); }
  const t = target();
  // glide after the scroll, at a calm top speed (faster only to catch up after a big jump)
  const gap = t - cur, top = (1.3 + Math.max(0, Math.abs(gap) - 2) * 1.6) * dt;
  cur = reduce ? t : cur + Math.max(-top, Math.min(top, gap * Math.min(1, dt * 3.5)));
  if (Math.abs(t - cur) < 1e-4) cur = t;

  const i = Math.min(K.length - 2, Math.floor(cur)), f = cur - i;
  const sm = f * f * (3 - 2 * f), s = .5 * f + .5 * sm;
  const a = K[i], b = K[i + 1];

  fit();
  const wide = canvas.clientWidth > 900, aspect = canvas.clientWidth / canvas.clientHeight;
  camera.fov = aspect < 1 ? 55 + (1 - aspect) * (34 + 26 * lerp(a.lab, b.lab, s)) : 55;
  camera.updateProjectionMatrix();

  const sh = lerp(a.sh, b.sh, s);
  const off = wide ? [-3.6 * sh, 0, 0] : [0, 0, -3.2 * sh];
  const pos = v3(a.p, b.p, s), look = v3(a.l, b.l, s);
  pos.x += off[0]; pos.z += off[2]; look.x += off[0]; look.z += off[2];
  const up = lerp(a.up, b.up, s);
  camera.up.set(0, 1 - up, -up).normalize();
  camera.position.copy(pos);
  camera.lookAt(look);

  const sk = lerp(a.sk, b.sk, s), fl = lerp(a.fl, b.fl, s), rf = lerp(a.rf, b.rf, s), lab = lerp(a.lab, b.lab, s);
  houseState(sk, fl, rf);
  $('sky').style.opacity = (1 - sk).toFixed(3);

  // labels
  labWrap.style.opacity = lab.toFixed(3);
  if (lab > .01) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    labRooms.forEach((r, k) => {
      tmp.set(r.cx, 3.5, r.cz).project(camera);
      labEls[k].style.left = ((tmp.x + 1) / 2 * w).toFixed(1) + 'px';
      labEls[k].style.top = ((1 - tmp.y) / 2 * h).toFixed(1) + 'px';
    });
  }

  // hero, hint, card
  const heroO = Math.max(0, 1 - cur / .7);
  $('hero').style.opacity = heroO.toFixed(3);
  $('hero').style.visibility = heroO < .01 ? 'hidden' : 'visible';
  $('hint').style.opacity = cur < .25 ? '1' : '0';
  const c = K[Math.round(cur)].c;
  if (c !== lastCard) {
    lastCard = c;
    const card = $('card');
    if (c === 'plan') card.classList.add('off');
    else {
      const [title, dim, text] = CARDS[c];
      $('cK').textContent = ['ground', 'house', 'front', 'pool', 'site'].includes(c) ? 'Jashtë' : c === 'out' ? 'Më tej' : ['landing', 'bed'].includes(c) ? 'Kati i parë' : 'Kati përdhe';
      $('cN').textContent = `${String(ORDER.indexOf(c) + 1).padStart(2, '0')} / ${String(ORDER.length).padStart(2, '0')}`;
      $('cT').textContent = title; $('cD').textContent = dim; $('cP').textContent = text;
      $('cA').hidden = c !== 'out';
      card.classList.remove('off');
    }
    for (const btn of $('chap').children) btn.classList.toggle('on', btn.dataset.c === c);
  }

  // the front door follows the camera path: open while it comes in, shut behind it and on the way to the stairs
  const ss = (a, b) => { const k = Math.min(1, Math.max(0, (cur - a) / (b - a))); return k * k * (3 - 2 * k); };
  villa.updateDoors(camera.position, dt, false, ss(4.1, 5.2) * (1 - ss(6.6, 7.5)));
  // draw only while something changes (scrolling, a door swinging, a texture or model arriving)
  // and only while the 3D section is on screen
  const wr = walkSec.getBoundingClientRect(), onScreen = wr.bottom > 0 && wr.top < innerHeight;
  const still = cur === lastCur && canvas.clientWidth === lastW && canvas.clientHeight === lastH && !FX.shadows && !FX.redraw;
  idle = still ? idle + 1 : 0;
  lastCur = cur; lastW = canvas.clientWidth; lastH = canvas.clientHeight; FX.redraw = false;
  if (onScreen && idle < 45) render();
  if (goal < 100) goal = 100;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
