# 更新日志 (Changelog)

[English](./CHANGELOG.md) | **简体中文**

本项目的所有重大变更都将记录在此文件中。

本项目遵循 [Semantic Versioning (语义化版本 2.0.0)](https://semver.org/lang/zh-CN/) 规范。

---

## [0.1.0] - 2026-08-30

### ✨ 首次发布 (Initial Release)

- **核心脚手架功能**：
  - 实现纯 5 步交互式问答流程：选择框架 -> 输入项目名称 -> 选择语言 -> 选择包管理器/运行时 -> 确认创建。
  - 采用内置模板模式（Bundled Templates），实现秒级（< 0.05s）本地文件生成与环境隔离。
  - 支持目标目录冲突检测与非空清空二次确认。
  - 自动将 `_gitignore` 转换为 `.gitignore`，避免 npm 发包过滤机制影响。
  - 动态重写生成的 `package.json` 中的 `name` 字段与版本号。
- **启动即时版本检测**：
  - 启动阶段自动异步检测 npm 官方源最新版本（1.2s 超时熔断保护，内网与离线环境静默跳过）。
  - 若检测到旧版本，在问答开始前置顶提示全局更新命令。
- **开箱即用模板库**：
  - `NestJS + TypeScript`：包含 Module、Controller、Service 与 Health Check。
  - `Express + TypeScript`：预置 `tsx` 实时热更与 TS 类型定义。
  - `Express + JavaScript`：基于 Native ESM 与 Node.js 内置 `--watch`。
  - `Koa + TypeScript`：集成 `@koa/router` 与洋葱模型统一错误处理中间件。
  - `Koa + JavaScript`：Koa ESM 极简服务。
  - `Fastify + TypeScript`：高性能 Fastify + `@fastify/cors` + `tsx`。
  - `Fastify + JavaScript`：Fastify ESM 极速服务。
  - `Hono + TypeScript`：基于 `@hono/node-server`，适配 Node/Bun/Deno 跨运行时。
  - `Hono + JavaScript`：Hono ESM 跨运行时服务。
- **官方同源模板自动化同步与蓝图工具流**：
  - 新增 `npm run sync:blueprints` 自动探测并升级本地蓝图核心依赖版本。
  - 新增 `npm run sync:templates` 自动执行 NestJS / Hono 官方 CLI 抓取与全量 9 套模板同步。
  - 建立 `scripts/templates/` 蓝图文件资产库，彻底消除脚本内字符串硬编码。
  - 全套模板严格 100% 对齐官方 CLI 最新规范（NestJS 12 原生 ESM/Vitest/Oxlint，Hono 4 TS 7.x，Fastify 5，Express 5，Koa 3）。
- **包管理器与运行时适配**：
  - 全面支持 `pnpm`、`npm`、`yarn`、`bun`、`deno`。
  - 依据所选包管理器自动生成高亮开发与构建命令指引。
- **命令与二进制隔离**：
  - 二进制命令声明为 `create-qingmei`，与全局 `@qingmeitks/cli` 彻底隔离，零命令冲突。
