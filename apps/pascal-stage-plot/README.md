# Pascal Stage Plotter — Small Austin Club

An interactive 3D stage & venue plotter built with [Pascal Editor](https://github.com/pascalorg/editor) (`@pascal-app/core` & `@pascal-app/viewer`) and React Three Fiber.

## Features
- **Real `@pascal-app/core` scene graph:** Room walls, floor slab, and production zones are validated with Pascal's Zod schemas and stored in `useScene` (with built-in `temporal` undo/redo).
- **Small Austin Club preset:** Elevated stage riser, drum riser + 5-piece kit, guitar backline, bass rig, vocal monitors, PA mains & subs, FOH sound booth, overhead lighting trusses with wash fixtures, and crowd floor.
- **Interactive 3D editing:** Click any zone in 3D or the sidebar to inspect and edit X/Z position, rotation, dimensions, and production notes.
- **Production layers:** Toggle or solo **Stage**, **Audio**, and **Lighting** layers.
- **Camera presets:** Switch smoothly between **Overview**, **FOH View**, **Top-Down Plot**, and **Stage / Drummer View**, plus free orbit/pan/zoom.
- **Save & Load:** Export/import the full Pascal scene graph JSON locally or reset to the Austin Club preset.

## Run locally

```bash
cd apps/pascal-stage-plot
bun install
bun run dev
```

## Test & build

```bash
bun test
bun run build
```
