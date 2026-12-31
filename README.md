# @qingmeitks/create

**English** | [简体中文](./README_ZH.md)

> A lightweight, ultrafast aggregation scaffolding CLI for creating backend projects with NestJS, Express, Koa, Fastify, and Hono.

---

## ✨ Features

- ⚡ **Official-First + Instant Offline Fallback**: Uses official CLIs live by default for NestJS and Hono (TS), with automatic fallback to synced built-in templates (or pass `--offline` for instant zero-latency scaffolding).
- 🎯 **5-Step Interactive Flow**: Elegant and intuitive terminal prompts.
- 📦 **Aggregated Backend Frameworks**: Built-in starters for NestJS, Express, Koa, Fastify, and Hono.
- 🔷 **Dual Language Support**: Full support for TypeScript and JavaScript (ESM).
- 🛠️ **Multi-Runtime & Package Managers**: Seamless compatibility with `pnpm`, `npm`, `yarn`, and `bun`.
- 🔄 **Smart Update Notifier**: Local cache + detached background worker (same pattern as pnpm/Vite) with context-aware upgrade commands (`npm`/`pnpm`/`yarn`/`bun`, global vs `create @latest`) — zero startup delay, always visible at the top.
- 🛡️ **Binary Isolation**: Registered binary as `create-qingmei`, preventing conflicts with global `@qingmeitks/cli`.

---

## 🚀 Quick Start

No global installation required, run directly via your favorite package manager:

```bash
# npm (Recommended)
npm create @qingmeitks

# pnpm
pnpm create @qingmeitks

# yarn
yarn create @qingmeitks

# bun
bun create @qingmeitks
```

### CLI Options & Non-Interactive Mode

You can pass flags directly (when using `npm create`, add `--` before CLI options):

```bash
create-qingmei [project-name] [options]

# Examples
create-qingmei my-app -t express-ts -p pnpm -y
npm create @qingmeitks -- my-api -f nestjs -p npm -y --no-git --install
```

| Option | Description |
| :--- | :--- |
| `-f, --framework <name>` | Framework (`nestjs`, `express`, `koa`, `fastify`, `hono`) |
| `-l, --lang <lang>` | Language (`ts`, `js`) |
| `-t, --template <name>` | Template shorthand (`<framework>-<lang>`, e.g. `express-ts`) |
| `-p, --pm <name>` | Package manager (`pnpm`, `npm`, `yarn`, `bun`) |
| `-y, --yes` | Skip confirmation prompts using defaults |
| `--overwrite` | Empty target directory if it is not empty |
| `--no-git` | Skip git repository initialization |
| `--install` | Install dependencies automatically after scaffolding |
| `--offline, --builtin` | Always use built-in templates (skip official CLI) |
| `-h, --help` | Show help message |
| `-v, --version` | Show CLI version |

---

## 📋 Interactive Workflow (5 Steps)

```text
@qingmeitks/create v0.1.3

? Select a framework › - Use arrow-keys. Return to submit.
❯   NestJS     Enterprise-grade progressive Node.js framework (TypeScript-first)
    Express    Minimalist, flexible, classic web framework
    Koa        Next-generation onion-middleware framework
    Fastify    High-performance, low-overhead modern web framework
    Hono       Ultrafast, multi-runtime support (Node.js / Bun / Deno)

? Project name › nestjs-project

? Select language › (skipped automatically for NestJS)
❯   TypeScript   (Recommended)
    JavaScript

? Select package manager / runtime ›
❯   pnpm     (Recommended from environment)
    npm
    yarn
    bun

Project Summary:
  • Framework:        NestJS
  • Package Name:     nestjs-project
  • Language:         TypeScript
  • Package Manager:  pnpm
  • Target Path:      /path/to/nestjs-project

? Ready to scaffold project? › (Y/n) - Default: Yes (Enter)
```

---

## 📦 Built-in Templates

| Framework | TypeScript Template | JavaScript (ESM) Template | Source | Highlights |
| :--- | :--- | :--- | :--- | :--- |
| **NestJS** | `templates/template-nestjs-ts` | - | Official `@nestjs/cli` 1:1 synced | Native ESM + Vitest + Oxlint + TS 6.x |
| **Hono** | `templates/template-hono-ts` | `templates/template-hono-js` | TS: Official `create-hono` 1:1 / JS: Curated | NodeNext + TS 7.x / Modern ESM |
| **Express** | `templates/template-express-ts` | `templates/template-express-js` | Curated modern starter | Express 5 + `tsx`/`tsup` + `typecheck` + graceful shutdown |
| **Koa** | `templates/template-koa-ts` | `templates/template-koa-js` | Curated modern starter | Koa 3 + `@koa/bodyparser` + `@koa/router` + graceful shutdown |
| **Fastify** | `templates/template-fastify-ts` | `templates/template-fastify-js` | Curated modern starter | Fastify 5 + `@fastify/cors` + `typecheck` + graceful shutdown |

Express, Koa, Fastify, and Hono (JS) templates include a ready-to-use health check endpoint (`GET /health`) and graceful shutdown (`SIGINT`/`SIGTERM`). NestJS and Hono (TS) invoke their official CLIs by default and automatically fall back to synced built-in templates if unavailable or when `--offline` is passed.

---

## 💻 Developer Guide

### Local Development & Build

```bash
# Install dependencies
npm install

# Watch mode
npm run dev

# Typecheck
npm run typecheck

# Production build
npm run build

# Run build + unit tests + E2E CLI tests
npm test

# Run real template smoke tests (install + typecheck + build + HTTP probe for all 9 templates)
npm run test:templates
```

### Official Template Synchronization & Maintenance

```bash
# 1. Automatically detect and update local blueprint dependencies (Express/Koa/Fastify, etc.)
npm run sync:blueprints

# 2. Synchronize all 9 templates (detect & update -> fetch official CLIs -> copy blueprints -> test verification)
npm run sync:templates
```

### Global Link for Local Testing

```bash
npm link
create-qingmei
```

---

## 📐 Architecture & Design

See [DESIGN.md](./DESIGN.md) (or [DESIGN_ZH.md](./DESIGN_ZH.md)).

---

## 📄 Changelog

See [CHANGELOG.md](./CHANGELOG.md) (or [CHANGELOG_ZH.md](./CHANGELOG_ZH.md)).

---

## 🤝 Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) (or [CONTRIBUTING_ZH.md](./CONTRIBUTING_ZH.md)).

---

## 📄 License

[MIT License](LICENSE) © 2026 qingmeitks
