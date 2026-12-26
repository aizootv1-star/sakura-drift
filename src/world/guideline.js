// 3D Diegetic Racing Guide Ribbon & Turn Warning Predictor.
// Draws a crisp, animated chevron strip flush (+0.11m) over the active route spline,
// color-coded by upcoming corner curvature: emerald (straight), gold (bend), crimson (sharp hairpin!).
// Rendered in 1 transparent ShaderMaterial draw call (zero shadow passes, ~0.08 ms on mobile).
import * as THREE from 'three';
import { LAYER } from '../core/layers.js';

const RIBBON_HALF_W = 0.72;
const STRIDE = 1; // build from route.line samples directly

export function createGuideLine(engine, layout) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.54 },
      uCarPos: { value: new THREE.Vector3() },
    },
    vertexShader: /* glsl */ `
      attribute float aDist;
      attribute vec3 aColor;
      varying vec2 vUv;
      varying float vDist;
      varying vec3 vColor;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vDist = aDist;
        vColor = aColor;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uCarPos;
      varying vec2 vUv;
      varying float vDist;
      varying vec3 vColor;
      varying vec3 vWorld;
      void main() {
        // Soft radial fade near car (6m) and far ahead (95m) so the ribbon never clutters the view
        float dCar = length(vWorld.xz - uCarPos.xz);
        float visFade = smoothstep(3.5, 9.5, dCar) * (1.0 - smoothstep(55.0, 105.0, dCar));
        if (visFade < 0.01) discard;

        // Animated forward chevron arrows pointing along the lane
        float lateral = abs(vUv.x - 0.5) * 2.0;
        float chevronPhase = fract((vDist * 0.22) - uTime * 1.15 - lateral * 0.42);
        float arrow = smoothstep(0.06, 0.22, chevronPhase) * (1.0 - smoothstep(0.46, 0.62, chevronPhase));
        float edgeMask = 1.0 - smoothstep(0.55, 0.98, lateral);
        // Subtle twin edge rail glow for effortless lane readability even in mist/night
        float rail = smoothstep(0.68, 0.84, lateral) * (1.0 - smoothstep(0.84, 0.98, lateral)) * 0.42;

        float a = max(arrow * edgeMask * 0.95, rail) * visFade * uOpacity;
        if (a < 0.02) discard;
        vec3 col = vColor * (0.95 + 0.35 * arrow);
        gl_FragColor = vec4(col, a);
      }
    `,
  });

  const group = new THREE.Group();
  group.name = 'guideline';
  engine.addTransparent(group);

  let mesh = null;
  let activeLine = null;
  let activeClosed = true;
  let enabled = true;
  let time = 0;

  function curveColor(kAbs) {
    // kAbs in 1/m: >0.032 = sharp hairpin (~30m radius), >0.015 = medium bend
    if (kAbs > 0.030) return [1.15, 0.20, 0.14]; // crimson brake warning
    if (kAbs > 0.016) return [1.08, 0.65, 0.10]; // amber slow bend
    return [0.10, 0.78, 0.50]; // sleek Forza-style jade go-fast straight
  }

  function clear() {
    if (mesh) {
      group.remove(mesh);
      mesh.geometry.dispose();
      mesh = null;
    }
    activeLine = null;
  }

  function buildFromLine(line, closed = true) {
    clear();
    if (!line || !line.x || line.x.length < 4) return;
    activeLine = line;
    activeClosed = closed;

    const n = line.x.length;
    const count = Math.ceil(n / STRIDE);
    const totalVerts = (count + (closed ? 1 : 0)) * 2;
    const pos = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);
    const dist = new Float32Array(totalVerts);
    const col = new Float32Array(totalVerts * 3);
    const indices = [];

    let accS = 0;
    const maxI = closed ? count : count - 1;
    for (let j = 0; j <= maxI; j++) {
      const i = (j * STRIDE) % n;
      const x = line.x[i], z = line.z[i];
      const y = (line.y ? line.y[i] : layout.heightAt(x, z)) + 0.11;
      const tx = line.tx[i], tz = line.tz[i];
      // Left perpendicular of (tx, tz) is (tz, -tx)
      const lx = tz * RIBBON_HALF_W, lz = -tx * RIBBON_HALF_W;

      if (j > 0) {
        const pi = ((j - 1) * STRIDE) % n;
        accS += Math.hypot(x - line.x[pi], z - line.z[pi]);
      }
      // Look ahead ~22m for max upcoming curvature so red/amber appears BEFORE braking point!
      let maxK = 0;
      const lookSteps = 18;
      for (let m = 0; m < lookSteps; m++) {
        const li = closed ? (i + m) % n : Math.min(n - 1, i + m);
        const k = Math.abs(line.curvature ? line.curvature[li] : 0);
        if (k > maxK) maxK = k;
      }
      const rgb = curveColor(maxK);

      const v0 = j * 2, v1 = j * 2 + 1;
      pos[v0 * 3] = x + lx; pos[v0 * 3 + 1] = y; pos[v0 * 3 + 2] = z + lz;
      pos[v1 * 3] = x - lx; pos[v1 * 3 + 1] = y; pos[v1 * 3 + 2] = z - lz;
      uvs[v0 * 2] = 0; uvs[v0 * 2 + 1] = accS * 0.1;
      uvs[v1 * 2] = 1; uvs[v1 * 2 + 1] = accS * 0.1;
      dist[v0] = accS; dist[v1] = accS;
      col[v0 * 3] = rgb[0]; col[v0 * 3 + 1] = rgb[1]; col[v0 * 3 + 2] = rgb[2];
      col[v1 * 3] = rgb[0]; col[v1 * 3 + 1] = rgb[1]; col[v1 * 3 + 2] = rgb[2];

      if (j < maxI) {
        const a = v0, b = v1, c = v0 + 2, d = v0 + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('aDist', new THREE.BufferAttribute(dist, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setIndex(indices);
    mesh = new THREE.Mesh(geo, mat);
    mesh.layers.set(LAYER.TRANSPARENT); // CRITICAL: never enter RGBA32UI integer G-buffer pass!
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    group.add(mesh);
    group.visible = enabled;
  }

  return {
    showRoute(route) {
      if (!route?.line) { clear(); return; }
      buildFromLine(route.line, true);
    },
    showFree() {
      // Guide along the scenic primary loop (Waldrunde) so Free Drive feels inviting & clear
      const r = layout.routes?.[0];
      if (r?.line) buildFromLine(r.line, true);
      else clear();
    },
    hide() { clear(); },
    setEnabled(v) { enabled = !!v; group.visible = enabled && !!mesh; },
    update(dt, px, py, pz) {
      if (!enabled || !mesh) return;
      time += dt;
      mat.uniforms.uTime.value = time;
      mat.uniforms.uCarPos.value.set(px, py, pz);
    },
    /** Returns upcoming corner warning for HUD badge: { dir: -1 left | 0 | 1 right, severity: 0..3, distM } */
    getTurnAhead(x, z, heading) {
      if (!enabled || !activeLine || !activeLine.x?.length) return null;
      const L = activeLine, n = L.x.length;
      let bi = 0, bd = 1e9;
      for (let i = 0; i < n; i += 2) {
        const d = (L.x[i] - x) ** 2 + (L.z[i] - z) ** 2;
        if (d < bd) { bd = d; bi = i; }
      }
      if (bd > 18 * 18) return null;
      // Pick travel sign matching player's heading
      const dot = Math.sin(heading) * L.tx[bi] + Math.cos(heading) * L.tz[bi];
      const stepSign = dot >= 0 ? 1 : -1;
      const stepM = L.step || 1.5;
      let bestK = 0, bestSign = 0, bestIdx = 0;
      const lookCount = Math.round(115 / stepM);
      for (let m = Math.round(12 / stepM); m <= lookCount; m++) {
        const i = activeClosed ? (bi + m * stepSign + n) % n : Math.max(0, Math.min(n - 1, bi + m * stepSign));
        const raw = (L.curvature ? L.curvature[i] : 0) * stepSign;
        const a = Math.abs(raw);
        if (a > bestK) { bestK = a; bestSign = Math.sign(raw); bestIdx = m; }
      }
      if (bestK < 0.015) return null;
      const severity = bestK > 0.036 ? 3 : bestK > 0.025 ? 2 : 1;
      // curvature > 0 = left turn (-1), < 0 = right turn (+1)
      return { dir: bestSign > 0 ? -1 : 1, severity, distM: Math.round(bestIdx * stepM) };
    },
    dispose() { clear(); mat.dispose(); engine.scene.remove(group); },
  };
}
