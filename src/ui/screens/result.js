// Result screen: Clean smoked-glass motorsport finish sheet with 3-Star mastery + NEXT STAGE!
import { h, icon, time, delta, points } from '../dom.js';
import { t } from '../lang.js';
import { medal } from '../brand.js';
import { MEDALS } from '../data.js';
import { entry, hints } from '../widgets.js';

export function result(ctx, d = {}) {
  const drift = d.mode === 'drift', value = drift ? d.score : d.time, fmt = drift ? points : time;
  const done = Number.isFinite(value), raw = d.best == null || !done ? null : value - d.best;
  const diff = raw !== null && Math.abs(raw) < 0.005 ? 0 : raw, better = diff == null ? done && !(drift && !value) : drift ? diff > 0 : diff < 0;
  const plain = s => (Math.abs(s) < 60 ? delta(s).slice(1) + ' s' : time(Math.abs(s)));
  const news = !done ? '' : drift && !value ? 'Slide through corners to score points'
    : diff === 0 ? (drift ? 'Matched personal best' : 'Matched personal best')
    : diff == null ? (drift ? 'First score recorded' : 'First time recorded')
    : better ? (drift ? t('New best (+{0})', points(diff)) : t('New best (-{0})', plain(diff)))
      : (drift ? t('Best: {0}', points(d.best)) : t('+{0} off best', plain(diff)));
  const quit = to => () => { ctx.emit('quit', { to }); ctx.go(to, { mode: d.mode, route: d.route }); };

  const starEl = Number.isFinite(d.stars)
    ? h('div.res-stars', { 'aria-label': `${d.stars} of 3 stars` }, [1, 2, 3].map(i => h('span', { class: i <= d.stars ? 'is-lit' : '' }, '★')))
    : null;

  const section = s => h('tr', {}, h('th', { scope: 'row' }, s.name), h('td.t', {}, time(s.time)),
    h('td', { class: s.delta > 0 ? 'd is-slow' : 'd' }, s.delta == null ? '' : delta(s.delta)),
    h('td.b', {}, s.delta == null ? null : h('i', { class: s.delta > 0 ? 'is-slow' : null, style: `width:${Math.min(50, Math.abs(s.delta) * 25).toFixed(1)}%` })));
  const body = drift
    ? h('dl.facts', {}, (d.facts || []).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))))
    : h('table.sections', { class: (d.sections || []).some(s => s.delta != null) ? 'sections' : 'sections is-first' }, h('tbody', {}, (d.sections || []).map(section)));

  const hasNext = d.stageId && d.stageId < 10 && d.stars >= 1;
  const acts = [
    hasNext && entry('Next Stage', () => ctx.send('playStage', { stageId: d.stageId + 1 })),
    entry('Retry', () => (d.stageId ? ctx.send('playStage', { stageId: d.stageId }) : ctx.send('restart'))),
    entry('Stages', () => { ctx.emit('quit', { to: 'stages' }); ctx.go('stages'); }),
    entry('Exit', () => ctx.emit('exit')),
  ].filter(Boolean);

  const el = h('section.screen.s-result', { 'aria-label': 'Result' },
    h('header', {},
      d.stageId ? h('p.res-tag', {}, `STAGE ${String(d.stageId).padStart(2, '0')} · ${d.stars >= 1 ? 'COMPLETE' : 'TRY AGAIN'}`) : null,
      h('h1', {}, done ? fmt(value) : 'No result'),
      h('p.sub', {}, d.name || ''),
      h('p', { class: better ? 'news is-best' : 'news' }, news)),
    h('div.prize', {},
      starEl || icon(medal(d.medal), 'coin'),
      h('p', {},
        h('b', {}, d.stageId ? `${d.stars} / 3 Stars` : (d.medal ? MEDALS[d.medal] : 'Finish')),
        d.reward ? h('span.reward-line', {}, `+${points(d.reward.coins)} CR`) : null,
        d.next && h('span', {}, t(drift ? 'Next: {0}' : 'Next: {0}', fmt(d.next.value))))),
    body,
    h('nav.actions', {}, acts),
    hints(['ok', 'Select']));
  return { el, first: el.querySelector('.actions .entry'), back: quit('stages') };
}
