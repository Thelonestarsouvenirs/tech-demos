# HyperFrames Gig Promo Studio — MVP plan

## Goal
Let one musician fill in a gig's details and instantly preview a 12-second animated show promo playing live in `<hyperframes-player>`, then export the HyperFrames HTML composition.

## Single-user MVP
- In scope:
  - Form for Band Name, Venue, City, Date & Time, Lineup/Details, Tagline, pre-filled with The Lonestar Souvenirs at Speakeasy, Austin, TX.
  - Three visual themes (Speakeasy Gold, Neon Honky-Tonk, Electric Poster) and three aspect ratios (9:16 Reel, 1:1 Square, 16:9 Stage).
  - Live `<hyperframes-player>` preview (via its `srcdoc` attribute) with the player's built-in play/pause/scrub controls, looping and muted.
  - Copy HTML and Download `index.html`, ready for `npx hyperframes render`.
- Out of scope:
  - Server-side MP4 rendering (FFmpeg / headless Chrome via the HyperFrames CLI) — the downloaded composition is the hand-off.
  - Accounts, persistence, uploads (logo/photos/audio), multiple gigs, sharing links.

## Tasks (vertical slices)
1. [x] Scaffold Vite + React + TS app with `bunfig.toml` (`minimumReleaseAge = 259200`) before installing.
2. [x] Add Tailwind CSS v4 and shadcn/ui (Sera preset, the CLI's minimal editorial style) with button, input, label, textarea, card, tabs, select, badge.
3. [x] Pin `@hyperframes/player@0.10.46` (newest release at least 3 days old) and confirm its real API: `src` / `srcdoc` attributes, `controls`, `autoplay`, `loop`, `muted`, `width`/`height`.
4. [ ] Composition generator: `generateCompositionHtml(details, theme, aspect)` returns a valid HyperFrames document (composition meta, timed `.clip` elements with `data-start`, `data-duration`, `data-track-index`, paused GSAP timeline registered in `window.__timelines`).
5. [ ] Preview panel: `<hyperframes-player>` loads the generated HTML through `srcdoc` and plays it; edits regenerate the preview.
6. [ ] Form panel with defaults, theme and aspect selectors.
7. [ ] Copy HTML + Download `index.html`.
8. [ ] Unit tests for the generator (`bun test`), `bun run build`.
9. [ ] Browser verification: screenshot + video of the running app, no console errors, player actually advancing.

## Stack
- Bun — runtime, package manager and test runner for the repo.
- Vite + React + TypeScript — official starter, fast HMR for live preview editing.
- Tailwind CSS v4 + shadcn/ui (Sera) — minimalist, editorial UI primitives.
- `@hyperframes/player` 0.10.46 — the real HyperFrames web component that plays compositions in the browser with controls.
- GSAP 3.12.5 (CDN, inside the composition) — HyperFrames' standard timeline engine; makes playback seekable/scrubbable and deterministic for rendering.

## Deferred
- MP4 export in the browser — needs the HyperFrames renderer (headless Chrome + FFmpeg); out of scope for a browser-only MVP.
- Band logo / photo uploads — adds asset handling and storage; text-driven themes look good without it.
- Audio track — needs licensed music and mobile audio handling.
- Saving presets — single-session use is enough for the MVP.
