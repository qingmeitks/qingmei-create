# Changelog

**English** | [简体中文](./CHANGELOG_ZH.md)

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.1.0] - 2026-08-30

### ✨ Initial Release

- **Core Scaffolding Engine**:
  - Pure 5-step interactive workflow: Select Framework -> Enter Project Name -> Select Language -> Select Package Manager / Runtime -> Confirm Creation.
  - Bundled template architecture providing sub-50ms local file generation without remote network delays.
  - Target directory conflict handling with non-empty detection and overwrite confirmation.
  - Automatic `_gitignore` to `.gitignore` renaming.
  - Dynamic `package.json` rewriting for project name and version.
- **Startup Instant Version Check**:
  - Asynchronous check against npm registry on startup (with 1.2s timeout protection and offline silence).
  - Prominent upgrade notification before starting prompts when an older version is detected.
- **Built-in Backend Starters**:
  - `NestJS + TypeScript`: Modular structure, Controller, Service, Health Check.
  - `Express + TypeScript`: `tsx` live reload with TypeScript type declarations.
  - `Express + JavaScript`: Native ESM with Node.js built-in `--watch`.
  - `Koa + TypeScript`: `@koa/router` & onion-model centralized error middleware.
  - `Koa + JavaScript`: Lightweight Koa ESM server.
  - `Fastify + TypeScript`: High-performance Fastify with `@fastify/cors` & `tsx`.
  - `Fastify + JavaScript`: Fastify ESM server.
  - `Hono + TypeScript`: `@hono/node-server`, multi-runtime ready for Node/Bun/Deno.
  - `Hono + JavaScript`: Hono ESM server.
- **Official Template Synchronization & Blueprint Tooling**:
  - Added `npm run sync:blueprints` to automatically detect and upgrade local blueprint dependencies.
  - Added `npm run sync:templates` to fetch official NestJS/Hono CLIs and distribute all 9 templates.
  - Established `scripts/templates/` blueprint asset directory, eliminating hardcoded string templates.
  - 100% strict alignment with latest official CLIs (NestJS 12 Native ESM/Vitest/Oxlint, Hono 4 TS 7.x, Fastify 5, Express 5, Koa 3).
- **Multi-Runtime & Package Manager Support**:
  - Full support for `pnpm`, `npm`, `yarn`, `bun`, and `deno`.
  - Tailored startup command instructions based on user selection.
- **Binary Isolation**:
  - Registered as `create-qingmei`, preventing conflicts with `@qingmeitks/cli`.
