# Changelog

**English** | [简体中文](./CHANGELOG_ZH.md)

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.1.3] - 2027-01-01

### ✨ Features

- **Default Action Hints on Confirm Prompts**: Added explicit default-action hints (`(Y/n) - Default: Yes (Enter)` and `(y/N) - Default: No (Enter)`) to all interactive confirmation prompts (`Ready to scaffold project?`, `Install dependencies now?`, and built-in template fallback), clearing cleanly upon submission.

### 📦 Packaging, Testing & CI/CD

- **Leaner npm Package**: Removed `CHANGELOG*`, `CONTRIBUTING*`, and redundant `LICENSE` entries from `package.json`'s `"files"` field to keep the published tarball minimal.
- **Node 18 ESM Unit Test Compatibility & CI Updates**: Fixed ESM dynamic module loading in `tests/unit.test.mjs` for Node 18, added `prompts` confirmation unit tests (24 total), disabled `fail-fast` in the CI matrix, and upgraded GitHub Actions workflows to v6.

---

## [0.1.2] - 2026-12-31

### ✨ Features

- **Official-First Scaffolding with Offline Fallback**: `nestjs-ts` and `hono-ts` now invoke their upstream official CLIs (`@nestjs/cli` / `create-hono`) by default for real-time parity, with automatic/interactive fallback to synced built-in templates if unavailable (and partial-output cleanup). Pass `--offline` / `--builtin` to always use built-in templates instantly.
- **CLI Arguments & Non-Interactive Mode**: Added zero-dependency argument parsing (`src/cli.ts`) supporting `[project-name]`, `-f/--framework`, `-l/--lang`, `-t/--template`, `-p/--pm`, `-y/--yes`, `--overwrite`, `--no-git`, `--install`, `--offline/--builtin`, `-h/--help`, and `-v/--version`.
- **Optional Dependency Installation & Git Skip**: Added `--no-git`, `--install`, and an interactive post-scaffold install confirmation prompt.
- **Smart Update Notification Command**: The update banner now adapts its suggested upgrade command to the detected package manager (`npm`/`pnpm`/`yarn`/`bun`) and invocation mode (global install vs ephemeral `<pm> create @qingmeitks@latest`).
- **Bilingual Design Documentation**: Split design docs into English (`DESIGN.md`) and Simplified Chinese (`DESIGN_ZH.md`), synced with the current architecture and linked from both READMEs.

### 🐛 Bug Fixes & Hardening

- **Safe Directory Clearing**: Deferred `emptyDir()` until after final confirmation and template verification, defaulted conflict prompts to `Cancel`, and added an `Ignore files and continue` option.
- **Path & Package Name Safety**: Handled `.` / `./`, nested paths, scoped package names (`@org/pkg`), trailing forward/back slashes, and rejected target paths that already exist as regular files.
- **NestJS Command & Runtime Fixes**: Fixed `bun` dev command for NestJS (`bun run start:dev`), handled `@nestjs/cli@12.1.0` non-interactive prompts (`--no-observe`, `--no-interactive`), and removed the unstable `deno` option.
- **Build-Time Version Injection**: Replaced hardcoded CLI name/version with `tsup` `define` injection from `package.json`.
- **Hardened Update Checker**: Added SemVer 2.0.0 prerelease comparison, 6-hour worker refresh cooldown, `CI` / `NO_UPDATE_NOTIFIER` opt-out flags, `XDG_CACHE_HOME` / Windows `LOCALAPPDATA` cache paths, and atomic temp-file + rename cache writes.
- **Nested `.git` Guard**: Explicitly skipped `.git` in `copyDir()` and removed the stale untracked `.git` directory from `template-nestjs-ts`.

### 📦 Templates, Testing & CI/CD

- **Templates Synced to Latest Stable Versions**:
  - Synced `template-nestjs-ts` to `@nestjs/cli@12.1.0` (`--skip-git`, `--no-observe`, `--skip-skills`, `--no-interactive`) and `template-hono-ts` to `create-hono@0.20.0` (removed stray `pnpm-workspace.yaml`, added `private: true`).
  - Upgraded all 7 curated blueprints (`express`, `koa`, `fastify`, `hono-js`) to latest stable versions including `hono@5`, `@koa/bodyparser@6`, `@koa/router@16`, `tsup@9`, `typescript@7`, `express@5.3.0`, `koa@3.3.1`, and `fastify@5.12.10`.
  - Removed deprecated `@types/koa__router` stub package from Koa TS, added `typecheck` scripts to Express/Koa/Fastify TS, and added `SIGINT`/`SIGTERM` graceful shutdown to all 7 curated starters.
