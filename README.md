# SAKURA DRIFT v2.0

A mobile-first, blossom-lit Japanese forest drifting game built on WebGL 2 / Three.js r188 — with **Nitro Boost**, **127 collectible 3D Gold Coins & Emerald Boost Orbs**, **two playable cars**, **Easy/Kids & Pro controls**, **Lantern Compass**, **Big Air jumps**, **Coins/XP/Daily Missions**, **seasonal Sakura + Crimson Momiji + Golden Ginkgo canopy & falling pink petals**, and **Play Store-ready Android CI** (`targetSdk 36`).

## Highlights
- **Two Playable Cars:**
  - **Kaze V12** (starter speedster, baked 3D license plate **`0407` / `SD`** + `KAZE` cockpit/calipers)
  - **Kuro GT** (unlockable twin-tip speedster with quad exhaust, red interior, embossed **`KURO`** flank/tail script & plate **`04-07` / `04`**)
- **3D Collectibles & Nitro Boost:** 106 spinning Gold Coins + 21 Emerald Nitro Orbs along the forest lanes (rendered in just 2 `InstancedMesh` draw calls with generous `4.8 m` magnetic pickup). Drift or collect orbs to refill Boost; hit `Shift` / `B` / gamepad `B` or `X` / touch `NITRO` for thrust, quad exhaust flames, FOV punch, haptics, and emerald speed lines.
- **Dopamine Loop & Progression:** Up to `10×` drift combos, live drift angle gauge, milestone callouts (`CLEAN DRIFT`, `STYLE SLIDE`, `DRIFT KING`, `SAKURA LEGEND`, `BIG AIR`, `SPEED DEMON 200+`, `HYPERSONIC 250+`), procedural WebAudio chimes, Coins & XP Driver Rank, 3 rotating Daily Missions, login streak, Bronze/Silver/Gold/Platinum medals, 12 hidden lanterns with a Free Drive **Lantern Compass**, and unlockable paints & cars.
- **Easy/Kids & Pro Controls:** One-tap toggle in `Settings → Driving` (`Easy / Kids`: auto-gas + huge Left/Right thumb paddles; `Pro / Manual`: analog steering strip + Gas/Brake/Handbrake/Nitro). Optional **FPS counter** in `Settings → Graphics`. Full safe-area support, verified **0 HUD overlaps** across `740×360`, `844×390`, `915×412`, `1024×768`, and `1280×720`.
- **Mobile Optimization (`Lite` + `Mobile` tiers):**
  - `EXT_color_buffer_float` / `HalfFloatType` / `UnsignedByteType` exposure FBO fallback (prevents black screens on budget WebViews)
  - 4× smaller shadow atlas (`1024+512+512`) on `Lite`/`Mobile`
  - Lightweight 1-pass atmospheric fog fallback (`uFogQuick`) when 18-step volumetric raymarch is off
  - Safe 1×1 white `uAO` fallback when GTAO is skipped
  - Dynamic resolution scaling (`dpr` capped at `1.5` on mobile)
  - Verified live GPU render time on `Mali-G720-Immortalis MC12` at `1280×720` (`gl.finish()`): `lite` **`4.1 ms`**, `mobile` **`5.6 ms`**, `low` **`6.6 ms`** (`glError: 0`). Budget GPUs automatically scale down via `lite` + DRS. *(Note: display framerate is capped by VSync 60/120 Hz and device CPU/compositor overhead.)*
- **Custom Store Assets & Android CI:** `store/icon-512.png`, `store/feature-graphic.png`, adaptive mipmap icons in `android-res/`, and `.github/workflows/build-android.yml` (`compileSdk 36`, `targetSdk 36`, `sensorLandscape`, immersive fullscreen, `hardwareAccelerated`) → produces **`sakura-drift-test.apk`** and **`sakura-drift-playstore.aab`**.

## Local Commands
```bash
npm install
node tools/bake-car-b.mjs   # re-bake Kaze V12 (plate 0407)
node tools/build.mjs        # outputs SAKURA-DRIFT.html & dist/index.html (9.54 MB)
node dev/physics-test.mjs   # 111/111 physics verification checks
node dev/layout-test.mjs    # world layout checks (49/51; 2 pre-existing upstream)
```

## License & Attribution
Open-source MIT components are documented in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [LICENSE](LICENSE), and inside the app under **Settings → Licenses**:
- Base engine, world, physics, procedural audio & car bodies: **KOMOREBI** — `Copyright (c) 2026 Leonxlnx` (MIT License)
- WebGL 2 library: **three.js** — `Copyright (c) 2010-2026 three.js authors` (MIT License)
- Privacy Policy template: [PRIVACY.md](PRIVACY.md)
