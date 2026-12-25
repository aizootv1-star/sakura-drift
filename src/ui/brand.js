import { HAYATE } from '../assets/car/fittings/mark.js';
// Own marks and icons, all drawn as paths. One idea runs through them: the leaf-shaped gap that lets light through the canopy.

/** Lens with two pointed ends, the leaf gap. (cx, cy) centre, len tip to tip, sag half width, deg tilt. */
export function leafPath(cx, cy, len, sag, deg, reverse = false) {
  const a = deg * Math.PI / 180, dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2;
  const r = +((len * len / 4 + sag * sag) / (2 * sag)).toFixed(3), f = n => +n.toFixed(3), s = reverse ? 0 : 1;
  return `M${f(cx - dx)} ${f(cy - dy)}A${r} ${r} 0 0 ${s} ${f(cx + dx)} ${f(cy + dy)}A${r} ${r} 0 0 ${s} ${f(cx - dx)} ${f(cy - dy)}Z`;
}
const disc = (cx, cy, r) => `M${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`;

// Capitals on a 100 unit cap height. Solid masses, every counter is a leaf gap with the same tilt.
const TILT = -58;
const GLYPHS = {
  S: { w: 80, d: 'M74 22C70 8 56 0 38 0 16 0 2 12 2 29 2 45 14 54 39 59 53 62 58 67 58 74 58 80 51 83 41 83 29 83 21 77 19 67L0 71C4 90 19 102 42 102 65 102 82 90 82 71 82 54 70 45 45 40 31 37 26 32 26 26 26 20 31 17 40 17 49 17 55 21 57 29Z' },
  A: { w: 94, d: 'M34 0H60L94 100H68L61 77H33L26 100H0ZM39 57H55L47 26Z' },
  K: { w: 88, d: 'M0 0H25V100H0ZM30 50 62 0H91L58 50 93 100H63Z' },
  U: { w: 84, d: 'M0 0H25V60C25 74 31 81 42 81 53 81 59 74 59 60V0H84V62C84 87 67 102 42 102 17 102 0 87 0 62Z' },
  R: { w: 86, d: 'M0 0H50A34 34 0 0 1 60 66.5L88 100H57L34 70H25V100H0Z' + leafPath(46, 35, 40, 8, TILT) },
  D: { w: 88, d: 'M0 0H44C71 0 88 20 88 50 88 80 71 100 44 100H0Z' + leafPath(44, 50, 56, 13, -90) },
  F: { w: 68, d: 'M0 0H68V21H25V41H60V61H25V100H0Z' },
  T: { w: 78, d: 'M0 0H78V21H52V100H26V21H0Z' },
  I: { w: 25, d: 'M0 0H25V100H0Z' },
  ' ': { w: 30, d: '' },
};
const KERN = { SA: 2, AK: 3, KU: 5, UR: 6, RA: 2, DR: 6, RI: 8, IF: 8, FT: 4 };

const svg = (w, h, body, cls = '', label = '') =>
  `<svg class="${cls}" viewBox="0 0 ${w} ${h}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} focusable="false">${body}</svg>`;

/** Stylized five-petal Sakura blossom badge. */
export const mark = (cls = 'mark') => svg(100, 100,
  [0, 72, 144, 216, 288].map(a => `<path fill="#ff9ebb" transform="rotate(${a} 50 50)" d="M50 47C36 33 34 10 47 7L50 14L53 7C66 10 64 33 50 47Z"/>`).join('') +
  '<circle cx="50" cy="50" r="9" fill="#ffc233"/>', cls, 'Sakura Drift');

/** Wordmark SAKURA DRIFT. */
export function wordmark(cls = 'wordmark') {
  let x = 0, body = '';
  const word = 'SAKURA DRIFT';
  for (let i = 0; i < word.length; i++) {
    const ch = word[i], g = GLYPHS[ch];
    if (g?.d) {
      const fill = i >= 7 ? ' style="fill:#ff9ebb"' : '';
      body += `<path fill-rule="evenodd"${fill} transform="translate(${x} 0)" d="${g.d}"/>`;
    }
    x += (g?.w ?? 30) + (KERN[ch + word[i + 1]] ?? 7);
  }
  return `<svg class="${cls}" viewBox="0 -4 ${x} 110" role="img" aria-label="Sakura Drift" focusable="false">${body}</svg>`;
}

/** Car emblem mark used in the garage. */
export const hayate = (cls = 'hayate') => svg(60, 60,
  HAYATE.map(s => `<path d="M${s.map(([x, y]) => `${(30 + x * 30).toFixed(2)} ${(30 - y * 30).toFixed(2)}`).join('L')}Z"/>`).join(''), cls, 'Sakura Drift Garage');

/** Medal: struck disc split along the leaf gap. */
export const medal = (kind, cls = 'medal') => svg(120, 120,
  `<circle class="m-ring" cx="60" cy="60" r="58.5" fill="none" stroke-width="1.5"/><path class="m-lit" fill-rule="evenodd" d="${disc(60, 60, 50) + leafPath(60, 60, 70, 12, TILT)}"/>` +
  `<path class="m-shade" d="${halfDisc(60, 60, 50, TILT)}"/>`, `${cls} is-${kind || 'none'}`);

// Right half of a disc along a tilted axis, minus the leaf gap on that side.
function halfDisc(cx, cy, r, deg) {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), f = n => +n.toFixed(2);
  const L = 70, g = 12, lr = f((L * L / 4 + g * g) / (2 * g)), at = d => `${f(cx + c * d)} ${f(cy + s * d)}`;
  return `M${at(-r)}A${r} ${r} 0 0 0 ${at(r)}L${at(L / 2)}A${lr} ${lr} 0 0 1 ${at(-L / 2)}Z`;
}

// Line icons on a 24 grid. Straight ends, one stroke weight, colour comes from the text.
const line = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${d}"/>${extra}</svg>`;
export const ICONS = {
  arrow: line('M3 12H20M14 6 20 12 14 18'),
  chevronLeft: line('M15 4 7 12 15 20'),
  chevronRight: line('M9 4 17 12 9 20'),
  pause: line('M8.5 5V19M15.5 5V19'),
  camera: line('M3 7.5H7.5L9 5H15L16.5 7.5H21V18.5H3Z', '<circle cx="12" cy="12.75" r="3.25"/>'),
  lantern: line('M12 2.5V5M4.5 8.5 12 5 19.5 8.5H4.5M7.5 8.5V14.5H16.5V8.5M5.5 14.5H18.5M10 14.5V20.5M14 14.5V20.5M7 20.5H17'),
  turn: line('M5 21V9.5A5.5 5.5 0 0 1 16 9.5V19M11 14.5 16 19.5 21 14.5'),
  handbrake: line('M10 16.5V7.5H12.8A2.6 2.6 0 0 1 12.8 12.7H10M4.6 5.5A9.6 9.6 0 0 0 4.6 18.5M19.4 5.5A9.6 9.6 0 0 1 19.4 18.5', '<circle cx="12" cy="12" r="7"/>'),
  boost: line('M13 2 4.5 13H11.5L10.5 22 19.5 10.5H12.5Z'),
  coin: line('', '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>'),
  lock: line('M7.5 11V8A4.5 4.5 0 0 1 16.5 8V11M5.5 11H18.5V20.5H5.5Z'),
  rotate: line('M3.5 6.5H12V22H3.5ZM6.5 19.5H9M11 2.5H13.5A6 6 0 0 1 19.5 8.5V13M16.5 10.5 19.5 13.5 22.5 10.5'),
  reset: line('M5 12A7 7 0 1 0 8 6.3M8 2.5V6.7H12.2'),
};
