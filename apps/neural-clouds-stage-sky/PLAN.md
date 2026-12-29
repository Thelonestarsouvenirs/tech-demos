# Neural Clouds Stage Sky — MVP plan

## Goal
Build a self-contained, full-screen WebGL 2 volumetric cloud stage backdrop for a live band projector or second screen, powered by Kyle McDonald's real [Neural Clouds](https://github.com/kylemcdonald/neural-clouds) 194-parameter GLSL multiple-scattering neural network (MIT) with zero API keys required.

## Single-user MVP
- In scope:
  - Real WebGL 2 multi-pass volumetric cloud renderer using Kyle McDonald's verbatim 194-parameter GLSL `indirect(f0, f1, f2)` neural multiple-scattering network (`network.glsl`), GPU sun-depth & separable visibility-blur passes (`sun.glsl`, `blur.glsl`), volumetric raymarcher (`cloud.glsl`), and bloom/glare finish pass (`finish.glsl`), driven by procedurally generated 3D cumulus, detail, distance-probe, and slope volumes matching `offline/bake.py`.
  - 4 live-stage lighting presets with smooth transitions: **Golden Hour**, **Austin Night**, **Storm**, and **Neon** — each controlling sun angle, cloud density, sky gradient, and direct/scattered light color.
  - Slow automatic camera drift through the cloud channel plus keyboard (`WASD` / Arrows / `Q`-`E`) and mouse-drag fly-through.
  - Intermittent band title overlay (default on): `The Lonestar Souvenirs` + `thelonestarsouvenirs.com` (plus optional song title) gently fades in over the sky periodically, holds for several seconds, and fades out so clear sky dominates most of the time; includes controls to switch between **Intermittent / Always On / Off** and edit the text.
  - Multiple-scattering comparison toggle (**Neural Multi-Scatter ON / OFF**) to compare the 194-parameter neural bounce lighting against direct single-scattering.
  - **Stage Mode** (`H` key / button) to hide all UI controls cleanly for projector/second-screen output, fullscreen toggle (`F`), and resolution/quality presets (`Performance`, `Balanced`, `Crisp`) for smooth playback.
  - Deterministic QA hooks (`?qa=1`, `window.__STAGE_SKY_QA__`) for frame-accurate Playwright verification and smooth MP4 preset + overlay capture.
- Out of scope:
  - Shipping multi-megabyte pre-baked `.bin` volume downloads in git (3D volumes are generated procedurally on startup in <350ms).
  - DMX/MIDI lighting sync, audio reactivity, or backend accounts.

## Tasks (vertical slices)
1. [x] Scaffold self-contained Bun + Vite + React + TypeScript + Tailwind app under `apps/neural-clouds-stage-sky/` with `bunfig.toml` (`minimumReleaseAge = 259200`), relative `base: "./"`, and MIT attribution (`THIRD_PARTY_LICENSES.md`).
2. [x] Implement the procedural 3D cumulus/detail/probe/shape volume generator and the multi-pass WebGL 2 renderer with Kyle McDonald's verbatim 194-parameter `network.glsl`, `sun.glsl`, `blur.glsl`, `cloud.glsl`, and `finish.glsl` shaders.
3. [x] Add the 4 stage presets (**Golden Hour**, **Austin Night**, **Storm**, **Neon**), smooth preset interpolation, slow drift + keyboard/mouse fly-through, multiple-scattering toggle, and resolution/quality selector.
4. [x] Add the intermittent band info overlay (default fade-in / hold / fade-out cycle for `The Lonestar Souvenirs` + `thelonestarsouvenirs.com`, editable text, Intermittent/Always/Off modes) and Stage Mode UI hiding (`H`) + fullscreen (`F`).
5. [x] Verify with `bun test`, `bun run build`, and headless Chromium Playwright WebGL 2 validation (0 console/page/shader errors, `screenshot.png`, and deterministic ~10s `demo.mp4` sweeping all 4 presets and demonstrating an overlay fade-in and fade-out).

## Stack
- **Bun** — runtime, package manager (`minimumReleaseAge = 259200`), and unit test runner.
- **Vite + React 19 + TypeScript + Tailwind CSS v4** — minimal stage-ready HUD and static bundle with `base: "./"`.
- **WebGL 2 + Kyle McDonald's Neural Clouds GLSL shaders (MIT)** — authentic 194-parameter neural multiple-scattering volumetric clouds in the browser.

## Deferred
- Audio-reactive sun/density modulation — keep MVP focused on clean, reliable stage visuals and preset switching.
- MIDI / Stream Deck preset triggers — keyboard shortcuts (`1`–`4`, `H`, `F`, `M`) already cover stage operation cleanly.
