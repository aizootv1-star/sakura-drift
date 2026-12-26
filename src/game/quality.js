// Picks a quality level and keeps the frame rate up by scaling the internal resolution.
import { LEVELS, QUALITY } from '../core/engine.js';
import { createMaterial } from '../core/material.js';
const ORDER = LEVELS, NAMES = { lite: 'Lite', mobile: 'Mobile', low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra', max: 'Max' };

export function createQuality(engine, canvas) {
  const isTouch = matchMedia?.('(pointer: coarse)').matches || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  const q = { mode: 'auto', level: engine.quality.name, scale: 1, user: 1, fpsCap: 60, raised: 0, target: 1 / 58, ema: 1 / 60, cool: 4, top: ORDER.length - 1, get label() { return NAMES[this.level] || this.level; } };
  const size = () => { const dpr = Math.min(devicePixelRatio || 1, isTouch ? 1.75 : 2), W = Math.max(320, Math.round(innerWidth * dpr)), H = Math.max(240, Math.round(innerHeight * dpr)), cap = Math.min(1, Math.sqrt((QUALITY[q.level] ?? engine.quality).pixels / (W * H))); return [Math.round(W * cap), Math.round(H * cap)]; };
  q.resize = () => { const [W, H] = size(); engine.resize(W, H, Math.min(1, engine.quality.scale * q.scale * q.user)); };
  q.set = level => { if (q.level === level) return; q.level = level; engine.setLevel(level); q.resize(); };
  q.apply = s => { q.fpsCap = Number(s.fpsCap ?? 60); const user = s.renderScale / 100, mode = s.quality; if (user !== q.user || mode !== q.mode) { const back = mode === 'auto' && q.mode !== 'auto'; q.user = user; q.mode = mode; if (mode !== 'auto') { q.scale = 1; q.level = ''; q.set(mode); } else { if (back) { q.scale = 1; q.ema = 1 / (q.fpsCap || 60); q.cool = 4; q.set(ORDER[Math.min(q.top, ORDER.indexOf(guessLevel(engine.gl)))]); } q.resize(); } } };
  const floor = () => { const [W, H] = size(); const minPx = q.level === 'lite' ? 2.6e5 : 3.6e5; return Math.min(1, Math.sqrt(minPx / (W * H)) / (engine.quality.scale * q.user)); }; // dynamic floor prevents mush while saving budget phones
  // Slow control loop: first the resolution, then the level itself. Every change of level is judged by the frame rate it brings, because no timer sees the work of the browser and the driver.
  const fails = {}, move = (i, kind, cool) => { q.test = { kind, level: q.level, scale: q.scale, ema: q.ema, top: q.top }; q.scale = 1; q.up = 0; q.set(ORDER[i]); q.cool = cool; };
  const undo = (t, cool) => { q.scale = t.scale; q.set(t.level); q.resize(); q.cool = cool; };
  q.tick = (dt, busy = 0, calm = true) => { // calm: nobody drives, so a level that plants more undergrowth may be tried
    if (q.mode !== 'auto' || dt > 1.5 || document.hidden) return;
    const d = Math.min(dt, 0.05); q.ema += (d - q.ema) * (1 - Math.exp(-d * 1.6)); // one long hitch is no slow computer
    q.cool -= dt; q.raised -= dt; if (engine.planting) q.cool = Math.max(q.cool, 3); if (q.cool > 0) return;
    const i = ORDER.indexOf(q.level), timed = !!engine.timerExt, gpu = timed ? engine.gpuMs : 0, spare = gpu > 0 && gpu < 9 && busy < 14; // card and script both have time left
    if (q.test) {
      const t = q.test; q.test = null;
      if (t.kind === 'up') { if (q.ema > 1 / 52 && q.ema > t.ema * 1.15) { q.top = i - 1; return undo(t, 4); } }
      else if (q.ema > t.ema * 0.93) { q.top = t.top; q.cap = Math.max(q.ema, t.ema); t.scale = 1; return undo(t, 4); } // less picture gained nothing: the screen or the browser sets the pace
      else if (t.kind === 'trial') q.top = i;
    }
    if (q.ema < (q.cap || 0) * 0.8) q.cap = 0; // that limit is gone
    const capFps = q.fpsCap > 0 ? q.fpsCap : 60;
    const targetSlow = capFps <= 30 ? (i > 1 ? 1 / 25 : 1 / 22) : (i > 1 ? 1 / 46 : i ? 1 / 36 : 1 / 31);
    const slow = q.ema > targetSlow && q.ema > (q.cap || 0) * 1.1; // the lower the level, the more a sharp picture is worth against the last frames per second
    if (!slow) {
      const pace = Math.max(1 / Math.max(28, capFps - 3), (q.cap || 0) * 1.05), high = timed ? ORDER.length : 4; // allow auto up to Medium without timer ext (full Komorebi sunbeams + AO!)
      if (i < q.top && i + 1 < high && (calm || !QUALITY[ORDER[i + 1]].grove) && q.scale >= 1 && q.ema < pace && (timed ? spare : calm && busy < 10)) { if ((q.up = (q.up || 0) + dt) > (timed ? 12 : 20)) move(i + 1, 'up', 4); } // the card is bored
      else if (q.ema < pace && q.scale < 1 && (q.calm = (q.calm || 0) + dt) > (q.patience || 8)) { q.calm = 0; q.raised = 15; q.scale = Math.min(1, q.scale * 1.08); q.resize(); q.cool = 2; } // steady for a while: try a sharper picture
      return;
    }
    if (q.raised > 0) { q.patience = Math.min(240, (q.patience || 8) * 3); q.raised = 0; } // the sharper picture did not hold, so wait longer before the next try
    if (spare) { if (i > 0) move(i - 1, 'trial', 4); return; } // fewer pixels do not help here, fewer objects might
    if (q.ema > 1 / 24 && i > 0) { q.top = i - 1; move(i - 1, 'down', 3); q.test.top = i; return; } // sustained very slow frame rate: drop tier safely
    if (q.scale > Math.max(0.76, floor() + 0.01)) q.scale = Math.max(0.74, floor(), q.scale * 0.90);
    else if (q.scale > Math.max(0.64, floor()) + 0.01) q.scale = Math.max(0.62, floor(), q.scale * 0.92); // trim scale first so sunbeams/AO/shadows stay ON!
    else if (i > 0) { const top = q.top; if ((fails[q.level] = (fails[q.level] || 0) + 1) > 1) q.top = i - 1; move(i - 1, 'down', 3); q.test.top = top; return; }
    else return;
    q.resize(); q.cool = 2.5;
  };
  return q;
}
/** Quick guess from the renderer string; the control loop corrects it while driving. */
export function guessLevel(gl) {
  const e = gl.getExtension('WEBGL_debug_renderer_info'), n = e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : '';
  const uaMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  const mobile = /Mali|Adreno|PowerVR|Apple GPU/i.test(n) && uaMobile;
  if (/SwiftShader|llvmpipe|Basic Render/i.test(n)) return 'lite';
  if (mobile) return /Adreno \(TM\) (6[4-9]\d|7\d\d|8\d\d)|Apple GPU|Immortalis|Mali-G(7[6-9]|8|9)/i.test(n) ? 'mobile' : 'lite';
  if (uaMobile) return 'mobile';
  if (/RTX|RX (6[6-9]|[7-9])\d\d\d?|Arc|Apple M[2-9]|Apple M\d+ (Pro|Max|Ultra)/i.test(n)) return 'ultra';
  if (/Radeon.*(7[68]0M|8[0-9]0M)|GTX 1[0-9]|RX 5|Iris|Apple M1/i.test(n)) return 'medium';
  return /Intel|UHD|Vega/i.test(n) ? 'low' : 'medium';
}
