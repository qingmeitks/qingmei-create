# 更新日志 (Changelog)

[English](./CHANGELOG.md) | **简体中文**

本项目的所有重大变更都将记录在此文件中。

本项目遵循 [Semantic Versioning (语义化版本 2.0.0)](https://semver.org/lang/zh-CN/) 规范。

---

## [0.1.1] - 2026-09-03

### 🔔 更新提示机制重构

- **可靠的版本检测**：将原有启动阻塞式单源检测，重构为**缓存 + 后台 worker** 模式。
  - 启动时同步读取本地缓存文件（`~/.cache/qingmeitks_create/update-check.json`），零网络请求、零延迟。
  - 每次运行后派生一个游离后台子进程（`update-worker.js`）静默刷新缓存，子进程自行退出，不阻塞主进程。
  - 同时并发查询 `registry.npmjs.org` 与 `registry.npmmirror.com`，通过 `Promise.any` 取最先成功响应的结果，显著提升国内网络环境下的成功率。
  - 缓存有效期 24 小时，缓存过期或缺失时静默跳过提示。
- **始终可见**：更新通知现已移至输出顶部，在交互问答开始前展示，即使用户立即按 Ctrl+C 也能看到。
- **方框通知**：更新提示以边框样式渲染：
  ```
  ╭────────────────────────────────────╮
  │  Update available! 0.1.0 → 0.1.1   │
  │  Run: npm i -g @qingmeitks/create  │
  ╰────────────────────────────────────╯
  ```

---

## [0.1.0] - 2026-09-01

### ✨ 首次发布 (Initial Release)

- **核心脚手架功能**：
  - 采用现代极简单行标头（`@qingmeitks/create v0.1.0`）与全英文交互问答流程。
  - 实现纯 5 步交互式流程：选择框架 -> 输入项目名称 -> 选择语言 -> 选择包管理器/运行时 -> 确认创建。
  - 优雅无边框 Project Summary 缩进列表展现，视觉精炼无噪音。
  - 采用内置模板模式（Bundled Templates），秒级（< 0.05s）本地文件生成，零网络延迟与离线可用。
  - 支持目标目录冲突检测与非空清空二次确认。
  - 自动将 `_gitignore` 转换为 `.gitignore`，避免 npm 发包过滤机制影响。
  - 动态重写生成的 `package.json` 中的 `name` 字段与版本号。
- **安全自适应 Git 初始化**：
  - 项目创建后自动执行 `git init`，并初始化 `main` 主分支。
  - 具备智能嵌套环境探测，若已处于上层 Git 工作区内则自动跳过，杜绝子目录 Submodule 污染。
- **启动即时版本检测**：
  - 启动阶段自动异步检测 npm 官方源最新版本（1.2s 超时熔断保护，内网与离线环境静默跳过）。
  - 若检测到旧版本，在问答开始前置顶提示全局更新命令。
- **开箱即用 9 套后端工程模板**：
  - `NestJS + TypeScript`：100% 严格对齐官方 `@nestjs/cli` 原装输出（NestJS 12 原生 ESM、Vitest 测试套件、Oxlint 代码规范、TS 6.x）。
  - `Hono + TypeScript`：100% 严格对齐官方 `create-hono` 原装输出（NodeNext 跨运行时架构、TS 7.x）。
  - `Hono + JavaScript`：原生 ESM 跨运行时服务。
  - `Fastify + TypeScript`：Fastify 5 高性能架构、`@fastify/cors`、`tsx` 热重载与 `tsup` 生产编译。
  - `Fastify + JavaScript`：Fastify 5 原生 ESM 极速服务。
  - `Express + TypeScript`：Express 5 生产标准版，预置 `tsx` 实时热更与 TypeScript 类型定义。
  - `Express + JavaScript`：Express 5 基于 Native ESM 与 Node.js 内置 `--watch`。
  - `Koa + TypeScript`：Koa 3 集成 `@koa/router` 与洋葱模型统一错误处理中间件。
  - `Koa + JavaScript`：Koa 3 原生 ESM 极简服务。
- **官方同源模板自动化同步与蓝图工具流**：
  - 新增 `npm run sync:blueprints` 自动探测并升级本地蓝图核心依赖版本。
  - 新增 `npm run sync:templates` 自动执行 NestJS / Hono 官方 CLI 抓取与全量 9 套模板同步。
  - 建立 `scripts/templates/` 蓝图文件资产库，彻底消除脚本内字符串硬编码。
- **包管理器与运行时适配**：
  - 全面支持 `pnpm`、`npm`、`yarn`、`bun`、`deno`。
  - 依据所选包管理器自动生成高亮开发与构建命令指引。
- **命令与二进制隔离**：
  - 包名正式确立为 `@qingmeitks/create`。
  - 二进制命令声明为 `create-qingmei`，与全局 `@qingmeitks/cli` 彻底物理隔离，零命令冲突。
