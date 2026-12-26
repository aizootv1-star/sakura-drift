// Player progression: coins, XP/rank, daily missions, streak and car/paint unlocks.
// Stored safely under the sakuradrift: localStorage prefix via store.js.
import { store } from './store.js';

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const yesterdayKey = () => {
  const d = new Date(Date.now() - 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const MISSION_POOL = [
  { id: 'drift_pts', label: 'Score {t} drift pts', metric: 'driftPts', targets: [1200, 2500, 4000], reward: 220 },
  { id: 'boost_sec', label: 'Boost for {t} s', metric: 'boostSec', targets: [6, 12, 20], reward: 180 },
  { id: 'finish_run', label: 'Finish {t} route run', metric: 'runs', targets: [1, 2, 3], reward: 250 },
  { id: 'top_speed', label: 'Hit {t} km/h', metric: 'topKmh', targets: [170, 210, 240], reward: 200 },
];

const DEFAULT_SAVE = () => ({
  coins: 250,
  xp: 0,
  streak: 1,
  lastDay: todayKey(),
  daily: null,
  unlockedCars: ['kaze'],
  activeCar: 'kaze',
  unlockedPaints: ['indigo', 'tusche', 'torii', 'sakura', 'emerald', 'schnee'],
  stageStars: {},
  unlockedStage: 1,
  plate: '0407',
});

export function xpForLevel(level) {
  return Math.round(250 * Math.pow(level, 1.35));
}

export function levelFromXp(xp) {
  let lvl = 1, left = Math.max(0, Math.floor(xp));
  while (lvl < 50 && left >= xpForLevel(lvl)) { left -= xpForLevel(lvl); lvl++; }
  return { level: lvl, into: left, need: xpForLevel(lvl), pct: Math.min(1, left / xpForLevel(lvl)) };
}

function makeDaily(day) {
  const seed = day.split('-').reduce((a, b) => a * 31 + Number(b), 7);
  const pick = (i) => {
    const m = MISSION_POOL[(seed + i) % MISSION_POOL.length];
    const target = m.targets[(seed + i * 2) % m.targets.length];
    return { id: m.id, metric: m.metric, label: m.label.replace('{t}', target), target, value: 0, reward: m.reward, done: false };
  };
  return { day, items: [pick(0), pick(1), pick(2)] };
}

export function createProgression() {
  const raw = store.get('progress') || {};
  const data = { ...DEFAULT_SAVE(), ...raw };
  const today = todayKey();
  if (data.lastDay !== today) {
    data.streak = data.lastDay === yesterdayKey() ? Math.min(30, (data.streak || 1) + 1) : 1;
    data.lastDay = today;
    data.coins += Math.min(150, 40 + data.streak * 15); // daily return bonus
  }
  if (!data.daily || data.daily.day !== today) data.daily = makeDaily(today);
  if (!Array.isArray(data.unlockedCars) || !data.unlockedCars.length) data.unlockedCars = ['kaze'];
  if (!Array.isArray(data.unlockedPaints) || !data.unlockedPaints.length) data.unlockedPaints = DEFAULT_SAVE().unlockedPaints;
  const save = () => store.set('progress', data);
  save();

  let runCoins = 0, runXp = 0;

  return {
    data,
    get coins() { return Math.round(data.coins); },
    get rank() { return levelFromXp(data.xp); },
    get streak() { return data.streak; },
    get activeCar() { return data.activeCar || 'kaze'; },
    get plate() { return data.plate || '0407'; },
    get unlockedStage() { return Math.max(1, Math.min(10, data.unlockedStage || 1)); },
    starsFor(stageId) { return data.stageStars?.[stageId] || 0; },
    totalStars() { return Object.values(data.stageStars || {}).reduce((a, b) => a + b, 0); },
    completeStage(stageId, stars) {
      data.stageStars ||= {};
      const prev = data.stageStars[stageId] || 0;
      if (stars > prev) data.stageStars[stageId] = stars;
      if (stars >= 1 && stageId >= (data.unlockedStage || 1)) data.unlockedStage = Math.min(10, stageId + 1);
      save();
      return { improved: stars > prev, bestStars: data.stageStars[stageId], unlockedStage: data.unlockedStage };
    },
    missions: () => data.daily.items,
    resetRun() { runCoins = 0; runXp = 0; },
    runSummary() { return { coins: Math.round(runCoins), xp: Math.round(runXp), totalCoins: Math.round(data.coins), rank: levelFromXp(data.xp) }; },
    award(coins, xp = 0) {
      const c = Math.max(0, Math.round(coins)), x = Math.max(0, Math.round(xp));
      const before = levelFromXp(data.xp).level;
      data.coins += c; data.xp += x; runCoins += c; runXp += x; save();
      return { leveledUp: levelFromXp(data.xp).level > before, level: levelFromXp(data.xp).level };
    },
    track(metric, amount, isMax = false) {
      const completed = [];
      for (const m of data.daily.items) {
        if (m.done || m.metric !== metric) continue;
        m.value = isMax ? Math.max(m.value, amount) : m.value + amount;
        if (m.value >= m.target) {
          m.value = m.target; m.done = true;
          data.coins += m.reward; data.xp += Math.round(m.reward * 0.8); runCoins += m.reward; runXp += Math.round(m.reward * 0.8);
          completed.push(m);
        }
      }
      if (completed.length) save();
      return completed;
    },
    hasCar(id) { return data.unlockedCars.includes(id); },
    unlockCar(id, cost) {
      if (data.unlockedCars.includes(id)) return true;
      if (data.coins < cost) return false;
      data.coins -= cost; data.unlockedCars.push(id); data.activeCar = id; save();
      return true;
    },
    selectCar(id) {
      if (!data.unlockedCars.includes(id)) return false;
      data.activeCar = id; save(); return true;
    },
    hasPaint(id) { return data.unlockedPaints.includes(id); },
    unlockPaint(id, cost) {
      if (data.unlockedPaints.includes(id)) return true;
      if (data.coins < cost) return false;
      data.coins -= cost; data.unlockedPaints.push(id); save();
      return true;
    },
    setPlate(str) {
      const clean = String(str || '0407').toUpperCase().replace(/[^0-9A-Z\-]/g, '').slice(0, 6) || '0407';
      data.plate = clean; save(); return clean;
    },
  };
}
