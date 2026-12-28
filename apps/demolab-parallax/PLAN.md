# Gemini DemoLab Parallax — MVP plan

## Goal
Build a self-contained, scroll-driven 2.5D multi-plane parallax story of a night at a **The Lonestar Souvenirs** show in Austin, TX, applying the `nano-banana-parallax` and `gemini-frontend-design` patterns from [google-gemini/demolab](https://github.com/google-gemini/demolab) with zero runtime API keys required.

## Single-user MVP
- In scope:
  - Fixed full-viewport `16:9` overscan parallax stage driven by continuous scroll progress `p` (`0.00` to `1.00`) with opposing fine-pointer parallax and `prefers-reduced-motion` support.
  - 4 Austin live-show chapters (**Austin Skyline at Dusk**, **Load-In & Soundcheck**, **Stage Lights & First Chord**, **The Crowd & Encore**), each composed of 3 pre-rendered transparent visual planes (`z-scene`, `z-mid`, `z-near`) stored in `public/layers/`.
  - Monumental Z-sandwiched opening cover title placed between `z-scene` and `z-near` for immediate frame-one 2.5D depth.
  - Editorial Austin rock-club poster typography, warm obsidian/amber/crimson palette, subtle film grain, and chapter progress rail with smooth jump navigation.
  - Interactive **Layer Inspector / Depth X-Ray** mode that tilts the 3 planes into an exploded 2.5D stack, lets visitors toggle individual planes, and displays live depth-speed multipliers and transform offsets.
  - Live **WCAG 2.1 Text-Contrast Checker** readout auditing headline and body contrast ratios per chapter, plus deterministic QA hooks (`?p=`, `?screenshot=1`, `?reducedMotion=1`, `window.__QA_TEXT_BOXES__`).
  - Optional Gemini regeneration script (`scripts/generate-gemini-layers.mjs`) and in-app architecture modal documenting how `GEMINI_API_KEY` swaps in live Nano Banana 3 transparent PNG layers.
- Out of scope:
  - Calling Gemini image generation live in the browser or requiring an API key to run the demo.
  - User accounts, persistence, or backend servers.
  - Ticket checkout or real-time show calendar syncing.

## Tasks (vertical slices)
1. [x] Scaffold Bun + Vite + React + TypeScript + Tailwind CSS app under `apps/demolab-parallax/` with `bunfig.toml` (`minimumReleaseAge = 259200`) and `base: "./"` for path-based Pages deploys.
2. [x] Generate and store 12 art-directed `16:9` transparent parallax plates (`z-scene`, `z-mid`, `z-near` × 4 chapters) in `public/layers/`, plus a unit-tested parallax & WCAG contrast engine (`src/lib/parallax.ts`, `src/lib/contrast.ts`).
3. [x] Build the fixed `16:9` overscan parallax stage with Z-sandwiched opening cover typography, one-way chapter transitions, subtle pointer parallax, and chapter progress rail.
4. [x] Add the interactive **Layer Inspector / Depth X-Ray** toggle, live **WCAG Contrast QA** HUD badge, and **Gemini Layer Pipeline** architecture modal.
5. [x] Verify with `bun test`, `bun run build`, and headless Chromium Playwright QA (0 console/page errors, automated WCAG contrast pass across all 4 chapters, `1440x900` screenshot, and smooth scroll-through MP4 video).

## Stack
- **Bun** — runtime, package manager (`minimumReleaseAge = 259200`), and unit test runner.
- **Vite + React 19 + TypeScript** — fast static build with `base: "./"` for Cloudflare/GitHub Pages path deploys.
- **Tailwind CSS v4** — utility styling for editorial HUD, inspector drawer, and responsive copy pockets.
- **Pre-rendered 16:9 transparent SVG/PNG plates + optional Gemini Nano Banana 3 pipeline script** — instant offline 2.5D depth with authentic RGBA layer separation and zero API key requirement.

## Deferred
- Live browser-side Gemini image regeneration — requires exposing or proxying `GEMINI_API_KEY`, out of scope for a static single-user demo.
- Mobile gyroscope parallax — pointer + scroll parallax covers desktop and touch scrolling cleanly without iOS permission prompts.
