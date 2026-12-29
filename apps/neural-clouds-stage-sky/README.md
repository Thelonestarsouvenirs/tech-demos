# Neural Clouds Stage Sky

A full-screen WebGL 2 volumetric cloud stage backdrop for a live band projector or second screen, powered by [Kyle McDonald's Neural Clouds](https://github.com/kylemcdonald/neural-clouds) 194-parameter GLSL multiple-scattering neural network (MIT License).

## Run locally (zero API keys required)

```bash
cd apps/neural-clouds-stage-sky
bun install
bun run dev
```

## Features

- **Real 194-Parameter Neural Multiple-Scattering Shader:** Uses Kyle McDonald's verbatim `network.glsl` weights (`vec2 indirect(vec4 f0, vec4 f1, vec4 f2)`) alongside GPU sun-depth raymarching (`sun.glsl`), separable visibility blur (`blur.glsl`), volumetric cloud raymarching (`cloud.glsl`), and bloom/glare post-processing (`finish.glsl`).
- **4 Live Stage Presets (`1`–`4`):** **Golden Hour**, **Austin Night**, **Storm**, and **Neon**, each smoothly transitioning sun angle, cloud optical density, sky dome, and direct/scattered light colors.
- **Intermittent Band Info Overlay:** Defaults to *"Now & Then"* — gently fades in **The Lonestar Souvenirs** + `thelonestarsouvenirs.com` (plus optional song title) periodically, holds for several seconds, and fades out to leave clear sky most of the time. Switch to **Always** or **Off**, or edit the text live.
- **Multiple-Scattering Toggle (`M`):** Compare the sky with and without the 194-parameter neural bounce lighting.
- **Slow Drift & Fly-Through:** Gentle autonomous drift through the cloud corridor plus mouse-drag look-around and `WASD` / Arrow / `Q`-`E` flight (`R` resets view).
- **Stage Mode (`H`) & Fullscreen (`F`):** Hide all UI controls cleanly for projector/second-screen output, with `0.5×` / `0.75×` / `1.0×` resolution presets for smooth performance.

## Attribution & License

Volumetric cloud raymarching shaders and trained 194-parameter neural network weights are derived from [kylemcdonald/neural-clouds](https://github.com/kylemcdonald/neural-clouds), Copyright (c) 2026 Kyle McDonald, under the MIT License (see `THIRD_PARTY_LICENSES.md`).
