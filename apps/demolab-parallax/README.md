# Gemini DemoLab Parallax — A Night at a Lonestar Souvenirs Show

A self-contained, scroll-driven 2.5D multi-plane parallax story built with the `nano-banana-parallax` and `gemini-frontend-design` patterns from [google-gemini/demolab](https://github.com/google-gemini/demolab) (Apache 2.0).

## Run locally (zero API keys required)

```bash
cd apps/demolab-parallax
bun install
bun run dev
```

## What it demonstrates

- **4 Austin Show Chapters × 3 Transparent Depth Planes (`z-scene`, `z-mid`, `z-near`):**
  1. **Austin Skyline at Dusk** — Congress Ave bridge, Frost Bank Tower, bats, and Sixth Street neon marquee.
  2. **Load-In & Soundcheck** — Exposed brick club walls, Edison bulbs, guitar amp stacks, drum riser, coiled XLR cables.
  3. **Stage Lights & First Chord** — Volumetric amber/crimson/cobalt spotlight beams, backlit band silhouettes, glowing pedalboard.
  4. **The Crowd & Encore** — Packed Austin dancefloor silhouettes, raised hands, golden stage wash, and show callout.
- **Monumental Z-Sandwiched Cover Title:** Opening display typography sits at `z-25` behind `z-mid` and `z-near` foreground silhouettes for immediate frame-one 2.5D depth.
- **Interactive Layer Inspector / Depth X-Ray:** Tilt the stage into an exploded 2.5D perspective, toggle individual depth planes, and inspect live scroll-speed multipliers and pixel offsets.
- **Live WCAG 2.1 Contrast QA:** Real-time contrast ratio readout per chapter plus deterministic Playwright QA hooks (`?p=0.5&screenshot=1&reducedMotion=1` and `window.__QA_TEXT_BOXES__`).
- **Optional Gemini Nano Banana 3 Pipeline:** Pre-rendered transparent 16:9 layers live in `public/layers/` for offline use. Export `GEMINI_API_KEY` and run `node scripts/generate-gemini-layers.mjs --chapter s1` to regenerate live 4K RGBA plates with Gemini.

## Scripts

- `bun run dev` — Start local Vite dev server
- `bun test` — Run unit tests (parallax math, strict pre-wipe culling, reduced motion, WCAG 2.1 contrast)
- `bun run build` — Type-check (`tsc -b`) and build production static bundle (`base: "./"`)
