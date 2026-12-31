# @qingmeitks/create

[English](./README.md) | **简体中文**

> 轻量、极速的聚合后端项目脚手架，一键创建 NestJS、Express、Koa、Fastify、Hono 后端工程。

---

## ✨ 特性

- ⚡ **官方优先 + 离线回退**：NestJS 与 Hono (TS) 默认在线调用官方 CLI 保证实时一致，失败时可回退至同步内置模板（也可传入 `--offline` 毫秒级离线创建）。
- 🎯 **纯 5 步交互**：清晰优雅的终端问答引导，即用即走。
- 📦 **主流后端框架聚合**：内置 NestJS、Express、Koa、Fastify、Hono。
- 🔷 **双语言支持**：全面支持 TypeScript 与 JavaScript (ESM)。
- 🛠️ **多运行时与包管理器**：无缝适配 `pnpm`、`npm`、`yarn`、`bun`。
- 🔄 **智能更新提示**：本地缓存 + 后台 worker 模式，零启动延迟，并根据当前包管理器与调用方式（全局安装 vs `create`/`npx`/`dlx`）自动生成对应的升级命令。
- 🛡️ **命令安全隔离**：二进制注册为 `create-qingmei`，与全局 `@qingmeitks/cli` 零冲突。

---

## 🚀 快速开始

无需全局安装，直接通过包管理器一键启动：

```bash
# npm (官方推荐)
npm create @qingmeitks

# pnpm
pnpm create @qingmeitks

# yarn
yarn create @qingmeitks

# bun
bun create @qingmeitks
```

### 命令行参数与非交互模式

支持直接通过参数快速创建项目（使用 `npm create` 时需在参数前加 `--`）：

```bash
create-qingmei [project-name] [options]

# 示例
create-qingmei my-app -t express-ts -p pnpm -y
npm create @qingmeitks -- my-api -f nestjs -p npm -y --no-git --install
```

| 参数 | 说明 |
| :--- | :--- |
| `-f, --framework <name>` | 指定后端框架（`nestjs`、`express`、`koa`、`fastify`、`hono`） |
| `-l, --lang <lang>` | 指定开发语言（`ts`、`js`） |
| `-t, --template <name>` | 模板简写（`<framework>-<lang>`，如 `express-ts`） |
| `-p, --pm <name>` | 指定包管理器（`pnpm`、`npm`、`yarn`、`bun`） |
| `-y, --yes` | 跳过交互确认，使用默认值 |
| `--overwrite` | 目标目录非空时直接清空并继续 |
| `--no-git` | 跳过 `git init` 初始化 |
| `--install` | 创建完成后自动安装依赖 |
| `--offline, --builtin` | 强制使用内置模板（跳过官方 CLI 调用） |
| `-h, --help` | 显示帮助信息 |
| `-v, --version` | 显示当前版本号 |

---

## 📋 交互流程 (5 步指引)

```text
@qingmeitks/create v0.1.3

? Select a framework › - Use arrow-keys. Return to submit.
❯   NestJS     Enterprise-grade progressive Node.js framework (TypeScript-first)
    Express    Minimalist, flexible, classic web framework
    Koa        Next-generation onion-middleware framework
    Fastify    High-performance, low-overhead modern web framework
    Hono       Ultrafast, multi-runtime support (Node.js / Bun / Deno)

? Project name › nestjs-project

? Select language › (NestJS 仅支持 TypeScript，会自动跳过)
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

## 📦 内置模板清单

| 框架 | TypeScript 模板 | JavaScript (ESM) 模板 | 来源定位 | 特性说明 |
| :--- | :--- | :--- | :--- | :--- |
| **NestJS** | `templates/template-nestjs-ts` | - | 官方 `@nestjs/cli` 1:1 同步 | 原生 ESM + Vitest + Oxlint + TS 6.x |
| **Hono** | `templates/template-hono-ts` | `templates/template-hono-js` | TS: 官方 `create-hono` 1:1 / JS: 精选 | NodeNext + TS 7.x / 现代 ESM |
| **Express** | `templates/template-express-ts` | `templates/template-express-js` | 青袂精选极简模板 | Express 5 + `tsx`/`tsup` + `typecheck` + 优雅停机 |
| **Koa** | `templates/template-koa-ts` | `templates/template-koa-js` | 青袂精选极简模板 | Koa 3 + `@koa/bodyparser` + `@koa/router` + 优雅停机 |
| **Fastify** | `templates/template-fastify-ts` | `templates/template-fastify-js` | 青袂精选极简模板 | Fastify 5 + `@fastify/cors` + `typecheck` + 优雅停机 |

Express、Koa、Fastify 与 Hono (JS) 模板预置了健康检查端点（`GET /health`）与优雅停机（`SIGINT`/`SIGTERM`）。NestJS 与 Hono (TS) 默认在线调用官方 CLI，在网络不可用或传入 `--offline` 时自动回退至同步的内置模板。

---

## 💻 开发者指南

### 本地开发与构建

```bash
# 安装开发依赖
npm install

# 监听模式开发
npm run dev

# 类型检查
npm run typecheck

# 生产构建
npm run build

# 运行构建 + 单元测试 + CLI 端到端测试
npm test

# 运行 9 套模板真实冒烟测试（install + typecheck + build + HTTP 启动探测）
npm run test:templates
```

### 官方模板自动化同步与维护

```bash
# 1. 自动探测并升级本地蓝图依赖（Express/Koa/Fastify 等）
npm run sync:blueprints

# 2. 全量模板自动化同步（自动探测升级 + 官方 CLI 抓取 + 分发复制 + 全量单测验证）
npm run sync:templates
```

### 全局调试软链接

```bash
npm link
create-qingmei
```

---

## 📐 架构设计文档

详见 [DESIGN_ZH.md](./DESIGN_ZH.md) (或 [DESIGN.md](./DESIGN.md))。

---

## 📄 更新日志

详见 [CHANGELOG_ZH.md](./CHANGELOG_ZH.md) (或 [CHANGELOG.md](./CHANGELOG.md))。

---

## 🤝 贡献指南

详见 [CONTRIBUTING_ZH.md](./CONTRIBUTING_ZH.md) (或 [CONTRIBUTING.md](./CONTRIBUTING.md))。

---

## 📄 开源协议

[MIT License](LICENSE) © 2026 qingmeitks
