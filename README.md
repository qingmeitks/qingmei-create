# @qingmei/create

**English** | [简体中文](./README_ZH.md)

> A lightweight, ultrafast aggregation scaffolding CLI for creating backend projects with NestJS, Express, Koa, Fastify, and Hono.

---

## ✨ Features

- ⚡ **Zero-Latency Scaffolding**: Built-in templates with no remote downloading needed; generates projects in milliseconds.
- 🎯 **5-Step Interactive Flow**: Elegant and intuitive terminal prompts.
- 📦 **Aggregated Backend Frameworks**: Built-in starters for NestJS, Express, Koa, Fastify, and Hono.
- 🔷 **Dual Language Support**: Full support for TypeScript and JavaScript (ESM).
- 🛠️ **Multi-Runtime & Package Managers**: Seamless compatibility with `pnpm`, `npm`, `yarn`, `bun`, and `deno`.
- 🔄 **Instant Startup Version Check**: Automatically checks npm registry for newer versions and alerts before prompting.
- 🛡️ **Binary Isolation**: Registered binary as `create-qingmei`, preventing conflicts with global `@qingmei/cli`.

---

## 🚀 Quick Start

No global installation required, run directly via your favorite package manager:

```bash
# npm (Recommended)
npm create @qingmei

# pnpm
pnpm create @qingmei

# yarn
yarn create @qingmei

# bun
bun create @qingmei

# deno
deno run -A npm:@qingmei/create
```

---

## 📋 Interactive Workflow (5 Steps)

```text
┌────────────────────────────────────────────────────────┐
│   🌱 Qingmei Backend Scaffolding @qingmei/create v0.1.0 │
│   Lightweight & Ultrafast Backend Project Generator    │
└────────────────────────────────────────────────────────┘

[1/5] Select a backend framework
  ❯ NestJS   (Enterprise-grade progressive Node.js framework)
    Express  (Minimalist, flexible, classic Web framework)
    Koa      (Next-generation onion-middleware framework)
    Fastify  (High-performance, low-overhead Web framework)
    Hono     (Ultrafast, multi-runtime support for Node/Bun/Deno)

[2/5] Project name
  ? Enter project name: (default: nestjs-project)

[3/5] Select language
  ❯ TypeScript (Recommended)
    JavaScript

[4/5] Select package manager / runtime
  ❯ pnpm
    npm
    yarn
    bun
    deno

[5/5] Confirm creation
  ┌─────────────────────── Project Summary ───────────────────────┐
  │  • Framework:        NestJS                                  │
  │  • Project Name:     nestjs-project                          │
  │  • Language:         TypeScript                              │
  │  • Package Manager:  pnpm                                    │
  │  • Target Path:      /path/to/nestjs-project                 │
  └───────────────────────────────────────────────────────────────┘
  ? Ready to scaffold project? (Y/n)
```

---

## 📦 Built-in Templates

| Framework | TypeScript Template | JavaScript (ESM) Template | Highlights |
| :--- | :--- | :--- | :--- |
| **NestJS** | `templates/template-nestjs-ts` | - | Modular architecture, Controller / Service, Health Check |
| **Express** | `templates/template-express-ts` | `templates/template-express-js` | `tsx` live reload / Native Node `--watch` |
| **Koa** | `templates/template-koa-ts` | `templates/template-koa-js` | `@koa/router` & onion-model centralized error middleware |
| **Fastify** | `templates/template-fastify-ts` | `templates/template-fastify-js` | High performance, `@fastify/cors` included |
| **Hono** | `templates/template-hono-ts` | `templates/template-hono-js` | `@hono/node-server`, cross-runtime ready (Node/Bun/Deno) |

Each template includes a ready-to-use health check endpoint (`GET /health`) and optimized scripts.

---

## 💻 Developer Guide

### Local Development & Build

```bash
# Install dependencies
pnpm install

# Watch mode
pnpm run dev

# Production build
pnpm run build

# Run local CLI
node dist/index.js
```

### Global Link for Local Testing

```bash
pnpm link --global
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
