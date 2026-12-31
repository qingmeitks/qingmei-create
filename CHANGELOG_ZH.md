# 更新日志 (Changelog)

[English](./CHANGELOG.md) | **简体中文**

本项目的所有重大变更都将记录在此文件中。

本项目遵循 [Semantic Versioning (语义化版本 2.0.0)](https://semver.org/lang/zh-CN/) 规范。

---

## [0.1.3] - 2027-01-01

### ✨ 新特性

- **确认提示默认操作引导**：为所有交互式 `confirm` 确认提示（项目创建确认、立即安装依赖确认、官方 CLI 失败回退内置模板确认）增加明确的默认操作提示（`(Y/n) - Default: Yes (Enter)` / `(y/N) - Default: No (Enter)`），提交后自动隐藏。

### 📦 打包、测试与 CI/CD

- **精简 npm 发布包体积**：从 `package.json` 的 `"files"` 字段移除 `CHANGELOG*`、`CONTRIBUTING*` 及冗余的 `LICENSE` 条目，避免将非必要文档打入 npm 发布包。
- **Node 18 ESM 单测兼容与 CI 升级**：修复 `tests/unit.test.mjs` 在 Node 18 下的 ESM 模块兼容性，补充 `prompts` 确认提示单元测试（共 24 项），关闭 CI 矩阵 `fail-fast` 并将 GitHub Actions 升级至 v6。

---

## [0.1.2] - 2026-12-31

### ✨ 新特性

- **官方优先 + 离线回退机制**：`nestjs-ts` 与 `hono-ts` 默认在线调用官方 CLI（`@nestjs/cli` / `create-hono`）保证实时一致，失败或断网时支持自动/交互回退至同步内置模板并清理半成品；也可传入 `--offline` / `--builtin` 强制使用内置模板秒级创建。
- **命令行参数与非交互模式**：新增零依赖参数解析模块（`src/cli.ts`），支持 `[project-name]`、`-f/--framework`、`-l/--lang`、`-t/--template`、`-p/--pm`、`-y/--yes`、`--overwrite`、`--no-git`、`--install`、`--offline/--builtin`、`-h/--help`、`-v/--version`。
- **可选跳过 Git 与依赖安装**：支持 `--no-git`、`--install` 以及创建完成后的交互式依赖安装确认。
- **智能更新提示命令**：根据当前包管理器（`npm`/`pnpm`/`yarn`/`bun`）及调用方式（全局安装 vs 临时执行 `<pm> create @qingmeitks@latest`）自动生成对应的升级命令。
- **双语架构设计文档**：拆分为英文版 `DESIGN.md` 与中文版 `DESIGN_ZH.md`，全面同步当前架构并在双语 README 中添加入口链接。

### 🐛 修复与加固

- **目录安全清空**：`emptyDir()` 延迟至最终确认及模板校验通过后执行；目录冲突默认项改为 `Cancel`，并新增 `Ignore files and continue` 选项。
- **路径与包名规范化**：兼容 `.` / `./`、多级路径、scoped 包名（`@org/pkg`）与末尾正反斜杠；若目标路径已存在且为普通文件则明确拒绝。
- **NestJS 与运行时修复**：修复 `bun` 下 NestJS 启动命令（`bun run start:dev`），适配 `@nestjs/cli@12.1.0` 新增非交互参数（`--no-observe`、`--no-interactive`），并移除尚不稳定的 `deno` 选项。
- **构建期注入版本号**：通过 `tsup` 的 `define` 自动从 `package.json` 注入包名与版本号，消除硬编码。
- **更新检测加固**：按 SemVer 2.0.0 规则支持预发布版本比较，新增 6 小时后台刷新冷却期、`CI` / `NO_UPDATE_NOTIFIER` 静默开关、`XDG_CACHE_HOME` / Windows `LOCALAPPDATA` 缓存路径与原子写入缓存。
- **防嵌套 `.git`**：`copyDir()` 显式跳过 `.git` 目录，并移除 `template-nestjs-ts` 内残留的未跟踪 `.git`。

### 📦 模板、测试与 CI/CD

- **9 套模板全量同步至最新稳定版**：
  - `template-nestjs-ts` 同步至 `@nestjs/cli@12.1.0`（`--skip-git`、`--no-observe`、`--skip-skills`、`--no-interactive`）；`template-hono-ts` 同步至 `create-hono@0.20.0`（移除 `pnpm-workspace.yaml` 并补充 `private: true`）。
  - 7 套精选蓝图（`express`、`koa`、`fastify`、`hono-js`）升级至最新稳定版，包括 `hono@5`、`@koa/bodyparser@6`、`@koa/router@16`、`tsup@9`、`typescript@7`、`express@5.3.0`、`koa@3.3.1`、`fastify@5.12.10`。
  - 移除 Koa TS 中已弃用的 `@types/koa__router` 空包；为 Express/Koa/Fastify TS 补充 `typecheck` 脚本；为 7 套精选模板补充 `SIGINT`/`SIGTERM` 优雅停机。
- **测试与工程自动化**：
  - 新增零依赖 `node:test` 单元测试套件（`tests/unit.test.mjs`，22 项测试）。
  - 重写 `scripts/test-scaffold.mjs` 为基于 `dist/index.js` 的真实 CLI E2E 测试。
  - 新增模板真实冒烟测试脚本 `npm run test:templates`（安装、类型检查、构建、HTTP 探测与优雅退出）。
  - 升级 `scripts/update-blueprints.mjs` 为并发 `fetch()` + SemVer 主版本锁定（支持 `--major`），加固 `scripts/sync-templates.mjs` 错误退出与跨平台执行。
  - `.github/workflows/ci.yml` 对齐 `npm ci`（`typecheck`、`build`、`test:unit`、`test:e2e`、`npm pack --dry-run`），修复 `close-pr.yml` 换行转义，新增每周定时漂移检测与自动 PR 工作流 `.github/workflows/sync-templates.yml`。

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
