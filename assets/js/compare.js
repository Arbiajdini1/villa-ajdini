// Drawing / reality: a line you drag across the villa, the drawing on its left, the finished house on its right.
// Cheap on purpose: per viewpoint the drawing is drawn once and kept as a picture on top of the 3D view,
// so dragging only moves the edge of that picture and draws nothing in 3D.
const VIEWS = [
  { n: 'Plani', p: [5.24, 17.5, 5.5], l: [5.24, 0, 5.49], up: true, open: true, fov: 50 },
  { n: 'Nga lart', p: [21, 12, 23], l: [6.5, 1.5, 4.5] },
  { n: 'Hyrja', p: [17, 1.7, 20.5], l: [7.2, 3.1, 5.5] },
  { n: 'Pishina', p: [30.2, 1.3, 7.2], l: [9, 2.6, 4.8] },
  { n: 'Ndenja', p: [8.8, 2.06, 6.6], l: [7.5, 1.5, .5], fov: 62 },
  { n: 'Kuzhina', p: [9, 2.0, 2.6], l: [6.2, 1.6, 9.5], fov: 58 },
  { n: 'Dhoma e gjumit', p: [6.1, 5.31, 6.4], l: [10.4, 4.7, 5.3], fov: 62 },
];

export function makeCompare({ canvas, camera, villa, fit, render, pen, houseState, FX }) {
  const $ = id => document.getElementById(id);
  const el = $('cmp'), pic = $('cPic'), line = $('cLine'), g = pic.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let on = false, view = 0, next = -1, x = 100, goal = 50, idle = 0, size = '', dirty = true, back = null, drag = false;

  $('cViews').innerHTML = VIEWS.map((v, i) => `<button class="pill" data-v="${i}">${v.n}</button>`).join('');
  const place = v => {
    x = Math.min(100, Math.max(0, v));
    pic.style.clipPath = `inset(0 ${100 - x}% 0 0)`;
    line.style.left = x + '%'; line.setAttribute('aria-valuenow', Math.round(x));
    $('cTagA').style.opacity = x > 14 ? 1 : 0; $('cTagB').style.opacity = x < 86 ? 1 : 0;
  };
  const mark = i => { for (const b of $('cViews').children) b.setAttribute('aria-pressed', +b.dataset.v === i); };
  const aim = () => {
    const v = VIEWS[view], wide = canvas.clientWidth / canvas.clientHeight;
    fit();
    // on narrow windows open the lens, so the view keeps its width
    camera.fov = Math.min(95, (v.fov || 50) * (wide < 1.5 ? Math.min(1.7, 1.5 / wide) : 1));
    if (v.up) camera.up.set(0, 0, -1); else camera.up.set(0, 1, 0);
    camera.position.set(...v.p); camera.lookAt(...v.l); camera.updateProjectionMatrix();
    villa.updateDoors(camera.position, 1, false, 0);
  };
  const state = sk => { const b = VIEWS[view].open ? 0 : 1; houseState(sk, b, b); };
  // draw the paper version once and keep it
  const capture = () => {
    state(0); pen();
    if (pic.width !== canvas.width || pic.height !== canvas.height) { pic.width = canvas.width; pic.height = canvas.height; }
    g.drawImage(canvas, 0, 0);
    render(); idle = 0;
  };

  function frame(dt) {
    // the line glides by itself (opening, changing the view); by hand it follows at once
    if (next >= 0) goal = 100;
    if (!drag && x !== goal) place(calm || Math.abs(goal - x) < .15 ? goal : x + (goal - x) * Math.min(1, dt * 6));
    // change the view behind the drawing, once it covers everything
    if (next >= 0 && x > 99.5) { view = next; next = -1; goal = 50; dirty = true; }
    aim();
    const s = canvas.clientWidth + 'x' + canvas.clientHeight + 'x' + canvas.width;
    if (s !== size || FX.redraw || FX.shadows) dirty = true;
    size = s;
    if (dirty) { FX.redraw = false; capture(); dirty = false; }
    else if (idle++ < 50) render();
  }
  function open(e) {
    back = e && e.currentTarget; on = true; el.hidden = false;
    document.documentElement.classList.add('filming', 'comparing');
    view = 0; next = -1; mark(0); place(100); goal = 50; dirty = true;
    line.focus({ preventScroll: true });
  }
  function close() {
    on = drag = false; el.hidden = true;
    document.documentElement.classList.remove('filming', 'comparing');
    FX.redraw = true; // the page draws only on change: give it its own view back
    if (back) back.focus({ preventScroll: true });
  }
  const pick = i => { i = (i + VIEWS.length) % VIEWS.length; mark(i); if (i !== view || next >= 0) next = i; };

  for (const b of document.querySelectorAll('[data-compare]')) b.addEventListener('click', open);
  $('cX').onclick = close;
  $('cViews').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.v); });
  const area = $('cArea'), at = e => { const r = area.getBoundingClientRect(); goal = (e.clientX - r.left) / r.width * 100; place(goal); };
  area.addEventListener('pointerdown', e => { if (next >= 0) return; drag = true; area.setPointerCapture(e.pointerId); at(e); line.focus({ preventScroll: true }); e.preventDefault(); });
  area.addEventListener('pointermove', e => { if (drag) at(e); });
  for (const n of ['pointerup', 'pointercancel']) area.addEventListener(n, () => { drag = false; });
  addEventListener('keydown', e => {
    if (!on) return;
    if (e.key === 'Escape') close();
    else if (document.activeElement === line && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      goal = e.key === 'Home' ? 0 : e.key === 'End' ? 100 : Math.min(100, Math.max(0, goal + (e.key === 'ArrowLeft' ? -5 : 5)));
    } else if (e.key === 'Tab') { // stay inside
      const all = [line, ...el.querySelectorAll('button')], i = all.indexOf(document.activeElement);
      e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    }
  });
  return { get on() { return on; }, frame, open, close, pick, place: v => { goal = v; place(v); }, count: VIEWS.length };
}
