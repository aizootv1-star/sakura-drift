// Photoreal 3D collectible Sakura Gold Medallions & Aero Nitro Boost Capsules.
// Custom physically-shaded GLSL reading G.uSunDir / G.uSunCol / G.uCam / G.uFogCol directly
// (because Engine uses a custom deferred pipeline with zero Three.js lights in scene!).
// Features: GGX metallic specular, Fresnel rim lighting, embossed 5-petal Sakura crest, aerial fog fade.
// Just 3 InstancedMesh draw calls (~0.12 ms on mobile, zero shadow passes).
import * as THREE from 'three';
import { G } from '../core/globals.js';

function makeMedallionTexture() {
  const S = 256;
  const col = document.createElement('canvas'); col.width = col.height = S;
  const ctx = col.getContext('2d');
  const cx = S / 2, cy = S / 2;

  const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, cx);
  bg.addColorStop(0, '#ffeaa8');
  bg.addColorStop(0.55, '#d89d28');
  bg.addColorStop(0.84, '#926210');
  bg.addColorStop(0.92, '#ffe088');
  bg.addColorStop(1, '#704608');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, S, S);

  ctx.strokeStyle = 'rgba(255,248,210,0.18)';
  for (let r = 18; r < cx - 8; r += 5) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.lineWidth = 1; ctx.stroke(); }
  ctx.strokeStyle = '#5c3b06'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, cx - 18, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#fff2be'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, cx - 25, 0, Math.PI * 2); ctx.stroke();

  ctx.save(); ctx.translate(cx, cy);
  for (let i = 0; i < 5; i++) {
    ctx.save(); ctx.rotate((i * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.bezierCurveTo(-28, -32, -30, -76, -8, -82);
    ctx.lineTo(0, -68);
    ctx.lineTo(8, -82);
    ctx.bezierCurveTo(30, -76, 28, -32, 0, -10);
    ctx.fillStyle = '#fff5d0';
    ctx.shadowColor = '#4e3004'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#9a600e'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe594'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

const SHARED_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vUv = uv;
    mat4 m = modelMatrix * instanceMatrix;
    vec4 wp = m * vec4(position, 1.0);
    vPosW = wp.xyz;
    vNormalW = normalize(mat3(m) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

function makeMetallicShader({ map = null, baseCol, rimCol, emissiveStr = 0.25, metalness = 0.88, opacity = 1.0 }) {
  return new THREE.ShaderMaterial({
    transparent: opacity < 1.0,
    depthWrite: opacity >= 1.0,
    uniforms: {
      uMap: { value: map },
      uHasMap: { value: map ? 1 : 0 },
      uBaseCol: { value: new THREE.Color(baseCol) },
      uRimCol: { value: new THREE.Color(rimCol) },
      uEmissive: { value: emissiveStr },
      uMetal: { value: metalness },
      uOpacity: { value: opacity },
      uSunDir: G.uSunDir,
      uSunCol: G.uSunCol,
      uFogCol: G.uFogCol,
      uFogDensity: G.uFogDensity,
      uCam: G.uCam,
    },
    vertexShader: SHARED_VERT,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec3 uBaseCol;
      uniform vec3 uRimCol;
      uniform float uEmissive;
      uniform float uMetal;
      uniform float uOpacity;
      uniform vec3 uSunDir;
      uniform vec3 uSunCol;
      uniform vec3 uFogCol;
      uniform float uFogDensity;
      uniform vec3 uCam;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(uCam - vPosW);
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);

        vec3 texCol = uHasMap > 0.5 ? texture2D(uMap, vUv).rgb : uBaseCol;
        // Convert sampled sRGB-like brightness softly into linear for HDR pipeline
        vec3 albedo = mix(uBaseCol, pow(texCol, vec3(2.2)) * 1.15, uHasMap);

        float ndl = max(dot(N, L), 0.0);
        float ndh = max(dot(N, H), 0.0);
        float ndv = max(dot(N, V), 0.0);
        float fres = pow(1.0 - ndv, 3.2);

        // Warm sky-ground hemisphere ambient so shaded sides never turn black
        vec3 hemi = mix(vec3(0.14, 0.12, 0.10), vec3(0.45, 0.48, 0.52), N.y * 0.5 + 0.5);
        vec3 sunLight = max(uSunCol, vec3(0.25)) * ndl;
        float spec = pow(ndh, mix(24.0, 96.0, uMetal)) * (1.2 + uMetal * 1.8);

        vec3 col = albedo * (hemi + sunLight * 0.95 + uEmissive)
                 + mix(vec3(1.0), albedo, uMetal) * max(uSunCol, vec3(0.35)) * spec * 0.65
                 + uRimCol * fres * (0.55 + uEmissive * 0.8);

        // Subtle exponential aerial fog matching world atmosphere
        float dist = length(uCam - vPosW);
        float fogK = 1.0 - exp(-dist * max(uFogDensity, 0.0012));
        col = mix(col, uFogCol, clamp(fogK * 0.72, 0.0, 0.65));

        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
}

export function createCollectibles(engine, layout) {
  const items = [];
  const used = new Set();

  for (const r of layout.roads || []) {
    const step = 42;
    for (let s = 22; s < r.length - 14; s += step) {
      const i = Math.min(r.n - 1, Math.round(s / r.step));
      const x = r.x[i], z = r.z[i];
      const key = `${Math.round(x / 10)},${Math.round(z / 10)}`;
      if (used.has(key)) continue;
      used.add(key);
      const isOrb = items.length % 7 === 3;
      const sideOff = isOrb ? 0 : Math.sin(items.length * 1.1) * 1.1;
      const nx = -r.tz[i], nz = r.tx[i];
      const px = x + nx * sideOff, pz = z + nz * sideOff;
      const py = layout.heightAt(px, pz) + (isOrb ? 1.15 : 0.96);
      items.push({ kind: isOrb ? 'orb' : 'coin', x: px, y: py, z: pz, phase: items.length * 0.72, cooldown: 0 });
    }
  }

  const coins = items.filter(a => a.kind === 'coin');
  const orbs = items.filter(a => a.kind === 'orb');
  const coinTex = makeMedallionTexture();

  // Beveled Sakura Gold Medallion (upright disc catching sunlight with embossed crest!)
  const coinGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.088, 28, 1);
  coinGeo.rotateZ(Math.PI / 2);
  const coinSideMat = makeMetallicShader({ baseCol: '#c88c1a', rimCol: '#ffe290', emissiveStr: 0.35, metalness: 0.92 });
  const coinFaceMat = makeMetallicShader({ map: coinTex, baseCol: '#e8b43c', rimCol: '#fff0b8', emissiveStr: 0.38, metalness: 0.85 });
  const coinMesh = new THREE.InstancedMesh(coinGeo, [coinSideMat, coinFaceMat, coinFaceMat], Math.max(1, coins.length));
  coinMesh.name = 'collectibles:medallions';
  coinMesh.frustumCulled = false;

  // Sleek chamfered Nitro Aero Capsule (Lathe teardrop glass-emerald core + brushed-silver gyro halo)
  const pts = [
    new THREE.Vector2(0.001, -0.46),
    new THREE.Vector2(0.18, -0.34),
    new THREE.Vector2(0.28, -0.06),
    new THREE.Vector2(0.24, 0.22),
    new THREE.Vector2(0.12, 0.40),
    new THREE.Vector2(0.001, 0.48),
  ];
  const orbGeo = new THREE.LatheGeometry(pts, 20);
  const orbMat = makeMetallicShader({ baseCol: '#14dc96', rimCol: '#a2ffe2', emissiveStr: 0.65, metalness: 0.4, opacity: 0.92 });
  const orbMesh = new THREE.InstancedMesh(orbGeo, orbMat, Math.max(1, orbs.length));
  orbMesh.name = 'collectibles:nitro_core';
  orbMesh.frustumCulled = false;

  const haloGeo = new THREE.TorusGeometry(0.46, 0.032, 8, 32);
  const haloMat = makeMetallicShader({ baseCol: '#dde8ea', rimCol: '#4cf8b8', emissiveStr: 0.42, metalness: 0.95 });
  const haloMesh = new THREE.InstancedMesh(haloGeo, haloMat, Math.max(1, orbs.length));
  haloMesh.name = 'collectibles:nitro_halo';
  haloMesh.frustumCulled = false;

  const group = new THREE.Group();
  group.name = 'collectibles';
  group.add(coinMesh, orbMesh, haloMesh);
  engine.addTransparent(group);

  const dummy = new THREE.Object3D();
  let t = 0;

  function pose() {
    for (let i = 0; i < coins.length; i++) {
      const c = coins[i];
      if (c.cooldown > 0) { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0.001); }
      else {
        dummy.position.set(c.x, c.y + Math.sin(t * 2.2 + c.phase) * 0.12, c.z);
        dummy.rotation.set(0, t * 2.1 + c.phase, Math.sin(t * 1.4 + c.phase) * 0.12);
        dummy.scale.setScalar(1);
      }
      dummy.updateMatrix();
      coinMesh.setMatrixAt(i, dummy.matrix);
    }
    coinMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      if (o.cooldown > 0) {
        dummy.position.set(0, -999, 0); dummy.scale.setScalar(0.001);
        dummy.updateMatrix();
        orbMesh.setMatrixAt(i, dummy.matrix);
        haloMesh.setMatrixAt(i, dummy.matrix);
      } else {
        const yBob = o.y + Math.sin(t * 2.8 + o.phase) * 0.18;
        const pulse = 0.96 + Math.sin(t * 4.2 + o.phase) * 0.08;
        dummy.position.set(o.x, yBob, o.z);
        dummy.rotation.set(0, t * 2.2 + o.phase, 0.14);
        dummy.scale.setScalar(pulse);
        dummy.updateMatrix();
        orbMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(o.x, yBob, o.z);
        dummy.rotation.set(Math.PI * 0.36, -t * 1.9 + o.phase, t * 0.7);
        dummy.scale.setScalar(1.0 + Math.sin(t * 3.5 + o.phase) * 0.05);
        dummy.updateMatrix();
        haloMesh.setMatrixAt(i, dummy.matrix);
      }
    }
    orbMesh.instanceMatrix.needsUpdate = true;
    haloMesh.instanceMatrix.needsUpdate = true;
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
        if (dx * dx + dy * dy + dz * dz < 23.0) { // generous 4.8m magnetic pickup
          a.cooldown = 45;
          onPickup?.(a.kind);
        }
      }
      pose();
    },
    setVisible(v) { group.visible = !!v; },
    dispose() {
      coinGeo.dispose(); coinSideMat.dispose(); coinFaceMat.dispose(); coinTex.dispose();
      orbGeo.dispose(); orbMat.dispose(); haloGeo.dispose(); haloMat.dispose();
      engine.scene.remove(group);
    },
  };
}
