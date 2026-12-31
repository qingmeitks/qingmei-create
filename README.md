# @qingmeitks/create

**English** | [简体中文](./README_ZH.md)

> A lightweight, ultrafast aggregation scaffolding CLI for creating backend projects with NestJS, Express, Koa, Fastify, and Hono.

---

## ✨ Features

- ⚡ **Zero-Latency Scaffolding**: Built-in templates with no remote downloading needed; generates projects in milliseconds.
- 🎯 **5-Step Interactive Flow**: Elegant and intuitive terminal prompts.
- 📦 **Aggregated Backend Frameworks**: Built-in starters for NestJS, Express, Koa, Fastify, and Hono.
- 🔷 **Dual Language Support**: Full support for TypeScript and JavaScript (ESM).
- 🛠️ **Multi-Runtime & Package Managers**: Seamless compatibility with `pnpm`, `npm`, `yarn`, and `bun`.
- 🔄 **Smart Update Notifier**: Uses a local cache + detached background worker (same pattern as pnpm/Vite) — zero startup delay, always visible at the top of the output.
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
| `-h, --help` | Show help message |
| `-v, --version` | Show CLI version |

---

## 📋 Interactive Workflow (5 Steps)

```text
@qingmeitks/create v0.1.1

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

? Ready to scaffold project? (Y/n)
```

---

## 📦 Built-in Templates

| Framework | TypeScript Template | JavaScript (ESM) Template | Highlights |
| :--- | :--- | :--- | :--- |
| **NestJS** | `templates/template-nestjs-ts` | - | 1:1 `@nestjs/cli` aligned (Native ESM + Vitest + Oxlint + TS 6.x) |
| **Hono** | `templates/template-hono-ts` | `templates/template-hono-js` | 1:1 `create-hono` aligned (NodeNext + TS 7.x + Cross-runtime) |
| **Express** | `templates/template-express-ts` | `templates/template-express-js` | Express 5 production starter with `tsx` hot reload / Node `--watch` |
| **Koa** | `templates/template-koa-ts` | `templates/template-koa-js` | Koa 3 onion model with `@koa/router` & error handling middleware |
| **Fastify** | `templates/template-fastify-ts` | `templates/template-fastify-js` | Fastify 5 high performance architecture with `@fastify/cors` & logger |

Express, Koa, Fastify, and Hono (JS) templates include a ready-to-use health check endpoint (`GET /health`), while NestJS and Hono (TS) stay 1:1 aligned with their official CLIs.

---

## 💻 Developer Guide

### Local Development & Build

```bash
# Install dependencies
npm install

# Watch mode
npm run dev

# Production build
npm run build

# Run automated end-to-end scaffolding tests for all 9 templates
npm test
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

## 📄 Changelog

See [CHANGELOG.md](./CHANGELOG.md) (or [CHANGELOG_ZH.md](./CHANGELOG_ZH.md)).

---

## 🤝 Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) (or [CONTRIBUTING_ZH.md](./CONTRIBUTING_ZH.md)).

---

## 📄 License

[MIT License](LICENSE) © 2026 qingmeitks
