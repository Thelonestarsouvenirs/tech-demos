# tech-demos

A sticky monorepo of daily public-tech MVP demos. Each demo lives in its own self-contained folder under `apps/<slug>/` and lands through a pull request with screenshot and video validation.

## Run any demo

```bash
cd apps/<slug> && bun install && bun run dev
```

## Layout

- `AGENTS.md` — rules for agents working in this repo
- `skills/project-planning/` — planning skill used before each demo
- `apps/<slug>/` — one demo app per pick
- `tracking/seen-bookmarks.json` — picks already proposed or built

## Demos

| Slug | Tech | Status |
| --- | --- | --- |
