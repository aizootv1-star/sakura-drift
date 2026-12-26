// Loading (AAA hero splash artwork), 1-Tap Title screen, Main menu and Pause.
import { h, icon } from '../dom.js';
import { t } from '../lang.js';
import { wordmark, mark, ICONS } from '../brand.js';
import { MODES, TIPS } from '../data.js';
import { entry, hints } from '../widgets.js';
import { createLeaves } from '../leaves.js';
import { SPLASH_DATA_URL } from '../splash-asset.js';

/** data: { progress, label, tip }. A label that ends like a sentence means loading has stopped. */
export function loading(ctx, { progress = 0, label = '', tip } = {}) {
  const bar = h('i'), text = h('span', {}, label), num = h('span.num');
  const tips = TIPS.filter(tip => !tip.keys || ctx.input() !== 'touch').map(tip => tip.text || tip), n = (ctx.store.get('starts') || 0) % tips.length;
  ctx.store.set('starts', n + 1);
  const track = h('div.bar', { role: 'progressbar', 'aria-label': 'Loading progress' }, bar);
  const heroBg = h('img.splash-bg', { src: SPLASH_DATA_URL, alt: '', decoding: 'sync' });
  const petals = h('div.splash-petals', { 'aria-hidden': 'true' },
    Array.from({ length: 14 }, (_, i) => h('i.petal', { style: `--i:${i};left:${(i * 7.3 + 4) % 96}%;animation-delay:${-(i * 0.85)}s;animation-duration:${5.5 + (i % 5) * 1.1}s` })));
  const box = h('div.load', {},
    h('div.load-brand', {}, h('div.emblem', { html: mark('mark') }), h('div.word', { html: wordmark() })),
    track,
    h('p.state', {}, text, num),
    h('p.tip', {}, tip || tips[n]));
  const el = h('section.screen.s-loading', { 'aria-label': 'Loading' }, heroBg, h('div.splash-scrim'), petals, box);
  const set = (p, l) => {
    bar.style.transform = `scaleX(${p})`;
    num.textContent = Math.round(p * 100) + ' %';
    track.setAttribute('aria-valuenow', Math.round(p * 100));
    if (l != null) { text.textContent = t(l); box.classList.toggle('is-stopped', /[.!]$/.test(l)); }
  };
  set(progress, label);
  return { el, progress: set, jump: () => {}, dispose: () => {} };
}

export function title(ctx) {
  const quickPlay = () => ctx.send('quickPlay');
  const playBtn = h('button.hero-play', { type: 'button', 'data-f': true, onclick: e => { e.stopPropagation(); quickPlay(); } },
    h('span.hp-label', {}, 'TAP TO PLAY'), icon(ICONS.arrow));
  const pill = (label, fn) => h('button.title-pill', { type: 'button', onclick: e => { e.stopPropagation(); ctx.emit('start'); fn(); } }, label);
  const exitPill = h('button.title-pill.is-exit', { type: 'button', onclick: e => { e.stopPropagation(); ctx.emit('exit'); } }, 'EXIT');
  const pills = h('div.title-pills', {},
    pill('Routes', () => ctx.go('routes', { mode: 'time' })),
    pill('Drift', () => ctx.go('routes', { mode: 'drift' })),
    pill('Garage', () => ctx.go('garage')),
    pill('Weather', () => ctx.go('conditions', { mode: 'free' })),
    pill('Settings', () => ctx.go('settings')),
    exitPill);
  const el = h('section.screen.s-title', { 'aria-label': 'Title', onclick: quickPlay },
    h('div.title-brand', {}, h('div.word', { html: wordmark() }), h('p.title-sub', {}, 'PLATE 0407 · PHOTOREAL TOUGE')),
    h('div.title-cta', {}, playBtn, pills));
  return { el, first: playBtn, any: key => { if (key === 'Escape' || key === 'Tab') return false; quickPlay(); return true; } };
}

function list(items, line) {
  return h('nav.list', {}, items.map(([label, fn, text]) => entry(label, fn, { focus: () => { if (line) line.textContent = t(text); } })));
}

/** data: { focus: index of the entry that gets the focus } */
export function menu(ctx, { focus = 0 } = {}) {
  const line = h('p.line'), l = ctx.lanterns(), prog = ctx.progress?.();
  const missions = prog?.missions?.() || [];
  const meta = prog ? h('div.menu-meta', {},
    h('div.meta-top', {},
      h('span.meta-rank', {}, `LV ${prog.rank.level}`),
      h('span.meta-coins', {}, `${prog.coins} coins`),
      h('span.meta-streak', {}, `Day ${prog.streak}`)),
    h('div.meta-xp', {}, h('i', { style: `transform:scaleX(${prog.rank.pct.toFixed(3)})` })),
    missions.length ? h('ul.missions', {}, missions.map(m =>
      h('li', { class: m.done ? 'is-done' : '' },
        h('span', {}, m.label),
        h('b', {}, m.done ? '✓' : `${Math.round(m.value)}/${m.target}`)))) : null) : null;
  const nav = list([
    [MODES.free.name, () => ctx.go('conditions', { mode: 'free' }), l.total ? t('{0}. {1} of {2} lanterns found.', t(MODES.free.text), l.found, l.total) : t(MODES.free.text) + '.'],
    [MODES.time.name, () => ctx.go('routes', { mode: 'time' }), t(MODES.time.text) + '.'],
    [MODES.drift.name, () => ctx.go('routes', { mode: 'drift' }), t(MODES.drift.text) + '.'],
    ['Garage', () => ctx.go('garage'), 'Cars, paints and rims — Plate 0407.'],
    ['Settings', () => ctx.go('settings'), 'FPS cap, Easy/Kids mode, Auto-Lane, sound & licenses.'],
    ['Exit Game', () => ctx.emit('exit'), 'Save progress and quit Sakura Drift.'],
  ], line);
  const el = h('section.screen.s-menu', { 'aria-label': 'Main menu' }, h('div.word', { html: wordmark() }), meta, h('div.foot', {}, nav, line), hints(['ok', 'Select']));
  return { el, first: nav.children[focus], back: () => ctx.go('title') };
}

/** data: { mode, name } name = route or place shown under the title */
export function pause(ctx, { mode = 'free', name = '' } = {}) {
  const items = [
    ['Resume', () => ctx.emit('resume')],
    mode === 'free' ? ['Weather and light', () => ctx.go('conditions', { mode, from: 'pause' })] : ['Restart', () => ctx.send('restart')],
    ['Back to the lane', () => ctx.emit('reset')],
    ['Photo mode', () => ctx.emit('photo', { open: true })],
    ['Settings', () => ctx.go('settings', { from: 'pause' })],
    mode !== 'free' && ['Other route', () => { ctx.emit('quit', { to: 'routes' }); ctx.go('routes', { mode }); }],
    ['Main menu', () => { ctx.emit('quit', { to: 'menu' }); ctx.go('menu'); }],
    ['Exit Game', () => ctx.emit('exit')],
  ].filter(Boolean);
  const next = mode === 'free' && ctx.nextLantern()?.hint;
  const el = h('section.screen.s-pause', { 'aria-label': 'Pause' },
    h('header', {}, h('h1', {}, 'Pause'), h('p.sub', {}, name || MODES[mode].name), next && h('p.hint-line', {}, t('Next lantern: {0}', t(next)))), h('div.foot', {}, list(items)), hints(['ok', 'Select'], ['back', 'Resume']));
  return { el, back: () => ctx.emit('resume') };
}
