// Settings. One list per topic, topics change with Q / E, LB / RB or a click.
import { h } from '../dom.js';
import { t, LANGUAGES } from '../lang.js';
import { QUALITY } from '../data.js';
import { slider, choice, hints } from '../widgets.js';

const off = v => (v === 0 ? 'Off' : v + ' %');
// Action, keyboard, gamepad, touch. This is the control scheme the game input follows.
export const KEYS = [
  ['Steer', 'A D, arrows', 'Left stick', 'Strip / Easy paddles'],
  ['Throttle', 'W, up arrow', 'RT', 'Right pedal / Auto in Easy'],
  ['Brake, reverse', 'S, down arrow', 'LT', 'Left pedal'],
  ['Handbrake', 'Space', 'A', 'Lever'],
  ['Nitro Boost', 'Shift or B', 'B / X', 'NITRO button'],
  ['Shift by hand', 'E up, Q down', 'RB up, LB down', 'Automatic'],
  ['Camera', 'C', 'Y', 'Camera button'],
  ['Look around', 'Drag mouse, V back', 'Right stick', 'Swipe upper screen'],
  ['Back to the lane', 'R', 'D-pad up', 'Top-right LANE button'],
  ['Lights', 'L', 'D-pad down', 'Automatic'],
  ['Photo mode', 'F', 'View', 'Pause menu'],
  ['Pause', 'Esc', 'Start', 'Pause button'],
];

/** data: { from: 'pause' | undefined, tab: index } */
export function settings(ctx, { from, tab = 0 } = {}) {
  const s = ctx.settings, { autoQuality } = ctx.info();
  const set = (key, value) => { s[key] = value; ctx.store.set('settings', { ...s }); ctx.emit('settings', { key, value, settings: s }); };
  const row = (label, note, control) => h('div.set', {}, h('p', {}, label, note && h('small', {}, note)), control);
  const pick = (key, label, options, note) => row(label, note, choice({ label, options, value: s[key], onInput: v => set(key, v) }));
  const slide = (key, label, note, opt) => row(label, note, slider({ label, min: 0, max: 100, step: 5, format: off, value: s[key], onInput: v => set(key, v), ...opt }));

  const tabs = [
    ['Graphics', () => [
      pick('quality', 'Quality', QUALITY, s.quality !== 'auto' ? 'Some details follow with the next start' : autoQuality ? t('Auto runs on {0} right now', t(autoQuality)) : 'Auto adapts to the frame rate'),
      pick('fpsCap', 'FPS cap', [[30, '30'], [60, '60'], [0, 'Max']], '60 FPS keeps phones cool and smooth (30 saves battery)'),
      slide('renderScale', 'Resolution', 'Lower is faster, the picture is scaled up', { min: 50 }),
      slide('motionBlur', 'Motion blur'),
      pick('showFps', 'FPS counter', [[false, 'Off'], [true, 'On']], 'Show live frame rate while driving'),
      row('Language', null, choice({ label: 'Language', options: LANGUAGES, value: s.language, onInput: v => { set('language', v); ctx.go('settings', { from }); } })),
    ]],
    ['Camera', () => [
      pick('cameraDistance', 'Distance', [['near', 'Near'], ['mid', 'Medium'], ['far', 'Far']]),
      slide('cameraShake', 'Shake', 'Bumps and speed in the camera'),
    ]],
    ['Sound', () => [slide('volumeEngine', 'Engine'), slide('volumeForest', 'Forest and ground'), slide('volumeMusic', 'Music')]],
    ['Driving', () => [
      pick('driveMode', 'Play style', [['easy', 'Easy / Kids'], ['pro', 'Pro / Manual']], 'Easy turns on Auto-Gas and huge thumb steering paddles'),
      pick('autoLane', 'Auto-Lane assist', [[true, 'On'], [false, 'Off']], 'Gently nudges car back toward road center if drifting off-shoulder'),
      pick('guideLine', '3D Guide Line', [[true, 'On'], [false, 'Off']], 'Glowing road arrows & upcoming turn alerts'),
      pick('steerHelp', 'Steering help', [['off', 'Off'], ['light', 'Light'], ['strong', 'Strong']], 'Catches the tail and makes drifts easier to hold'),
      pick('haptics', 'Vibration', [[true, 'On'], [false, 'Off']], 'Phone pulse on boosts, drifts and bumps'),
      pick('gears', 'Gearbox', [['auto', 'Automatic'], ['manual', 'Manual']]),
      pick('units', 'Speed in', [['kmh', 'km/h'], ['mph', 'mph']]),
    ]],
    ['Controls', () => [h('table.keys', {},
      h('thead', {}, h('tr', {}, h('td'), ['Keyboard', 'Gamepad', 'Touch'].map(c => h('th', { scope: 'col' }, c)))),
      h('tbody', {}, KEYS.map(r => h('tr', {}, r.map((c, i) => h(i ? 'td' : 'th', i ? {} : { scope: 'row' }, c))))))]],
    ['Licenses', () => [
      h('div.licenses', {},
        h('p', {}, h('b', {}, 'SAKURA DRIFT'), ' — Mobile Edition with Nitro Boost, Auto-Quality, Easy/Pro Controls, Seasonal Sakura Forest & Multi-Car Garage.'),
        h('p', {}, h('b', {}, 'Open Source Engine & Core Notice (MIT License):')),
        h('pre.lic-box', {},
`Copyright (c) 2026 Leonxlnx (KOMOREBI base engine)
Copyright (c) 2010-2026 three.js authors (three.js WebGL 2 library)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`),
        h('p.lic-note', {}, 'Audio is 100% procedurally synthesised at runtime (zero third-party recordings). No personal data is collected or transmitted.')),
    ]],
  ];

  let cur = -1;
  const body = h('div.sets'), keys = hints(['tabs', 'Section'], ['change', 'Change'], ['back', 'Back']);
  const heads = tabs.map(([name], i) => h('button.tab', { type: 'button', role: 'tab', 'data-f': true, 'data-noh': true, 'data-group': 'tabs', onclick: () => open(i) }, name));
  heads.forEach((b, i) => { b._focus = () => open(i); });
  function open(i) {
    if (i === cur) return;
    cur = i;
    // aria-checked lets nav.js return to the open topic when the focus moves up into the row.
    heads.forEach((b, n) => { b.setAttribute('aria-selected', n === i); b.setAttribute('aria-checked', n === i); });
    body.replaceChildren(...tabs[i][1]());
    keys.classList.toggle('is-plain', !body.querySelector('[data-f]')); // nothing to change in the overview of the controls
  }
  open(Math.min(tab, tabs.length - 1));
  const el = h('section.screen.s-settings', { 'aria-label': 'Settings' },
    h('header', {}, h('h1', {}, 'Settings'), h('div.tabs', { role: 'tablist' }, heads)), body, keys);
  return {
    el, first: body.querySelector('[data-f]') || heads[cur],
    tab: d => { open((cur + d + tabs.length) % tabs.length); (body.querySelector('[data-f]') || heads[cur]).focus({ preventScroll: true }); return true; },
    back: () => (from === 'pause' ? ctx.go('pause') : ctx.go('menu', { focus: 4 })),
  };
}
