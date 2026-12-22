// The film: about 80 seconds of slow camera shots through the villa, cut together through black.
// It only decides where the camera is and what state the house is in at a given second; walk.js draws it.
// p: camera positions, l: look-at points (each a smooth curve through its points), d: seconds,
// t: caption [title, line], fov: lens. Optional per shot: sk / build (drawing turning into the house), door.
const SHOTS = [
  { d: 10, p: [[5.24, 24, 7.6], [13, 18, 16.5], [21, 10, 22]], l: [[5.24, 0, 5.4], [5.2, 1.5, 5.5], [5.2, 3, 5.5]], fov: 46, build: true, t: ['Nga vizatimi', 'te shtëpia'] },
  { d: 8, p: [[4.39, 2.6, 41], [4.39, 2.0, 30], [4.39, 1.9, 19]], l: [[4.39, 3.2, 10], [4.39, 3.2, 8], [4.39, 3.4, 8]], fov: 42, t: ['Hyrja', 'Mes selvive'] },
  { d: 7, p: [[13.5, 1.3, 25], [16, 1.5, 21.5], [17.6, 1.8, 17.5]], l: [[6.5, 3.4, 6], [6.5, 3.4, 6], [6.5, 3.4, 5.5]], fov: 42, t: ['Fasada nga kopshti', 'Gur, dru dhe dritë'] },
  { d: 7, p: [[4.39, 2.06, 14.2], [4.39, 2.06, 11.9], [4.39, 2.06, 9.7]], l: [[4.39, 2.0, 7], [4.39, 1.95, 5], [4.39, 1.9, 3]], fov: 54, door: true, t: ['Brenda', 'Kati përdhe'] },
  { d: 8, p: [[8.7, 2.06, 7.75], [8.8, 2.06, 6.2], [8.9, 2.0, 4.4]], l: [[8.0, 1.5, .5], [7.6, 1.5, .5], [7.0, 1.4, .5]], fov: 56, t: ['Ndenja', '52 m² nën një tavan'] },
  { d: 7, p: [[9.0, 2.0, 2.2], [9.0, 2.0, 3.1], [8.9, 2.0, 4.0]], l: [[6.0, 1.6, 9.5], [6.3, 1.5, 9.5], [6.7, 1.4, 9.5]], fov: 54, t: ['Ngrënia & kuzhina', 'Një dhomë, një familje'] },
  { d: 7, p: [[6.3, 5.31, 6.2], [7.3, 5.31, 5.8], [8.2, 5.25, 5.3]], l: [[10.4, 4.9, 5.4], [10.6, 4.9, 5.4], [12, 4.9, 5.2]], fov: 54, t: ['Dhoma e gjumit', 'Dritare mbi kopsht'] },
  { d: 9, p: [[30.2, 1.0, 12], [30.2, 1.0, 8], [30.2, 1.1, 4]], l: [[9, 2.3, 4], [9, 2.3, 4.6], [9, 2.3, 5.2]], fov: 48, t: ['Pishina', '5 × 12 metra'] },
  { d: 7, p: [[15.9, 1.7, 2.4], [15.3, 1.7, .6], [14.8, 1.7, -1.4]], l: [[14.2, 1.4, -8.4], [14.2, 1.4, -8.4], [14.2, 1.4, -8.4]], fov: 48, t: ['Skara', 'Tryeza për tetë veta'] },
  { d: 8, p: [[60, 1.2, 9.4], [53, 1.5, 8.9], [46, 1.9, 8.4]], l: [[8, 2.4, 5.5], [8, 2.4, 5.5], [8, 2.6, 5.5]], fov: 34, t: ['Ullishtja', '6.000 m² tokë'] },
  { d: 11, p: [[34, 9, 40], [50, 19, 38], [74, 36, 44]], l: [[8, 2, 5], [12, 0, 5], [22, -2, 5]], fov: 44, t: ['Villa Ajdini', 'Durrës · 2026'] },
];
let at = 0;
for (const s of SHOTS) { s.from = at; at += s.d; }
export const LENGTH = at;

const FADE = .7; // seconds down to black and up again at each cut
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// a quadratic curve through three points: position at 0, .5 and 1
const curve = (q, s) => q[0].map((a, i) => {
  const b = q[1][i], c = q[2][i];
  return a + s * (4 * b - 3 * a - c) + s * s * (2 * a + 2 * c - 4 * b);
});

export function filmAt(time) {
  const t = Math.min(LENGTH - 1e-3, Math.max(0, time));
  const n = SHOTS.findIndex(s => t < s.from + s.d), S = SHOTS[n], u = t - S.from, k = u / S.d;
  // steady speed with soft ends, so a shot never starts or stops dead
  const s = .75 * k + .25 * k * k * (3 - 2 * k);
  const first = n === 0, end = n === SHOTS.length - 1, out = end ? 2.2 : FADE;
  return {
    n, u, p: curve(S.p, s), l: curve(S.l, s), fov: S.fov, t: S.t,
    black: Math.max(1 - smooth(0, first ? 1.2 : FADE, u), smooth(S.d - out, S.d - .08, u)),
    cap: smooth(S.build ? 5 : 1, S.build ? 5.8 : 1.8, u) * (1 - smooth(S.d - 1.5, S.d - .8, u)),
    sk: S.build ? 1 - smooth(1.8, 5.2, u) : 0,
    fl: S.build ? smooth(2.6, 5.6, u) : 1,
    rf: S.build ? smooth(4.2, 7.4, u) : 1,
    door: S.door ? smooth(.2, 1.9, u) : 0,
  };
}
