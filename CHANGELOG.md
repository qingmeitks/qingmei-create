# Changelog

**English** | [简体中文](./CHANGELOG_ZH.md)

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
