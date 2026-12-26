// Everything the player can choose. The game imports these lists too, so ids and colours have one home.
// Colours are sRGB hex. `flake` is the tint of the metallic flakes, `metal` how strong they show (0..1).

export const PAINTS = [
  { id: 'sakura', name: 'Sakura Pearl', text: 'Metallic rose-quartz pearl with warm blossom flake', srgb: '#be5678', flake: '#ffdbe8', metal: 0.72, cost: 0 },
  { id: 'indigo', name: 'Indigo Blue', text: 'Deep dyed midnight blue', srgb: '#1b2d4c', flake: '#5f82b8', metal: 0.5, cost: 0 },
  { id: 'torii', name: 'Torii Red', text: 'The red of the forest shrine gates', srgb: '#c8341c', flake: '#ff9660', metal: 0.25, cost: 0 },
  { id: 'emerald', name: 'Jade Green', text: 'Vibrant mountain jade after rain', srgb: '#166a54', flake: '#66f0c0', metal: 0.5, cost: 0 },
  { id: 'tusche', name: 'Ink Black', text: 'Almost black, a cool grey in the light', srgb: '#101315', flake: '#4b5156', metal: 0.6, cost: 0 },
  { id: 'schnee', name: 'Snow White', text: 'Clear pearl white', srgb: '#dcdcd6', flake: '#ffffff', metal: 0.15, cost: 0 },
  { id: 'ginkgo', name: 'Ginkgo Gold', text: 'Bright autumn leaves in sunlight', srgb: '#d8a22a', flake: '#ffe280', metal: 0.4, cost: 220 },
  { id: 'nebel', name: 'Mist Silver', text: 'Cool liquid silver', srgb: '#8d9595', flake: '#e4ecec', metal: 0.85, cost: 300 },
  { id: 'kastanie', name: 'Autumn Copper', text: 'Warm chestnut copper', srgb: '#6e311d', flake: '#d48a58', metal: 0.55, cost: 350 },
  { id: 'kiefer', name: 'Forest Pine', text: 'Deep moss green', srgb: '#1d3a2c', flake: '#6d9a72', metal: 0.5, cost: 250 },
];

export const RIMS = [
  { id: 'bronze', name: 'Bronze', srgb: '#7d5a35' },
  { id: 'gold', name: 'Matte Gold', srgb: '#b59448' },
  { id: 'silber', name: 'Silver', srgb: '#b4b9bb' },
  { id: 'graphit', name: 'Graphite', srgb: '#75797c' },
  { id: 'schwarz', name: 'Black', srgb: '#111314' },
];

export const CARS = [
  { id: 'kaze', name: 'Kaze V12', kind: 'Speedster · Plate 0407', cost: 0, specs: [['Power', '740 hp'], ['Torque', '672 Nm'], ['Weight', '1,460 kg']] },
  { id: 'kuro', name: 'Kuro GT', kind: 'Twin-Tip Speedster · Red Trim', cost: 900, specs: [['Power', '790 hp'], ['Torque', '710 Nm'], ['Weight', '1,410 kg']] },
];

export const CONDITIONS = [
  { id: 'sun', name: 'Sunlit Forest', text: 'Sunlight falling through the blossoms', clock: '15:20' },
  { id: 'golden', name: 'Golden Hour', text: 'Low sun, long beams between the trunks', clock: '18:05' },
  { id: 'overcast', name: 'Overcast', text: 'Soft light, dry ground', clock: '16:40' },
  { id: 'mist', name: 'Morning Mist', text: 'Short sight, damp ground', clock: '06:20' },
  { id: 'rain', name: 'Rain', text: 'Wet ground, slick slides, brake early', clock: '14:15' },
  { id: 'moon', name: 'Moonlit Night', text: 'Headlights, lanterns and the moon', clock: '23:30' },
];

export const MODES = {
  free: { name: 'Free Drive', text: 'Explore every lane, collect coins and lanterns' },
  time: { name: 'Time Trial', text: 'Beat the clock and your own ghost' },
  drift: { name: 'Drift Arena', text: 'Chain big drifts, fire boost, hit 10× combos' },
};

/** Starter car card in the garage. */
export const MODEL = { name: 'Kaze V12', specs: [['Power', '740 hp'], ['Torque', '672 Nm'], ['Weight', '1,460 kg']] };

export const MEDALS = { platinum: 'Platinum', gold: 'Gold', silver: 'Silver', bronze: 'Bronze' };

/** Defaults for the settings object. Pure Manual Drive, 60 FPS thermal cap, zero AI overlays by default! */
export const SETTINGS = {
  version: 8, quality: 'mobile', renderScale: 100, motionBlur: 0, fpsCap: 60, showFps: false,
  cameraDistance: 'mid', cameraShake: 28,
  volumeEngine: 85, volumeForest: 70, volumeMusic: 35,
  steerHelp: 'light', driveMode: 'manual', steerLayout: 'buttons', autoLane: false, guideLine: false, rivalGhost: false, haptics: true, gears: 'auto', units: 'kmh', language: 'en',
};

export const QUALITY = [
  ['auto', 'Auto'],
  ['lite', '1080p Cool'],
  ['mobile', '1080p'],
  ['low', 'Low'],
  ['medium', 'Medium'],
  ['high', 'High'],
  ['ultra', 'Ultra'],
  ['max', 'Max'],
];

export const TIPS = [
  'Pure manual throttle and braking keep rear traction planted through tight hairpins.',
  'Read the trackside amber chevron boards — slow down early before sharp bends.',
  'Cross the checkered Start/Finish arch to lock your stage time and earn up to 3 stars.',
  'Tap LANE anytime if you slide off into the trees for an instant track recovery.',
  'Hold Nitro on the straightaways to chase 3-star target times.',
  'Twelve stone lanterns hide across the mountain roads in Free Drive.',
  { keys: true, text: 'Hold Shift or B for Nitro. Press R to reset to the lane.' },
];

export const PHOTO = { fov: 45, focus: 5, aperture: 2.8, exposure: 0, tilt: 0 };
