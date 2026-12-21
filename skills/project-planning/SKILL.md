---
name: project-planning
description: Plan a single-user MVP demo before building it. Produces apps/<slug>/PLAN.md with goal, scope, vertical slices, and stack.
---

# Project planning

Use this skill before scaffolding any demo under `apps/<slug>/`. Write the output to `apps/<slug>/PLAN.md`.

## Principles

1. **Single-user MVP first.** One person, one browser, no accounts, no database, no backend unless the core demo is impossible without one. Prefer local state.
2. **Outcome-oriented vertical slices.** Each task is a thin slice that ends in something a user can see or do ("User edits venue and the preview updates"), not a layer ("set up state"). Order slices so the app is demoable after each one.
3. **Explicit outs.** List what is deliberately not built and why.
4. **Boring, fast stack.** Default stack:
   - **Bun** as runtime, package manager, and test runner.
   - Scaffold with an official starter via `bunx create-*` (e.g. `bunx create-vite@latest <dir> --template react-ts`).
   - **Vite + React + TypeScript**, **Tailwind CSS**, **shadcn/ui** with the **minimalist** preset.
   - Add only the shadcn/ui components the UI actually uses.
5. **Supply-chain hygiene.** Before any `bun install` / `bun add`, create `apps/<slug>/bunfig.toml`:
   ```toml
   [install]
   minimumReleaseAge = 259200
   ```
   Pin exact versions of key libraries when their latest release is newer than 3 days.
6. **Use the real library API.** Read the installed package's types/README or official docs; do not fake the technology being demoed.

## PLAN.md format

```md
# <Demo name> — MVP plan

## Goal
<One sentence.>

## Single-user MVP
- In scope: ...
- Out of scope: ...

## Tasks (vertical slices)
1. [ ] <slice that ends in a visible outcome>
2. [ ] ...

## Stack
- <tech> — <one-line rationale>

## Deferred
- <item> — <why>
```

## Done means
- `bun install`, `bun test`, `bun run build` pass.
- The running app has been checked in a browser with no console errors.
- PR includes a screenshot and a video of the running app.
