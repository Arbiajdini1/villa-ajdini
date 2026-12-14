{
  const DRAW = [
    ['plan-ground', 'Plani i katit përdhe', '002'],
    ['plan-first', 'Plani i katit të parë', '003'],
    ['furniture-ground', 'Mobilimi i katit përdhe', '004'],
    ['furniture-first', 'Mobilimi i katit të parë', '005'],
    ['roof', 'Plani i çatisë', '006'],
    ['section', 'Prerja 1-1', '007'],
    ['elev-west', 'Fasada perëndimore', '008'],
    ['elev-north', 'Fasada veriore', '009'],
    ['elev-east', 'Fasada lindore', '010'],
    ['elev-south', 'Fasada jugore', '011'],
  ];
  const REND = [
    ['render-south', 'Pamja nga jugu', '012'],
    ['render-southwest', 'Kopshti dhe pavijoni', '013'],
    ['render-garden', 'Tarraca e pishinës', '014'],
    ['render-northwest', 'Këndi veri-perëndimor', '015'],
  ];
  const ALL = [...DRAW, ...REND];
  const card = ([f, t, s]) => `<button class="fig" data-f="${f}"><img src="assets/img/${f}-t.jpg" alt="${t}" loading="lazy" width="900" height="675"><span class="mono">${t}<small>${s}</small></span></button>`;
  document.getElementById('gDraw').innerHTML = DRAW.map(card).join('');
  document.getElementById('gRend').innerHTML = REND.map(card).join('');

  const dlg = document.getElementById('lb'), img = document.getElementById('lbI'), cap = document.getElementById('lbT');
  let at = 0;
  const show = i => {
    at = (i + ALL.length) % ALL.length;
    const [f, t, s] = ALL[at];
    img.src = `assets/img/${f}.jpg`; img.alt = t; cap.textContent = `${t} · fleta ${s}`;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('.fig'); if (!b) return;
    show(ALL.findIndex(a => a[0] === b.dataset.f));
    dlg.showModal();
  });
  document.getElementById('lbX').onclick = () => dlg.close();
  document.getElementById('lbP').onclick = () => show(at - 1);
  document.getElementById('lbN').onclick = () => show(at + 1);
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.tagName === 'FIGURE') dlg.close(); });
  document.addEventListener('keydown', e => {
    if (!dlg.open) return;
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
}
