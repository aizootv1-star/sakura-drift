// Pure Manual Touch Controls (zero Auto-Gas!):
//   buttons = crisp Left/Right steering buttons + Handbrake + Brake + Manual Gas + Nitro
//   slider  = analog steering slider strip + Handbrake + Brake + Manual Gas + Nitro
import { h, icon } from './dom.js';
import { ICONS } from './brand.js';

export function createTouch(emit, onPause, settings) {
  const out = { steer: 0, throttle: 0, brake: 0, handbrake: 0, boost: 0 };
  const buzz = (ms = 12) => { if (settings?.haptics !== false) try { navigator.vibrate?.(ms); } catch {} };
  const send = () => emit('touch', out);
  const releases = [];

  function control(el, onMove, onUp, haptic = 0) {
    let id = null;
    const up = e => { if (e && e.pointerId !== id) return; id = null; el.classList.remove('is-down'); onUp(); send(); };
    el.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; el.setPointerCapture?.(id); el.classList.add('is-down'); if (haptic) buzz(haptic); onMove(e); send(); e.preventDefault(); });
    el.addEventListener('pointermove', e => { if (e.pointerId === id) { onMove(e); send(); } });
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', e => e.preventDefault());
    releases.push(() => { if (id !== null) { id = null; el.classList.remove('is-down'); onUp(); } });
    return el;
  }

  const knob = h('i.knob');
  const steer = control(h('div.steer', { 'aria-label': 'Steer' }, icon(ICONS.chevronLeft), h('span.rail', {}, knob), icon(ICONS.chevronRight)), e => {
    const r = steer.getBoundingClientRect(), v = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width * 0.38)));
    out.steer = Math.abs(v) < 0.04 ? 0 : v;
    knob.style.transform = `translateX(${v * 100}%)`;
  }, () => { out.steer = 0; knob.style.transform = 'none'; });

  const btnL = control(h('div.easy-btn.is-left', { 'aria-label': 'Steer left' }, icon(ICONS.chevronLeft)), () => { out.steer = -1; }, () => { if (out.steer < 0) out.steer = 0; }, 8);
  const btnR = control(h('div.easy-btn.is-right', { 'aria-label': 'Steer right' }, icon(ICONS.chevronRight)), () => { out.steer = 1; }, () => { if (out.steer > 0) out.steer = 0; }, 8);

  const pedal = (name, label, key, body, haptic = 0) => control(h('div.pedal.is-' + name, { 'aria-label': label }, body), () => { out[key] = 1; }, () => { out[key] = 0; }, haptic);
  const ribs = n => h('span.ribs', {}, Array.from({ length: n }, () => h('i')));
  const boostFill = h('i.b-fill');
  const boostBtn = pedal('boost', 'Nitro', 'boost', h('span.b-inner', {}, boostFill, icon(ICONS.boost), h('span.b-lbl', {}, 'NOS')), 16);
  const tap = (name, label, svg, fn) => h('button.tap.is-' + name, { type: 'button', 'aria-label': label, onclick: () => { buzz(10); fn(); } }, icon(svg));

  const laneTap = h('button.tap.is-lane', { type: 'button', 'aria-label': 'Reset to lane', onclick: () => { buzz(12); emit('laneReset'); } }, icon(ICONS.reset), h('span.lane-lbl', {}, 'LANE'));
  const el = h('div.touch', { 'data-steer': 'buttons' }, steer, btnL, btnR,
    pedal('hand', 'Handbrake', 'handbrake', icon(ICONS.handbrake), 10),
    pedal('brake', 'Brake', 'brake', ribs(3), 6),
    pedal('gas', 'Throttle', 'throttle', ribs(5), 6),
    boostBtn,
    laneTap,
    tap('camera', 'Change camera', ICONS.camera, () => emit('camera')),
    tap('pause', 'Pause', ICONS.pause, onPause));

  const reset = () => { const used = out.steer || out.throttle || out.brake || out.handbrake || out.boost; releases.forEach(f => f()); if (used) send(); };
  return {
    el, reset,
    setMode(layout) { el.dataset.steer = layout === 'slider' ? 'slider' : 'buttons'; },
    setBoost(pct) {
      const k = Math.max(0, Math.min(1, pct / 100));
      boostFill.style.transform = `scaleY(${k.toFixed(3)})`;
      boostBtn.classList.toggle('is-ready', pct >= 25);
      boostBtn.classList.toggle('is-full', pct >= 96);
    },
    destroy() { releases.length = 0; },
  };
}
