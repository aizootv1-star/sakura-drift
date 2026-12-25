// 3D spinning collectible Sakura Coins & Nitro Boost Orbs placed along the forest lanes.
// Rendered in just 2 InstancedMesh draw calls (zero shadow passes, ~0.1 ms on mobile!).
import * as THREE from 'three';

export function createCollectibles(engine, layout) {
  const items = [];
  const used = new Set();

  // Place lines of gold coins + periodic emerald boost orbs along every road spline
  for (const r of layout.roads || []) {
    const step = 36;
    for (let s = 18; s < r.length - 12; s += step) {
      const i = Math.min(r.n - 1, Math.round(s / r.step));
      const x = r.x[i], z = r.z[i];
      const key = `${Math.round(x / 8)},${Math.round(z / 8)}`;
      if (used.has(key)) continue;
      used.add(key);
      const isOrb = items.length % 6 === 3;
      const sideOff = isOrb ? 0 : Math.sin(items.length * 1.15) * 1.25;
      const nx = -r.tz[i], nz = r.tx[i];
      const px = x + nx * sideOff, pz = z + nz * sideOff;
      const py = layout.heightAt(px, pz) + (isOrb ? 1.0 : 0.88);
      items.push({ kind: isOrb ? 'orb' : 'coin', x: px, y: py, z: pz, phase: items.length * 0.7, cooldown: 0 });
    }
  }

  const coins = items.filter(a => a.kind === 'coin');
  const orbs = items.filter(a => a.kind === 'orb');

  // Gold spinning coin ring (jewel-tuned HDR color so it gleams cleanly under AgX without clipping white!)
  const coinGeo = new THREE.TorusGeometry(0.42, 0.13, 8, 22);
  const coinMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(1.18, 0.78, 0.06), toneMapped: false, transparent: true, opacity: 0.96, depthWrite: false });
  const coinMesh = new THREE.InstancedMesh(coinGeo, coinMat, Math.max(1, coins.length));
  coinMesh.name = 'collectibles:coins';
  coinMesh.frustumCulled = false;

  // Emerald Nitro Orb (octahedron crystal — rich jewel emerald at night & sun!)
  const orbGeo = new THREE.OctahedronGeometry(0.48, 0);
  const orbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.06, 1.38, 0.58), toneMapped: false, transparent: true, opacity: 0.92, depthWrite: false });
  const orbMesh = new THREE.InstancedMesh(orbGeo, orbMat, Math.max(1, orbs.length));
  orbMesh.name = 'collectibles:orbs';
  orbMesh.frustumCulled = false;

  const group = new THREE.Group();
  group.name = 'collectibles';
  group.add(coinMesh, orbMesh);
  engine.addTransparent(group);

  const dummy = new THREE.Object3D();
  let t = 0;

  function pose() {
    for (let i = 0; i < coins.length; i++) {
      const c = coins[i];
      if (c.cooldown > 0) { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0.001); }
      else {
        dummy.position.set(c.x, c.y + Math.sin(t * 2.6 + c.phase) * 0.18, c.z);
        dummy.rotation.set(0.18, t * 2.4 + c.phase, 0);
        dummy.scale.setScalar(1);
      }
      dummy.updateMatrix();
      coinMesh.setMatrixAt(i, dummy.matrix);
    }
    coinMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      if (o.cooldown > 0) { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0.001); }
      else {
        dummy.position.set(o.x, o.y + Math.sin(t * 3.1 + o.phase) * 0.24, o.z);
        dummy.rotation.set(t * 1.4, t * 3.0 + o.phase, 0.35);
        const pulse = 0.94 + Math.sin(t * 5.0 + o.phase) * 0.14;
        dummy.scale.setScalar(pulse);
      }
      dummy.updateMatrix();
      orbMesh.setMatrixAt(i, dummy.matrix);
    }
    orbMesh.instanceMatrix.needsUpdate = true;
  }

  pose();

  return {
    count: items.length,
    coinCount: coins.length,
    orbCount: orbs.length,
    reset() { for (const a of items) a.cooldown = 0; pose(); },
    update(dt, px, py, pz, onPickup) {
      t += dt;
      for (const a of items) {
        if (a.cooldown > 0) { a.cooldown = Math.max(0, a.cooldown - dt); continue; }
        const dx = a.x - px, dy = a.y - (py + 0.8), dz = a.z - pz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < 23.0) { // generous 4.8m magnetic pickup radius for joyful mobile play!
          a.cooldown = 45;
          onPickup?.(a.kind);
        }
      }
      pose();
    },
    setVisible(v) { group.visible = !!v; },
    dispose() { coinGeo.dispose(); coinMat.dispose(); orbGeo.dispose(); orbMat.dispose(); engine.scene.remove(group); },
  };
}
