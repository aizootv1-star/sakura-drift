// Drift scoring: angle times speed, chained while the car keeps sliding or starts again within the hold time.
// Returns callout milestones so the game can reward players with coins, boost refills, chimes and haptics.
export function createDrift() {
  const HOLD = 3.2, s = { score: 0, chain: 0, multiplier: 1, hold: 0, angle: 0, best: 0, longest: 0, maxAngle: 0, active: false, lastBank: 0, callout: '' };
  let len = 0, grace = 0, topTier = 0;
  return {
    state: s,
    reset() { Object.assign(s, { score: 0, chain: 0, multiplier: 1, hold: 0, angle: 0, best: 0, longest: 0, maxAngle: 0, active: false, lastBank: 0, callout: '' }); len = 0; grace = 0; topTier = 0; },
    update(dt, st) {
      const v = Math.abs(st.speed), a = Math.abs(st.driftAngle || 0) * 57.2958; s.angle = a;
      const sliding = v > 7.5 && a > 10 && a < 105 && !st.airborne;
      if (sliding) { grace = 0.28; s.active = true; } else { grace -= dt; if (grace <= 0) s.active = false; }
      if (s.active) {
        const gain = dt * v * (0.65 + Math.min(a, 65) / 16) * 3.4;
        s.chain += gain; len += v * dt;
        s.multiplier = Math.min(10, +(1 + Math.floor(len / 42) * 0.5).toFixed(1));
        s.hold = 1; s.longest = Math.max(s.longest, len); s.maxAngle = Math.max(s.maxAngle, a);
        const tier = s.multiplier >= 6 ? 4 : s.multiplier >= 4 ? 3 : s.multiplier >= 2.5 ? 2 : s.multiplier >= 1.5 ? 1 : 0;
        if (tier > topTier) { topTier = tier; s.callout = ['', 'CLEAN DRIFT', 'STYLE SLIDE', 'DRIFT KING', 'SAKURA LEGEND'][tier]; return 'tier'; }
      } else if (s.chain > 0) {
        s.hold -= dt / HOLD;
        if (s.hold <= 0) { const p = this.bank(); return p >= 250 ? 'bank' : null; }
      }
      if (st.impact > 3.8 && st.impactKind === 'solid' && s.chain > 0) { s.chain = 0; len = 0; s.multiplier = 1; s.hold = 0; topTier = 0; s.callout = ''; return 'lost'; }
      return null;
    },
    bank() { const p = Math.round(s.chain * s.multiplier); s.score += p; s.lastBank = p; s.best = Math.max(s.best, p); s.chain = 0; s.multiplier = 1; s.hold = 0; s.callout = ''; len = 0; topTier = 0; return p; },
  };
}
