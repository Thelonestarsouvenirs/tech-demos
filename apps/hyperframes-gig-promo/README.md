# Gig Promo Studio (HyperFrames)

A single-user studio that turns gig details into a 12-second animated show promo, played live in HeyGen's [`<hyperframes-player>`](https://github.com/heygen-com/hyperframes) web component.

- Edit band, venue, city, date & time, lineup and tagline (pre-filled with The Lonestar Souvenirs at Speakeasy, Austin, TX).
- Pick a theme: **Speakeasy Gold**, **Neon Honky-Tonk**, **Electric Poster**.
- Pick an aspect ratio: **9:16 Reel**, **1:1 Square**, **16:9 Stage**.
- The preview is a real HyperFrames composition (timed `.clip` elements with `data-start` / `data-duration` / `data-track-index`, paused GSAP timeline registered on `window.__timelines`) fed to the player through its `srcdoc` attribute, with the player's play/pause/scrub controls.
- **Copy HTML** or **Download index.html**; put it in a folder and run `npx hyperframes render` to export an MP4.

## Run

```bash
bun install
bun run dev
```

## Test & build

```bash
bun test
bun run build
```

## Notes

- `@hyperframes/player` is pinned to `0.10.46`, the newest release at least 3 days old when this was built (`bunfig.toml` sets `minimumReleaseAge = 259200`).
- shadcn/ui uses the **Sera** preset, the CLI's minimal, editorial style (the CLI has no preset literally named "minimalist").
- See [PLAN.md](./PLAN.md) for scope and deferred items.

## Preview

![Gig Promo Studio](./docs/preview.png)

Validation video: `docs/preview.mp4` (theme switching, live edits, aspect ratios, playback).
