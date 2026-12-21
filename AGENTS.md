# AGENTS.md — tech-demos monorepo

This is a sticky monorepo of small, public-tech MVP demos. One demo per pick, one app per demo.

## Layout

```
AGENTS.md                     # these rules
README.md
skills/project-planning/      # vendored planning skill (run before building a demo)
apps/<slug>/                  # one self-contained demo app per pick
tracking/seen-bookmarks.json  # picks already proposed / built
```

## Rules

1. **Runtime & package manager: Bun.** Use `bun`, `bunx`, `bun test`. Do not use npm/yarn/pnpm.
2. **Every app under `apps/<slug>/` is self-contained.** It has its own `package.json`, lockfile, and a `bunfig.toml` containing:
   ```toml
   [install]
   minimumReleaseAge = 259200
   ```
   Create `bunfig.toml` **before** the first `bun install` / `bun add`. If a dependency's newest release is younger than 3 days, pin the newest version that is at least 3 days old.
3. **Run a demo:** `cd apps/<slug> && bun install && bun run dev`.
4. **Plan first.** Run `skills/project-planning/SKILL.md` and commit the result as `apps/<slug>/PLAN.md`.
5. **PRs only touch `apps/<slug>/` and `tracking/seen-bookmarks.json`.** Do not modify other apps or root config in a demo PR (except initial repo setup).
6. **Validation artifacts are required.** Every demo PR must include at least one screenshot **and** at least one video of the running app (e.g. `apps/<slug>/docs/preview.png`), and report `bun install`, `bun test`, and `bun run build` results.
7. **Demos land via PR** on a branch `feat/<slug>` against `main`. Do not create a new repo per demo.
8. **Deploys:** Cloudflare preview deploys use a single Cloudflare Pages project, served per path (`apps/<slug>/`), rather than one project per app. CI needs the GitHub secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Build each app with a base path matching `/<slug>/` when deployed.
9. **Tracking:** when a pick is proposed or built, record it in `tracking/seen-bookmarks.json` (`proposed` / `built`) with `slug`, `sourceUrl`, `repoUrl`, and `date`.
