# @qingmei/create

[English](./README.md) | **简体中文**

> 轻量、极速的聚合后端项目脚手架，一键创建 NestJS、Express、Koa、Fastify、Hono 后端工程。

---

## ✨ 特性

- ⚡ **秒级创建**：内置模板，无需网络拉取，毫秒级快速生成项目。
- 🎯 **纯 5 步交互**：清晰优雅的终端问答引导，即用即走。
- 📦 **主流后端框架聚合**：内置 NestJS、Express、Koa、Fastify、Hono。
- 🔷 **双语言支持**：全面支持 TypeScript 与 JavaScript (ESM)。
- 🛠️ **多运行时与包管理器**：无缝适配 `pnpm`、`npm`、`yarn`、`bun`、`deno`。
- 🔄 **启动即时版本检测**：启动时自动检测最新版本，落后时友好提示升级命令。
- 🛡️ **命令安全隔离**：二进制注册为 `create-qingmei`，与全局 `@qingmei/cli` 零冲突。

---

## 🚀 快速开始

无需全局安装，直接通过包管理器一键启动：

```bash
# npm (官方推荐)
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

## 📋 交互流程 (5 步指引)

```text
┌────────────────────────────────────────────────────────┐
│   🌱 青袂后端项目脚手架 @qingmei/create v0.1.0          │
│   轻量、极速的 Node.js / Runtime 后端脚手架生成器        │
└────────────────────────────────────────────────────────┘

[1/5] 选择后端框架 (Select a framework)
  ❯ NestJS   (企业级渐进式 Node.js 架构)
    Express  (极简、灵活的经典框架)
    Koa      (基于 async/await 的洋葱圈模型框架)
    Fastify  (高性能、低开销的现代化 Web 框架)
    Hono     (超快、跨运行时支持 Node/Bun/Deno)

[2/5] 项目名称 (Project name)
  ? 请输入项目名称: (默认: nestjs-project)

[3/5] 选择开发语言 (Select language)
  ❯ TypeScript (推荐)
    JavaScript

[4/5] 选择包管理器 / 运行时 (Select package manager / runtime)
  ❯ pnpm
    npm
    yarn
    bun
    deno

[5/5] 确认创建 (Confirm Creation)
  ┌───────────────────────── 创建清单 ─────────────────────────┐
  │  • 目标框架:  NestJS                                      │
  │  • 项目名称:  nestjs-project                              │
  │  • 开发语言:  TypeScript                                  │
  │  • 包管理器:  pnpm                                        │
  │  • 生成路径:  /path/to/nestjs-project                     │
  └───────────────────────────────────────────────────────────┘
  ? 确认创建项目? (Y/n)
```

---

## 📦 内置模板清单

| 框架 | TypeScript 模板 | JavaScript (ESM) 模板 | 特性说明 |
| :--- | :--- | :--- | :--- |
| **NestJS** | `templates/template-nestjs-ts` | - | 模块化结构、Controller / Service、Health Check |
| **Express** | `templates/template-express-ts` | `templates/template-express-js` | 集成 `tsx` 实时热更 / 原生 Node `--watch` |
| **Koa** | `templates/template-koa-ts` | `templates/template-koa-js` | 集成 `@koa/router` 与洋葱模型统一错误中间件 |
| **Fastify** | `templates/template-fastify-ts` | `templates/template-fastify-js` | 高性能路由、`@fastify/cors` 预置 |
| **Hono** | `templates/template-hono-ts` | `templates/template-hono-js` | `@hono/node-server`，适配 Node/Bun/Deno 跨运行时 |

每个模板均预置了标准的健康检查端点（`GET /health`）以及经过优化的开发与构建脚本。

---

## 💻 开发者指南

### 本地开发与构建

```bash
# 安装开发依赖
pnpm install

# 监听模式开发
pnpm run dev

# 生产构建
pnpm run build

# 本地运行测试
node dist/index.js
```

### 全局调试软链接

```bash
pnpm link --global
create-qingmei
```

---

## 📄 更新日志

详见 [CHANGELOG_ZH.md](./CHANGELOG_ZH.md) (或 [CHANGELOG.md](./CHANGELOG.md))。

---

## 🤝 贡献指南

详见 [CONTRIBUTING_ZH.md](./CONTRIBUTING_ZH.md) (或 [CONTRIBUTING.md](./CONTRIBUTING.md))。

---

## 📄 开源协议

[MIT License](LICENSE) © 2026 qingmeitks