- **Testing & Automation**:
  - Added zero-dependency `node:test` unit suite (`tests/unit.test.mjs`, 22 tests).
  - Upgraded `scripts/test-scaffold.mjs` to real E2E testing against `dist/index.js`.
  - Added real template smoke test script (`npm run test:templates`: install, typecheck, build, HTTP probe, graceful shutdown).
  - Upgraded `scripts/update-blueprints.mjs` to concurrent `fetch()` with SemVer major-locking (`--major` opt-in), and hardened `scripts/sync-templates.mjs` error handling and cross-platform spawning.
  - Aligned `.github/workflows/ci.yml` to `npm ci` (`typecheck`, `build`, `test:unit`, `test:e2e`, `npm pack --dry-run`), fixed newline escaping in `close-pr.yml`, and added weekly `.github/workflows/sync-templates.yml` drift-detection PR workflow.

---

## [0.1.1] - 2026-09-03

### 🔔 Improved Update Notifications

- **Reliable Update Check**: Replaced the blocking single-registry check with a non-blocking cache-based approach.
  - On startup, the update status is read instantly from a local cache file (`~/.cache/qingmeitks_create/update-check.json`) — no network call, no delay.
  - A detached background worker (`update-worker.js`) is spawned to silently refresh the cache after every run; it exits on its own without blocking the parent process.
  - Queries both `registry.npmjs.org` and `registry.npmmirror.com` in parallel via `Promise.any`, taking whichever responds first — greatly improving reliability on Chinese networks.
  - Cache TTL is 24 hours; stale or missing cache silently skips the notification.
- **Always Visible**: The update banner now appears at the very top of the output, before any interactive prompts, so it is shown even when the user immediately presses Ctrl+C.
- **Update Banner**: Update notification is rendered as a bordered box:
  ```
  ╭────────────────────────────────────╮
  │  Update available! 0.1.0 → 0.1.1   │
  │  Run: npm i -g @qingmeitks/create  │
  ╰────────────────────────────────────╯
  ```

---

## [0.1.0] - 2026-09-01

### ✨ Initial Release

- **Core Scaffolding Engine**:
  - Modern minimalist single-line header (`@qingmeitks/create v0.1.0`) and full English interactive prompt workflow.
  - Pure 5-step interactive workflow: Select Framework -> Enter Project Name -> Select Language -> Select Package Manager / Runtime -> Confirm Creation.
  - Elegant borderless Project Summary indented list presentation.
  - Bundled template architecture providing sub-50ms local file generation without remote network delays.
  - Target directory conflict handling with non-empty detection and overwrite confirmation.
  - Automatic `_gitignore` to `.gitignore` renaming.
  - Dynamic `package.json` rewriting for project name and version.
- **Safe Adaptive Git Initialization**:
  - Automatically initializes a git repository on the `main` branch upon project creation.
  - Smart nested worktree detection: automatically skips initialization if already inside an existing git work tree to prevent submodule pollution.
- **Startup Instant Version Check**:
  - Asynchronous check against npm registry on startup (with 1.2s timeout protection and offline silence).
  - Prominent upgrade notification before starting prompts when an older version is detected.
- **Built-in 9 Production Backend Starters**:
  - `NestJS + TypeScript`: 100% strictly aligned with official `@nestjs/cli` output (NestJS 12 Native ESM, Vitest test suite, Oxlint linter, TS 6.x).
  - `Hono + TypeScript`: 100% strictly aligned with official `create-hono` output (NodeNext cross-runtime architecture, TS 7.x).
  - `Hono + JavaScript`: Native ESM cross-runtime starter.
  - `Fastify + TypeScript`: Fastify 5 high-performance starter with `@fastify/cors`, `tsx` live reload, and `tsup` production bundler.
  - `Fastify + JavaScript`: Fastify 5 native ESM starter.
  - `Express + TypeScript`: Express 5 production starter with `tsx` live reload and TypeScript type definitions.
  - `Express + JavaScript`: Express 5 native ESM with Node.js built-in `--watch`.
  - `Koa + TypeScript`: Koa 3 onion model with `@koa/router` and centralized error handling middleware.
  - `Koa + JavaScript`: Koa 3 native ESM starter.
- **Official Template Synchronization & Blueprint Tooling**:
  - Added `npm run sync:blueprints` to automatically detect and upgrade local blueprint dependencies.
  - Added `npm run sync:templates` to fetch official NestJS/Hono CLIs and distribute all 9 templates.
  - Established `scripts/templates/` blueprint asset directory, eliminating hardcoded string templates.
- **Multi-Runtime & Package Manager Support**:
  - Full support for `pnpm`, `npm`, `yarn`, `bun`, and `deno`.
  - Tailored startup command instructions based on user selection.
- **Package & Binary Isolation**:
  - Package officially published as `@qingmeitks/create`.
  - Registered binary as `create-qingmei`, preventing conflicts with global `@qingmeitks/cli`.
