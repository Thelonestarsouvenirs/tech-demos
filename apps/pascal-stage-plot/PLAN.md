# Pascal 3D Stage & Venue Plotter — MVP plan

## Goal
Give a live-music band an interactive 3D browser stage & venue plotter powered by Pascal Editor's real scene-graph packages (`@pascal-app/core` and `@pascal-app/viewer`), pre-loaded with a Small Austin Club layout that can be inspected, repositioned, layer-filtered, viewed from multiple production angles, and saved/loaded as JSON.

## Single-user MVP
- In scope:
  - Real `@pascal-app/core` scene graph (`useScene`, architectural `site` / `building` / `level` / `wall` / `slab` / `zone` nodes) rendered in 3D via `@pascal-app/viewer` / Three.js WebGL with reliable fallback (no WebGPU crash in headless or older browsers).
  - Pre-loaded **Small Austin Club** venue layout: room walls & crowd floor, elevated stage riser, PA mains (L/R) & subs, drum riser, backline zones (guitar amp, bass rig, vocal monitors), FOH sound booth, and overhead lighting truss with wash fixtures.
  - Click any zone or production object in 3D or in the sidebar list to inspect and edit its position (X/Z), rotation, dimensions, and production notes in real time.
  - Toggle or solo production layers: **Stage**, **Audio**, and **Lighting**.
  - Camera presets: **Overview**, **FOH View**, **Top-Down Plot**, and **Stage / Drummer View**, plus free orbit/pan/zoom.
  - Export and Import the Pascal scene graph + stage plot JSON locally (`.json` download/upload) and Reset to the Small Austin Club preset.
- Out of scope:
  - Multi-user real-time collaboration, accounts, or cloud persistence.
  - Full CAD wall-drawing / IFC export / procedural multi-story building tools from `@pascal-app/editor`.
  - Audio playback, DMX lighting control, or acoustic raytracing.

## Tasks (vertical slices)
1. [x] Scaffold `apps/pascal-stage-plot/` with Bun, Vite, React 19, TypeScript, Tailwind CSS v4, `@pascal-app/core`, `@pascal-app/viewer`, and Three.js / React Three Fiber.
2. [x] Build the Small Austin Club Pascal scene-graph builder (`src/data/austinClub.ts`) using `@pascal-app/core`'s `useScene` store and node schemas (walls, slab, stage riser, PA mains/subs, drum riser, backline, FOH booth, lighting truss, crowd floor) + unit tests.
3. [x] Render the 3D venue in `src/components/StageViewport.tsx` using `@pascal-app/core` scene nodes and Three.js WebGL, with interactive 3D click selection, hover highlights, layer visibility, and smooth camera presets (Overview, FOH View, Top-Down Plot, Stage / Drummer View).
4. [x] Build the dark live-production HUD: sidebar object & layer controls (toggle/solo Stage, Audio, Lighting), inspector panel (X/Z position, rotation, width/depth/height, notes), and JSON Export / Import / Reset toolbar.
5. [x] Verify `bun install`, `bun test`, `bun run build`, zero console errors in headless Chromium, and capture screenshot + walkthrough video artifacts.

## Stack
- **Bun** — runtime, package manager, and test runner per monorepo rules.
- **Vite + React 19 + TypeScript** — fast local dev and static build compatible with Cloudflare Pages subpath deploys (`base: './'`).
- **Tailwind CSS v4 + lucide-react** — crisp dark live-production UI without bloat.
- **`@pascal-app/core` & `@pascal-app/viewer`** — Pascal Editor's real architectural scene-graph store, schemas, and 3D viewer primitives.
- **Three.js + `@react-three/fiber` + `@react-three/drei`** — WebGL 3D rendering, orbit controls, lighting, and interactive raycasting.

## Deferred
- Full `@pascal-app/editor` Next.js shell — requires Next.js >=15 peer dependency and raw TSX source compilation; using `@pascal-app/core` + `@pascal-app/viewer` keeps the demo fast, self-contained, and Vite-native.
- Drag-on-floor gizmo handles — X/Z steppers, sliders, and direct numeric inputs are faster and more precise on both desktop and touchscreens.
- Multi-venue preset library — one deeply detailed Small Austin Club venue proves the workflow cleanly.
