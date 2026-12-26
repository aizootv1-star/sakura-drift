// Loading (hero artwork + clean progress bar), Smoked-Glass Title Screen (1-tap PLAY -> Stage!), Menu & Pause.
import { h, icon } from '../dom.js';
import { t } from '../lang.js';
import { wordmark, mark, ICONS } from '../brand.js';
import { MODES, TIPS } from '../data.js';
import { entry, hints } from '../widgets.js';
import { SPLASH_DATA_URL } from '../splash-asset.js';

export function loading(ctx, { progress = 0, label = '', tip } = {}) {
  const bar = h('i'), text = h('span', {}, label), num = h('span.num');
  const tips = TIPS.filter(tip => !tip.keys || ctx.input() !== 'touch').map(tip => tip.text || tip), n = (ctx.store.get('starts') || 0) % tips.length;
  ctx.store.set('starts', n + 1);
  const track = h('div.bar', { role: 'progressbar', 'aria-label': 'Loading progress' }, bar);
  const heroBg = h('img.splash-bg', { src: SPLASH_DATA_URL, alt: '', decoding: 'sync' });
  const box = h('div.load', {},
    h('div.load-brand', {}, h('div.emblem', { html: mark('mark') }), h('div.word', { html: wordmark() })),
    track,
    h('p.state', {}, text, num),
    h('p.tip', {}, tip || tips[n]));
  const el = h('section.screen.s-loading', { 'aria-label': 'Loading' }, heroBg, h('div.splash-scrim'), box);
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
  const prog = ctx.progress?.();
  const nextStage = prog?.unlockedStage ?? 1;
  const playNext = () => ctx.send('playStage', { stageId: nextStage });
  const playBtn = h('button.hero-play', { type: 'button', 'data-f': true, onclick: e => { e.stopPropagation(); playNext(); } },
    h('span.hp-label', {}, `PLAY STAGE ${String(nextStage).padStart(2, '0')}`), icon(ICONS.arrow));
  const pill = (label, fn) => h('button.title-pill', { type: 'button', onclick: e => { e.stopPropagation(); ctx.emit('start'); fn(); } }, label);
  const exitPill = h('button.title-pill.is-exit', { type: 'button', onclick: e => { e.stopPropagation(); ctx.emit('exit'); } }, 'QUIT');
  const pills = h('div.title-pills', {},
    pill('Stages (10)', () => ctx.go('stages')),
    pill('Free Drive', () => ctx.send('play', { mode: 'free' })),
    pill('Garage', () => ctx.go('garage')),
    pill('Settings', () => ctx.go('settings')),
    exitPill);
  const el = h('section.screen.s-title', { 'aria-label': 'Title' },
    h('div.title-brand', {}, h('div.word', { html: wordmark() }), h('p.title-sub', {}, 'PLATE 0407 · MANUAL TOUGE')),
    h('div.title-cta', {}, playBtn, pills));
  return { el, first: playBtn, any: key => { if (key === 'Escape' || key === 'Tab') return false; playNext(); return true; } };
}

function list(items, line) {
  return h('nav.list', {}, items.map(([label, fn, text]) => entry(label, fn, { focus: () => { if (line) line.textContent = t(text); } })));
}

export function menu(ctx, { focus = 0 } = {}) {
  const line = h('p.line'), prog = ctx.progress?.();
  const meta = prog ? h('div.menu-meta', {},
    h('div.meta-top', {},
      h('span.meta-rank', {}, `★ ${prog.totalStars?.() ?? 0}/30`),
      h('span.meta-coins', {}, `${prog.coins} CR`))) : null;
  const nav = list([
    ['Stages', () => ctx.go('stages'), '10 handcrafted stages with Start/Finish gantry & 3-star goals.'],
    [MODES.free.name, () => ctx.go('conditions', { mode: 'free' }), 'Roam all mountain roads and find 12 hidden lanterns.'],
    ['Garage', () => ctx.go('garage'), 'Cars, metallic paints & rims — Plate 0407.'],
    ['Settings', () => ctx.go('settings'), 'FPS cap, manual controls, sound & licenses.'],
    ['Quit Game', () => ctx.emit('exit'), 'Save progress and exit Sakura Drift.'],
  ], line);
  const el = h('section.screen.s-menu', { 'aria-label': 'Main menu' }, h('div.word', { html: wordmark() }), meta, h('div.foot', {}, nav, line), hints(['ok', 'Select']));
  return { el, first: nav.children[focus], back: () => ctx.go('title') };
}

export function pause(ctx, { mode = 'free', name = '' } = {}) {
  const items = [
    ['Resume', () => ctx.emit('resume')],
    mode === 'free' ? ['Weather', () => ctx.go('conditions', { mode, from: 'pause' })] : ['Restart Stage', () => ctx.send('restart')],
    ['Back to Lane', () => ctx.emit('reset')],
    ['Settings', () => ctx.go('settings', { from: 'pause' })],
    ['Stages', () => { ctx.emit('quit', { to: 'stages' }); ctx.go('stages'); }],
    ['Quit Game', () => ctx.emit('exit')],
  ];
  const el = h('section.screen.s-pause', { 'aria-label': 'Pause' },
    h('header', {}, h('h1', {}, 'Pause'), h('p.sub', {}, name || MODES[mode].name)), h('div.foot', {}, list(items)), hints(['ok', 'Select'], ['back', 'Resume']));
  return { el, back: () => ctx.emit('resume') };
}
