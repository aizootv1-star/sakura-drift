// Start: interface first, then world building with real progress, then the loop.
import { Engine } from './core/engine.js';
import { createUI } from './ui/index.js';
import { createWorld } from './world/world.js';
import { createFx, buildCarSet, createAudio } from './world/parts.js';
import { createCar } from './assets/car/index.js';
import { createGhost } from './assets/car/ghost.js';
import { createGame } from './game/game.js';
import { createQuality, guessLevel } from './game/quality.js';
import { createProgression } from './game/progression.js';
import { store } from './game/store.js';

const canvas = document.getElementById('view'), root = document.getElementById('ui'), params = new URLSearchParams(location.search);
let game = null; const early = [];
// How often the graphics card dropped this page. Reading the storage can fail when the browser blocks it.
const losses = n => { try { if (n !== undefined) sessionStorage.setItem('lost', n); return +sessionStorage.getItem('lost') || 0; } catch { return n || 0; } };
const step = (p, label) => { if (window.__lost) return; performance.mark(label); ui.setProgress(p, label); }; // marks show in the profiler where the start spends its time
const prog = createProgression();
const ui = createUI(root, { store, onAction: (n, p) => (game ? game.onAction(n, p) : early.push([n, p])) });
ui.setProgressRef(prog);
ui.setScreen('loading', { progress: 0, label: 'Warming up the forest' });

