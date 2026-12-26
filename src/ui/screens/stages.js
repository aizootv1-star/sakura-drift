// 10-Stage Touge Campaign selector — smoked-glass motorsport grid (zero AI slop!).
import { h, time, points } from '../dom.js';
import { STAGES } from '../../game/stages.js';
import { CONDITIONS } from '../data.js';
import { hints } from '../widgets.js';

export function stages(ctx) {
  const prog = ctx.progress?.();
  const unlocked = prog?.unlockedStage ?? 1;
  const totalStars = prog?.totalStars?.() ?? 0;

  const starRow = n => h('span.st-stars', { 'aria-label': `${n} of 3 stars` },
    [1, 2, 3].map(i => h('i', { class: i <= n ? 'is-lit' : '' }, '★')));

  const cards = STAGES.map(st => {
    const isLocked = st.id > unlocked;
    const earned = prog?.starsFor?.(st.id) || 0;
    const cond = CONDITIONS.find(c => c.id === st.cond);
    const fmt = v => st.mode === 'time' ? time(v) : points(v);
    return h('button.st-card', {
      type: 'button',
      class: isLocked ? 'st-card is-locked' : earned === 3 ? 'st-card is-master' : 'st-card',
      'data-f': !isLocked ? true : undefined,
      disabled: isLocked,
      onclick: () => {
        if (isLocked) return;
        ctx.send('playStage', { stageId: st.id });
      },
    },
      h('div.st-head', {},
        h('span.st-num', {}, `S${String(st.id).padStart(2, '0')}`),
        h('span.st-mode', {}, st.mode === 'drift' ? 'DRIFT' : 'TIME')),
      h('b.st-title', {}, st.title),
      h('span.st-meta', {}, `${cond?.name || st.cond} · ★${fmt(st.stars[0])}`),
      h('div.st-foot', {}, isLocked ? h('span.st-lock', {}, 'LOCKED') : starRow(earned), h('span.st-rew', {}, `+${st.reward} CR`)));
  });

  const el = h('section.screen.s-stages', { 'aria-label': 'Stages' },
    h('header', {},
      h('h1', {}, 'Stages'),
      h('p.sub', {}, `${totalStars} / 30 stars · Stage ${Math.min(10, unlocked)} unlocked`)),
    h('div.st-grid', {}, cards),
    hints(['ok', 'Start'], ['back', 'Back']));
  return { el, first: cards[Math.max(0, Math.min(unlocked - 1, cards.length - 1))], back: () => ctx.go('title') };
}
