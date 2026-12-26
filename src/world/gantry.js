// Real Motorsport Start/Finish Gantry Arch + 5-LED Starting Lights + Checkered Asphalt Stripe
// + Authentic Japanese Reflective Corner Chevron Signboards (>>>) along sharp hairpins.
// ZERO cartoon neon lasers or floating coins — 100% grounded photoreal touge craftsmanship!
// Rendered on LAYER.TRANSPARENT using G.uSunDir / G.uSunCol / G.uFogCol (zero GL errors!).
import * as THREE from 'three';
import { G } from '../core/globals.js';
import { LAYER } from '../core/layers.js';

function makeCheckeredBannerTex() {
  const W = 512, H = 96;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  // Dark brushed slate frame
  ctx.fillStyle = '#121518'; ctx.fillRect(0, 0, W, H);
  // Crisp checkered side strips
  const sz = 16;
  for (let x = 0; x < 6; x++) for (let y = 0; y < 6; y++) {
    ctx.fillStyle = (x + y) % 2 === 0 ? '#f0eee8' : '#111316';
    ctx.fillRect(x * sz, y * sz, sz, sz);
    ctx.fillRect(W - 96 + x * sz, y * sz, sz, sz);
  }
  // Crimson motorsport accent bands
  ctx.fillStyle = '#d93824'; ctx.fillRect(96, 0, W - 192, 6); ctx.fillRect(96, H - 6, W - 192, 6);
  // Crisp white typography
  ctx.fillStyle = '#f5f4ee'; ctx.font = '700 34px system-ui, Roboto, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('FINISH  ·  0407', W / 2, H / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeAsphaltCheckerTex() {
  const W = 256, H = 64;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const sq = 16;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 16; x++) {
    ctx.fillStyle = (x + y) % 2 === 0 ? 'rgba(242,240,232,0.88)' : 'rgba(18,20,22,0.84)';
    ctx.fillRect(x * sq, y * sq, sq, sq);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeChevronBoardTex() {
  const S = 128;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#181a1c'; ctx.fillRect(0, 0, S, S);
  // Subtle weathered border
  ctx.strokeStyle = '#333638'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, S - 6, S - 6);
  // Bold Japanese reflective amber chevron (>>>)
  ctx.fillStyle = '#e8a21e';
  ctx.beginPath();
  ctx.moveTo(28, 16); ctx.lineTo(64, 16); ctx.lineTo(106, 64); ctx.lineTo(64, 112); ctx.lineTo(28, 112); ctx.lineTo(70, 64);
  ctx.closePath(); ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeLitShader({ map = null, color = '#22262a', emissive = 0.08, opacity = 1.0, fog = true, instanced = false }) {
  return new THREE.ShaderMaterial({
    transparent: opacity < 1.0,
    depthWrite: opacity >= 1.0,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: map },
      uHasMap: { value: map ? 1 : 0 },
      uColor: { value: new THREE.Color(color) },
      uEmissive: { value: emissive },
      uOpacity: { value: opacity },
      uSunDir: G.uSunDir,
      uSunCol: G.uSunCol,
      uFogCol: G.uFogCol,
      uFogDensity: G.uFogDensity,
      uCam: G.uCam,
      uFogOn: { value: fog ? 1 : 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vUv = uv;
        mat4 m = ${instanced ? 'modelMatrix * instanceMatrix' : 'modelMatrix'};
        vec4 wp = m * vec4(position, 1.0);
        vPosW = wp.xyz;
        vNormalW = normalize(mat3(m) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uHasMap, uEmissive, uOpacity, uFogOn;
      uniform vec3 uColor, uSunDir, uSunCol, uFogCol, uCam;
      uniform float uFogDensity;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 L = normalize(uSunDir);
        vec3 raw = uHasMap > 0.5 ? texture2D(uMap, vUv).rgb : uColor;
        vec3 albedo = uHasMap > 0.5 ? pow(raw, vec3(2.2)) : uColor;
        float ndl = max(abs(dot(N, L)), 0.0);
        vec3 hemi = mix(vec3(0.16, 0.15, 0.14), vec3(0.55, 0.56, 0.58), N.y * 0.5 + 0.5);
        vec3 col = albedo * (hemi + max(uSunCol, vec3(0.22)) * ndl * 0.85 + uEmissive);
        if (uFogOn > 0.5) {
          float d = length(uCam - vPosW);
          float fk = 1.0 - exp(-d * max(uFogDensity, 0.0012));
          col = mix(col, uFogCol, clamp(fk * 0.65, 0.0, 0.6));
        }
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
}

export function createGantry(engine, layout) {
  const group = new THREE.Group();
  group.name = 'motorsport_gantry';

  const bannerTex = makeCheckeredBannerTex();
  const stripeTex = makeAsphaltCheckerTex();
  const chevronTex = makeChevronBoardTex();

  const steelMat = makeLitShader({ color: '#0c0f12', emissive: 0.0 });
  const timberMat = makeLitShader({ color: '#2b180e', emissive: 0.0 });
  const bannerMat = makeLitShader({ map: bannerTex, emissive: 0.16 });
  const stripeMat = makeLitShader({ map: stripeTex, emissive: 0.0, opacity: 0.88 });
  stripeMat.polygonOffset = true;
  stripeMat.polygonOffsetFactor = -2;
  stripeMat.polygonOffsetUnits = -2;

  // Overhead Start/Finish Gantry Arch spanning 10.6m across the touge road (height tuned below low branches!)
  const arch = new THREE.Group();
  const span = 10.2, pillarH = 4.35;
  const pillarGeo = new THREE.BoxGeometry(0.32, pillarH, 0.32);
  const footGeo = new THREE.BoxGeometry(0.62, 0.35, 0.62);
  const pL = new THREE.Mesh(pillarGeo, steelMat); pL.position.set(-span / 2, pillarH / 2 - 0.15, 0);
  const pR = new THREE.Mesh(pillarGeo, steelMat); pR.position.set(span / 2, pillarH / 2 - 0.15, 0);
  const fL = new THREE.Mesh(footGeo, timberMat); fL.position.set(-span / 2, 0.05, 0);
  const fR = new THREE.Mesh(footGeo, timberMat); fR.position.set(span / 2, 0.05, 0);
  // Twin cross trusses + crisp Japanese timber cap beam
  const beamGeo = new THREE.BoxGeometry(span + 0.8, 0.28, 0.38);
  const bTop = new THREE.Mesh(beamGeo, steelMat); bTop.position.set(0, pillarH, 0);
  const bLow = new THREE.Mesh(beamGeo, timberMat); bLow.position.set(0, pillarH - 0.96, 0);
  const bannerMesh = new THREE.Mesh(new THREE.BoxGeometry(span - 0.8, 0.96, 0.22), bannerMat);
  bannerMesh.position.set(0, pillarH - 0.48, 0);

  // 5 Motorsport Starting LED Lights mounted cleanly under the gantry crossbeam
  const ledGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const leds = [];
  for (let i = 0; i < 5; i++) {
    const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#221010') });
    const lMesh = new THREE.Mesh(ledGeo, lm);
    lMesh.position.set((i - 2) * 0.72, pillarH - 1.18, -0.14);
    arch.add(lMesh);
    leds.push(lm);
  }

  // Painted Checkered Start/Finish Line flush across road asphalt
  const stripeMesh = new THREE.Mesh(new THREE.PlaneGeometry(span - 1.2, 1.55), stripeMat);
  stripeMesh.rotation.x = -Math.PI / 2;
  stripeMesh.position.set(0, 0.06, 0);

  arch.add(pL, pR, fL, fR, bTop, bLow, bannerMesh, stripeMesh);
  arch.visible = false;
  group.add(arch);

  // Trackside Japanese Reflective Chevron Signboards (>>>) along outer bends of sharp hairpins!
  const chevMats = makeLitShader({ map: chevronTex, emissive: 0.30, instanced: true });
  const poleMat = makeLitShader({ color: '#383d42', emissive: 0.05, instanced: true });
  const boardGeo = new THREE.BoxGeometry(0.72, 0.62, 0.05);
  const poleGeo = new THREE.CylinderGeometry(0.032, 0.038, 1.45, 6);
  const MAX_SIGNS = 160;
  const boards = new THREE.InstancedMesh(boardGeo, chevMats, MAX_SIGNS);
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, MAX_SIGNS);
  boards.frustumCulled = poles.frustumCulled = false;
  boards.count = poles.count = 0;
  group.add(boards, poles);

  // Place ALL children strictly on LAYER.TRANSPARENT (never RGBA32UI G-buffer!)
  engine.addTransparent(group);

  const dummy = new THREE.Object3D();

  function buildChevrons(route) {
    if (!route?.line?.x?.length) { boards.count = poles.count = 0; return; }
    const L = route.line, n = L.x.length;
    let count = 0;
    let lastDist = -999;
    const stepM = L.step || 1.5;
    for (let i = 0; i < n && count < MAX_SIGNS; i++) {
      const k = L.curvature ? L.curvature[i] : 0;
      const a = Math.abs(k);
      if (a < 0.022) continue;
      const sNow = i * stepM;
      if (sNow - lastDist < 11) continue;
      lastDist = sNow;
      // Place on the OUTSIDE of the corner (k > 0 = turning left -> outside is RIGHT)
      const side = k > 0 ? -1 : 1;
      const halfW = (L.width ? L.width[i] : 6) * 0.5;
      const ox = L.tz[i] * (halfW + 1.05) * side;
      const oz = -L.tx[i] * (halfW + 1.05) * side;
      const px = L.x[i] + ox, pz = L.z[i] + oz;
      const py = layout.heightAt(px, pz);
      const heading = Math.atan2(L.tx[i], L.tz[i]);

      // Pole
      dummy.position.set(px, py + 0.65, pz);
      dummy.rotation.set(0, heading, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      poles.setMatrixAt(count, dummy.matrix);

      // Chevron arrow faces approaching driver & points into the turn!
      dummy.position.set(px, py + 1.38, pz);
      const flipZ = k > 0 ? Math.PI : 0; // chevron points LEFT when curve turns left
      dummy.rotation.set(0, heading + Math.PI, flipZ);
      dummy.updateMatrix();
      boards.setMatrixAt(count, dummy.matrix);
      count++;
    }
    boards.count = poles.count = count;
    boards.instanceMatrix.needsUpdate = true;
    poles.instanceMatrix.needsUpdate = true;
  }

  return {
    show(route) {
      if (!route?.checkpoints?.[0]) { this.hide(); return; }
      const c0 = route.checkpoints[0];
      const y = layout.heightAt(c0.x, c0.z);
      arch.position.set(c0.x, y, c0.z);
      arch.rotation.set(0, c0.heading, 0);
      arch.visible = true;
      buildChevrons(route);
      this.setCountdown(null);
    },
    hide() {
      arch.visible = false;
      boards.count = poles.count = 0;
    },
    /** sec: 3, 2, 1 (red LEDs light up left->right), 0 (ALL bright emerald GO!), null (dim idle) */
    setCountdown(sec) {
      for (let i = 0; i < 5; i++) {
        if (sec === null) leds[i].color.set('#281010');
        else if (sec === 0) leds[i].color.set('#1ef288');
        else {
          const lit = sec <= 1 ? 5 : sec <= 2 ? 3 : 2;
          leds[i].color.set(i < lit ? '#ff2a1c' : '#2a0e0c');
        }
      }
    },
    dispose() {
      bannerTex.dispose(); stripeTex.dispose(); chevronTex.dispose();
      engine.scene.remove(group);
    },
  };
}