async function boot() {
  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe) { ui.setProgress(0, 'This device has no WebGL 2. Please update Chrome or Android System WebView.'); return; }
  const level = params.get('q') || (losses() > 2 ? 'lite' : ui.settings.quality !== 'auto' ? ui.settings.quality : guessLevel(probe));
  const gpuExt = probe.getExtension('WEBGL_debug_renderer_info'), gpuName = gpuExt ? String(probe.getParameter(gpuExt.UNMASKED_RENDERER_WEBGL)).replace(/^ANGLE \((?:.*?, )?(.*?)(?: \(0x.*)?\)$/, '$1').slice(0, 32) : 'WebGL2';
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  const engine = new Engine(canvas, { quality: level }), quality = createQuality(engine, canvas); quality.resize(); addEventListener('resize', () => quality.resize()); addEventListener('orientationchange', () => setTimeout(() => quality.resize(), 180)); setTimeout(() => quality.resize(), 300);
  if (engine.fboError) { ui.setProgress(0, 'Graphics memory test failed. Please update Android System WebView or restart the app.'); return; }
  const world = await createWorld(engine, (p, l) => step(p * 0.86, l));
  step(0.88, 'Tuning the car'); await new Promise(r => setTimeout(r, 0));
  const initialCarId = prog.activeCar;
  const set = await buildCarSet(initialCarId), car = createCar(engine, set), ghostCar = createGhost(engine, set), audio = createAudio(), fx = createFx(engine, world.layout); fx.setCar(car.root);
  const L = world.layout, found = new Set(store.get('lanterns') || []);
  ui.setMap({ size: L.size, roads: L.roads.map(r => ({ id: r.id, width: 6, closed: false, points: Array.from({ length: Math.ceil(r.n / 4) + 1 }, (_, i) => { const k = Math.min(r.n - 1, i * 4); return [r.x[k], r.z[k]]; }) })),
    routes: L.routes.map(r => ({ id: r.id, name: r.name, text: ROUTE_TEXT[r.id], length: r.lengthM, closed: true, climb: r.climb, points: Array.from({ length: Math.floor(r.line.x.length / 4) }, (_, i) => [r.line.x[i * 4], r.line.y ? r.line.y[i * 4] : 0, r.line.z[i * 4]]), checkpoints: r.checkpoints, medals: world.medals[r.id].time, driftMedals: world.medals[r.id].drift })),
    lanterns: L.lanterns.map((l, i) => ({ id: i, x: l.x, z: l.z, found: found.has(i), hint: l.hint })) });
  let swapping = false;
  const swapCar = async (id) => {
    if (swapping) return;
    swapping = true;
    try {
      const oldRoot = game.car.root;
      const nextSet = await buildCarSet(id);
      const nextCar = createCar(engine, nextSet);
      engine.scene.remove(oldRoot);
      engine.meshes = engine.meshes.filter(m => { let p = m; while (p) { if (p === oldRoot) return false; p = p.parent; } return true; });
      engine.invalidateLists();
      game.setCar(nextCar);
      nextCar.update(game.vehicle.state);
      fx.setCar(nextCar.root);
      window.__car = nextCar;
      window.__sakuraDiag.activeCar = id;
      game.applyGarage(store.get('garage') || {});
      game.setConditions(game.state.cond);
      await engine.warm(() => {}, [nextCar.root]);
      oldRoot.traverse(o => { if (o.isMesh) o.geometry?.dispose?.(); });
      engine.shadows.force = true;
      engine.probe.warm = 0;
      engine.post.reset = true;
    } catch (err) {
      console.error('swapCar failed:', err);
      ui.toast('Could not switch car right now');
    } finally {
      swapping = false;
    }
  };
  game = createGame({ engine, world, car, ghostCar, audio, ui, fx, canvas, quality, prog, swapCar });
  window.__game = game; window.__engine = engine; window.__world = world; window.__car = car; window.__fx = fx;
  window.__sakuraDiag = { version: '5.2.0', plate: prog.plate, level, gpuName, caps: engine.caps, activeCar: initialCarId };
  window.__sakuraBack = () => ui.backOrExit?.();
  game.applyGarage(store.get('garage') || {}); if (losses() > 2) ui.settings.quality = 'lite'; game.applySettings(); if (losses() > 2) { quality.set('lite'); quality.top = 1; } else losses(0); game.setConditions(store.get('conditions') || 'sun');
  step(0.90, 'Sunlight and blossoms'); window.__programs = await engine.warm(k => window.__lost || ui.setProgress(0.90 + 0.07 * k, 'Sunlight and blossoms'));
  step(0.97, 'The last petals'); for (let i = 0; i < 2; i++) { game.frame(1 / 60); await new Promise(r => setTimeout(r, 0)); }
  step(1, 'Ready'); let last = performance.now(), label = '', busy = 0;
  // Thermal-aware FPS cap: stops 90/120 Hz phones from running uncapped & overheating!
  // Idles down to 8 Hz when paused/settings so the GPU cools immediately.
  const loop = now => {
    requestAnimationFrame(loop);
    if (window.__manual) return;
    const cap = game.state.paused && !game.state.photo ? 8 : Number(ui.settings.fpsCap ?? 60);
    const minMs = cap > 0 ? (1000 / cap) - 1.2 : 0;
    const elapsed = now - last;
    if (elapsed < minMs) return;
    const dt = Math.max(0.001, Math.min(0.1, elapsed / 1000));
    last = now;
    if (!(game.state.paused && !game.state.photo)) quality.tick(dt, busy, game.state.mode === 'menu');
    const t0 = performance.now();
    game.frame(dt);
    busy = performance.now() - t0;
    const infoTxt = `${quality.label} · Draw ${engine.w}×${engine.h} · Scr ${Math.round(innerWidth * (devicePixelRatio || 1))}×${Math.round(innerHeight * (devicePixelRatio || 1))} @${(devicePixelRatio || 1).toFixed(2)}x · ${gpuName}`;
    if (infoTxt !== label) ui.setInfo({ autoQuality: label = infoTxt });
  };
  requestAnimationFrame(loop);
  if (window.__lost) return; if (!params.has('play')) ui.setScreen('title'); for (const [n, p] of early) game.onAction(n, p); game.state.mode = 'menu'; engine.timing = true;
  if (params.has('play')) await game.play({ mode: params.get('play') || 'free', route: params.get('route'), conditions: params.get('w') || 'sun' });
  window.__ready = true; setTimeout(() => losses(0), 600000); // ten good minutes forgive old losses
}
const ROUTE_TEXT = { waldrunde: 'Fast bends through sakura, maples and cedars, down to the creek ford.', schreinpfad: 'Up to the shrine, through red torii gates and tight mountain hairpins.', bergkamm: 'A sweeping climb to the ridge with a crest that lifts all four wheels.' };
// Android ROMs (ColorOS/Realme UI/OneUI) often suspend WebGL context when minimizing to background.
// NEVER reload/kill the game while hidden — wait for webglcontextrestored on return!
let lostTimer = null;
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  clearTimeout(lostTimer);
  if (document.hidden) return; // background suspend — keep game alive!
  lostTimer = setTimeout(() => {
    if (document.hidden || window.__lost) return;
    window.__lost = true;
    const n = losses() + 1; losses(n);
    const text = n > 3 ? 'Graphics reset repeatedly. Close other apps and reopen.' : 'Graphics reset detected. Restarting in safer mode.';
    ui.setScreen('loading', { progress: 0, label: text }); ui.setProgress(0, text);
    if (n <= 3) setTimeout(() => location.reload(), 1200);
  }, 4000);
});
canvas.addEventListener('webglcontextrestored', () => {
  clearTimeout(lostTimer);
  window.__lost = false;
  if (game) { try { window.__engine?.post && (window.__engine.post.reset = true); } catch {} }
});
boot().catch(e => { console.error(e); window.__error = String(e.stack || e); ui.setProgress(0, 'Something went wrong while starting. Please reopen the app.'); });
