// Handcrafted 10-Stage Touge Campaign — real psychology loop:
// Short thrilling runs (45-95s), escalating weather mood (Dawn -> Sun -> Golden -> Mist -> Rain -> Midnight),
// 3-Star Mastery, unlock progression, Credit rewards, and Replayability across Time Attack & Drift Mastery!
export const STAGES = [
  { id: 1,  title: 'First Light',       route: 'waldrunde',   mode: 'time',  cond: 'sun',      stars: [68, 56, 48],       reward: 180, desc: 'Warm up through sunlit cedars and cross the finish arch.' },
  { id: 2,  title: 'Cedar Drift',       route: 'waldrunde',   mode: 'drift', cond: 'sun',      stars: [3500, 7500, 12500], reward: 220, desc: 'Chain smooth rear-wheel slides between mossy trunks.' },
  { id: 3,  title: 'Golden Hairpins',   route: 'schreinpfad', mode: 'time',  cond: 'golden',   stars: [82, 68, 58],       reward: 260, desc: 'Tight shrine switchbacks bathed in low golden sunbeams.' },
  { id: 4,  title: 'Torii Ascent',      route: 'schreinpfad', mode: 'drift', cond: 'golden',   stars: [4800, 9500, 16000], reward: 300, desc: 'Pitch sideways past crimson gates on the mountain climb.' },
  { id: 5,  title: 'Overcast Ridge',    route: 'bergkamm',    mode: 'time',  cond: 'overcast', stars: [76, 62, 52],       reward: 340, desc: 'Flat matte light exposes every crest and blind entry.' },
  { id: 6,  title: 'Morning Veil',      route: 'waldrunde',   mode: 'time',  cond: 'mist',     stars: [66, 54, 46],       reward: 380, desc: 'Low valley fog cuts sightlines — trust the chevron boards.' },
  { id: 7,  title: 'Rain on Timber',    route: 'schreinpfad', mode: 'drift', cond: 'rain',     stars: [5500, 11000, 18500], reward: 430, desc: 'Slick wet tarmac demands early brakes and throttle balance.' },
  { id: 8,  title: 'Midnight Lanterns', route: 'bergkamm',    mode: 'time',  cond: 'moon',     stars: [78, 64, 54],       reward: 480, desc: 'Headlights slice moonlit mist across the high ridge.' },
  { id: 9,  title: 'Night Touge King',  route: 'schreinpfad', mode: 'drift', cond: 'moon',     stars: [6800, 13500, 22000], reward: 550, desc: 'Master deep-angle midnight drifts for huge combos.' },
  { id: 10, title: 'Sakura Legend',     route: 'bergkamm',    mode: 'time',  cond: 'golden',   stars: [68, 55, 48],       reward: 800, desc: 'The ultimate golden-hour summit run. Earn 3 stars.' },
];

export function stageStars(stage, value) {
  if (value == null || !stage) return 0;
  const [b, s, g] = stage.stars;
  if (stage.mode === 'time') return value <= g ? 3 : value <= s ? 2 : value <= b ? 1 : 0;
  return value >= g ? 3 : value >= s ? 2 : value >= b ? 1 : 0;
}

export function stageTargetObj(stage) {
  const [bronze, silver, gold] = stage.stars;
  return { bronze, silver, gold };
}
