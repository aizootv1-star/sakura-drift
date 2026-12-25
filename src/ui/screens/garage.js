// Garage: car selector (Kaze V12 plate 0407 + unlockable Kuro GT), paint and rim unlocks.
import { h, icon, points } from '../dom.js';
import { t } from '../lang.js';
import { mark, ICONS } from '../brand.js';
import { PAINTS, RIMS, CARS } from '../data.js';
import { hints } from '../widgets.js';

export function garage(ctx) {
  const now = ctx.garage(), prog = ctx.progress?.();
  const coinNode = document.createTextNode(points(prog?.coins ?? 0));
  const refreshCoins = () => { coinNode.data = points(prog?.coins ?? 0); };

  const carName = h('h1'), carSub = h('p.sub'), facts = h('dl.facts');
  const carBtns = CARS.map(c => {
    const owned = !c.cost || !prog || prog.hasCar(c.id);
    const label = owned ? c.name : `${c.name} · ${c.cost}`;
    const btn = h('button.car-pill', {
      type: 'button', 'data-f': true, 'data-noh': true, 'data-id': c.id,
      'aria-checked': (prog?.activeCar || 'kaze') === c.id,
      onclick: () => chooseCar(c, btn),
    }, !owned && icon(ICONS.lock), h('span', {}, label));
    return btn;
  });

  function showCar(c) {
    carName.textContent = c.name;
    carSub.textContent = c.kind;
    facts.replaceChildren(...c.specs.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
    carBtns.forEach((b, i) => b.setAttribute('aria-checked', CARS[i].id === c.id));
  }
  function chooseCar(c, btn) {
    if (prog && !prog.hasCar(c.id)) {
      if (!prog.unlockCar(c.id, c.cost)) { ctx.emit('sound', { name: 'uiBack' }); return; }
      btn.querySelector('.icon')?.remove();
      btn.querySelector('span').textContent = c.name;
      refreshCoins();
      ctx.emit('sound', { name: 'medal' });
    } else if (prog) prog.selectCar(c.id);
    showCar(c);
    ctx.emit('car', { id: c.id });
  }
  showCar(CARS.find(c => c.id === (prog?.activeCar || 'kaze')) || CARS[0]);

  function shelf(title, all, key) {
    const name = h('b'), line = h('span.line');
    const chips = all.map(c => {
      const locked = key === 'paint' && c.cost > 0 && prog && !prog.hasPaint(c.id);
      const el = h('button.chip', {
        type: 'button', role: 'radio', 'data-f': true, 'data-noh': true, 'data-group': key, 'data-id': c.id,
        'aria-label': locked ? `${c.name} (${c.cost} coins)` : c.name,
        class: locked ? 'chip is-locked' : 'chip',
        style: `--c:${c.srgb};--f:${c.flake || c.srgb}`,
        onclick: () => pick(c, false, el),
      }, h('i'), locked ? h('span.chip-cost', {}, c.cost) : null);
      el._focus = () => { if (!locked) pick(c, false, el); else { name.textContent = `${t(c.name)} (${c.cost})`; line.textContent = t(c.text || ''); } };
      return el;
    });
    function pick(c, first, chipEl) {
      if (!first && key === 'paint' && c.cost > 0 && prog && !prog.hasPaint(c.id)) {
        if (!prog.unlockPaint(c.id, c.cost)) { ctx.emit('sound', { name: 'uiBack' }); return; }
        chipEl?.classList.remove('is-locked');
        chipEl?.querySelector('.chip-cost')?.remove();
        refreshCoins();
        ctx.emit('sound', { name: 'lantern' });
      }
      name.textContent = t(c.name); line.textContent = t(c.text || '');
      chips.forEach(e => e.setAttribute('aria-checked', e.dataset.id === c.id));
      if (first || now[key] === c.id) return;
      now[key] = c.id;
      ctx.store.set('garage', { ...now });
      ctx.emit('garage', { paint: now.paint, rim: now.rim, changed: key });
    }
    pick(all.find(c => c.id === now[key]) || all[0], true);
    return h('div.shelf', { role: 'radiogroup', 'aria-label': title }, h('p.pick', {}, h('span', {}, title), name, line), h('div.chips', { 'data-n': all.length }, chips));
  }

  const paint = shelf('Paint', PAINTS, 'paint'), rim = shelf('Rims', RIMS, 'rim');
  const el = h('section.screen.s-garage', { 'aria-label': 'Garage' },
    h('header', {},
      h('div.garage-top', {}, h('div.badge', { html: mark() }), h('span.garage-coins', {}, icon(ICONS.coin), coinNode)),
      carName, carSub, facts,
      h('div.car-pills', { role: 'radiogroup', 'aria-label': 'Cars' }, carBtns)),
    h('div.shelves', {}, paint, rim), hints(['change', 'Colour'], ['back', 'Done']));
  return { el, first: paint.querySelector('[aria-checked=true]') || carBtns[0], back: () => ctx.go('menu', { focus: 3 }) };
}
