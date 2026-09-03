# @qingmeitks/create

[English](./README.md) | **简体中文**

> 轻量、极速的聚合后端项目脚手架，一键创建 NestJS、Express、Koa、Fastify、Hono 后端工程。

---

## ✨ 特性

- ⚡ **秒级创建**：内置模板，无需网络拉取，毫秒级快速生成项目。
- 🎯 **纯 5 步交互**：清晰优雅的终端问答引导，即用即走。
- 📦 **主流后端框架聚合**：内置 NestJS、Express、Koa、Fastify、Hono。
- 🔷 **双语言支持**：全面支持 TypeScript 与 JavaScript (ESM)。
- 🛠️ **多运行时与包管理器**：无缝适配 `pnpm`、`npm`、`yarn`、`bun`、`deno`。
- 🔄 **智能更新提示**：本地缓存 + 后台 worker 模式，零启动延迟，始终置顶显示。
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

# deno
deno run -A npm:@qingmeitks/create
```

---

## 📋 交互流程 (5 步指引)

```text
┌────────────────────────────────────────────────────────┐
│   🌱 青袂后端项目脚手架 @qingmeitks/create v0.1.0        │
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

Project Summary:
  • 目标框架:      NestJS
  • 项目名称:      nestjs-project
  • 开发语言:      TypeScript
  • 包管理器:      pnpm
  • 目标路径:      /path/to/nestjs-project

? Ready to scaffold project? (Y/n)
```

---

## 📦 内置模板清单

| 框架        | TypeScript 模板                 | JavaScript (ESM) 模板           | 特性说明                                                           |
| :---------- | :------------------------------ | :------------------------------ | :----------------------------------------------------------------- |
| **NestJS**  | `templates/template-nestjs-ts`  | -                               | 官方 `@nestjs/cli` 1:1 对齐（原生 ESM + Vitest + Oxlint + TS 6.x） |
| **Hono**    | `templates/template-hono-ts`    | `templates/template-hono-js`    | 官方 `create-hono` 1:1 对齐（NodeNext + TS 7.x + 跨运行时）        |
| **Express** | `templates/template-express-ts` | `templates/template-express-js` | Express 5 生产版，集成 `tsx` 实时热更 / 原生 Node `--watch`        |
| **Koa**     | `templates/template-koa-ts`     | `templates/template-koa-js`     | Koa 3 经典洋葱圈模型，集成 `@koa/router` 与统一错误中间件          |
| **Fastify** | `templates/template-fastify-ts` | `templates/template-fastify-js` | Fastify 5 高性能架构、`@fastify/cors` 与原生日志预置               |

每个模板均预置了标准的健康检查端点（`GET /health`）以及经过优化的开发与构建脚本。

---

## 💻 开发者指南

### 本地开发与构建

```bash
# 安装开发依赖
npm install

# 监听模式开发
npm run dev

# 生产构建
npm run build

# 运行 9 套模板脚手架端到端自动化测试
npm test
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

## 📄 更新日志

详见 [CHANGELOG_ZH.md](./CHANGELOG_ZH.md) (或 [CHANGELOG.md](./CHANGELOG.md))。

---

## 🤝 贡献指南

详见 [CONTRIBUTING_ZH.md](./CONTRIBUTING_ZH.md) (或 [CONTRIBUTING.md](./CONTRIBUTING.md))。

---

## 📄 开源协议

[MIT License](LICENSE) © 2026 qingmeitks
