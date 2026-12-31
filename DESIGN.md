# @qingmeitks/create 架构设计文档 (Design Document)

> **版本**：v0.1.1  
> **定位**：轻量、极速的聚合后端项目脚手架  
> **包名**：`@qingmeitks/create`  
> **推荐命令**：`npm create @qingmeitks` / `pnpm create @qingmeitks` / `bun create @qingmeitks`  
> **二进制命令**：`create-qingmei`

---

## 1. 核心设计理念与技术规范

本项目按照工业级标准构建，具备以下核心特性：

1. **官方优先与离线兜底 (Official-First + Built-in Fallback)**：
   - 对具备独立现代官方脚手架的模板（`nestjs-ts`、`hono-ts`）默认在线调用官方 CLI，确保实时一致；当网络受限、官方 CLI 失败或用户显式传入 `--offline` / `--builtin` 时，回退至同步维护的内置模板，兼顾一致性与离线可用性；其余 7 套直接采用精选内置模板（毫秒级创建）。
2. **极简轻量 (Minimalist & Zero Bloat)**：
   - 核心仅依赖 `kolorist`（轻量着色）与 `prompts`（交互式终端），零冗余重度依赖，构建后单文件体积 < 100KB。
3. **用户端更新机制与缓存 + 后台 Worker 检测 (Non-blocking Update Notifier)**：
   - **非全局安装用户**（使用 `npm create @qingmeitks`）：npm 会在临时沙箱中自动拉取 npm 最新版本，模板更新完全无感；
   - **全局安装用户**（使用全局 `create-qingmei` 命令）：启动时同步读取本地缓存（24 小时 TTL，零网络阻塞），若存在新版本则在顶部以圆角卡片提示；随后仅在距上次检查超过 6 小时冷却期时异步拉起独立后台 Worker（`update-worker.ts`）静默刷新缓存，并支持通过 `CI` 或 `NO_UPDATE_NOTIFIER` 环境变量关闭。
4. **统一命名空间与零命令冲突 (Brand Consistency & No Conflict)**：
   - 归属于 `@qingmeitks` 官方组织命名空间，与团队已有的 `@qingmeitks/cli` 协同一致；
   - 脚手架二进制命名为主命令 `create-qingmei`，与 `@qingmeitks/cli` 的 `qingmei` 二进制完全物理隔离，绝不产生命令冲突。

---

## 2. 命令规范与生态映射机制

### 2.1 用户端标准调用方式

各大主流包管理器均原生支持 `@scope` 别名映射：

```bash
# npm (官方推荐，即用即走)
npm create @qingmeitks

# pnpm
pnpm create @qingmeitks

# yarn
yarn create @qingmeitks

# bun
bun create @qingmeitks
```

### 2.2 二进制字段声明

```json
{
  "name": "@qingmeitks/create",
  "bin": {
    "create-qingmei": "./dist/index.js"
  }
}
```

- 当全局安装时，用户可使用 `create-qingmei` 直接调起脚手架。
- 当使用 `npm create @qingmeitks` 时，npm 自动寻找并执行 bin `create-qingmei` 或 `@qingmeitks/create`。

### 2.3 npm 底层映射原理解析

```mermaid
flowchart LR
    A["用户执行: npm create @qingmeitks"] --> B["npm 自动映射为: npx @qingmeitks/create"]
    B --> C["从 npm registry 获取最新 @qingmeitks/create 包"]
    C --> D["在隔离沙箱中执行 bin: create-qingmei"]
    D --> E["启动即时版本检测、5 步交互问答与本地模板拷贝"]
```

---

## 3. 终端启动界面与 5 步交互式流程设计规范

### 3.1 启动标题与新版本提示效果

脚手架启动时输出简洁单行标题；若本地缓存中存在新版本（且未设置 `CI` / `NO_UPDATE_NOTIFIER`），**直接在问答开始前置顶显示圆角提示框**：

```text
@qingmeitks/create v0.1.1

╭──────────────────────────────────╮
│  Update available! 0.1.1 → 0.2.0 │
│  Run: npm i -g @qingmeitks/create│
╰──────────────────────────────────╯
```

---

### 3.2 5 步交互流程 (Interactive 5 Steps)

```mermaid
flowchart TD
    Start([启动脚手架]) --> CheckVer[读取更新缓存 & 必要时拉起后台 Worker]
    CheckVer --> Step1[第一步: 选择后端框架]
    Step1 --> Step2[第二步: 输入项目名称]
    Step2 --> CheckDir{目标目录是否非空?}
    CheckDir -- 是 --> ConfirmOverwrite[默认 Cancel / 清空目录 / 忽略现有文件]
    ConfirmOverwrite -- Cancel --> Abort([退出流程])
    ConfirmOverwrite -- 清空或忽略 --> Step3[第三步: 选择开发语言]
    CheckDir -- 否 --> Step3
    Step3 --> Step4[第四步: 选择包管理器/运行时]
    Step4 --> Step5[第五步: 确认创建清单]
    Step5 -- 确认 Y --> Exec[校验模板 -> 按需清空 -> 拷贝模板 & 改写 package.json]
    Step5 -- 取消 n --> Abort
    Exec --> Done([输出启动引导命令])
```

#### [1/5] 选择后端框架 (Select Framework)
提供 5 款主流的 Node.js / Runtime 后端框架，带有色彩高亮与简明描述：
- 🟢 **NestJS**：企业级渐进式 Node.js 架构（TypeScript 优先）
- 🟡 **Express**：极简、灵活、生态最繁荣的经典框架
- 🔵 **Koa**：基于 async/await 的洋葱圈模型框架
- 🔴 **Fastify**：高性能、低开销的现代化 Web 框架
- 🟠 **Hono**：超快、跨运行时支持（Node.js / Bun / Deno）

#### [2/5] 项目名称 (Project Name)
- **动态默认值**：依据第一步所选框架，自动提供默认值（例如选 NestJS 则默认为 `nestjs-project`，选 Express 则默认为 `express-project`）。
- **校验逻辑**：
  - 支持相对路径、绝对路径、`.`（当前目录）及 scoped 包名（如 `@org/api`）；
  - 通过 `resolvePackageName` 自动推导并清洗符合 npm 规范的 package name（`.` 或多级路径取目录名，非法字符替换为 `-`，兜底使用框架默认名）；
  - 若目标路径已存在且为普通文件，校验直接拒绝并提示错误；
  - 若目标目录非空，提供 `Cancel`（默认安全项）、`Empty directory and continue`、`Ignore files and continue` 三个选项；选择清空仅记录 `shouldEmptyDir` 标志，**延迟至第 5 步最终确认且模板校验通过后再实际执行**。

#### [3/5] 开发语言 (Select Language)
- **TypeScript**（推荐，预配置 tsconfig 与热更新）
- **JavaScript**（原生 ESM 模式）
- 单语言框架（如仅支持 TypeScript 的 NestJS）会自动跳过此步骤。

#### [4/5] 包管理器 / 运行时 (Select Package Manager / Runtime)
- **pnpm**
- **npm**
- **yarn**
- **bun**

#### [5/5] 确认创建 (Confirm Creation)
在终端展示用户的全部选择（若选择了清空非空目录，会额外打印红色 `Target Action` 警告行）：
```text
Project Summary:
  • Framework:        NestJS
  • Package Name:     nestjs-project
  • Language:         TypeScript
  • Package Manager:  pnpm
  • Target Path:      /path/to/nestjs-project

? Ready to scaffold project? (Y/n)
```

---

## 4. 模板库工程架构 (`templates/`)

共提供 **9 套开箱即用标准模板**：

```
templates/
├── template-nestjs-ts/       # NestJS + TypeScript (包含 Module / Controller / Service)
├── template-express-ts/      # Express + TypeScript (预置 tsx 实时热重载)
├── template-express-js/      # Express + ESM JavaScript
├── template-koa-ts/          # Koa + TypeScript (集成 @koa/router 与统一错误中间件)
├── template-koa-js/          # Koa + ESM JavaScript
├── template-fastify-ts/      # Fastify + TypeScript (预置 tsx 实时热更与插件注册)
├── template-fastify-js/      # Fastify + ESM JavaScript
├── template-hono-ts/         # Hono + TypeScript (集成 @hono/node-server，适配 Bun/Deno)
└── template-hono-js/         # Hono + ESM JavaScript
```

### 4.1 模板关键处理机制

1. **`_gitignore` 文件自动转名**：
   - npm 发布机制会自动将 `.gitignore` 过滤或重命名为 `.npmignore`。
   - 脚手架模板中一律存储为 `_gitignore`，在文件复制至目标项目目录时，自动重命名为 `.gitignore`。
2. **`package.json` 动态覆写**：
   - 提取目标模板的 `package.json`；
   - 动态修改 `name` 为解析后的合法包名；
   - 重置 `version` 为 `0.1.0`。

---

## 5. 项目源码目录与核心模块划分

```
qingmei-create/
├── package.json              # 脚手架包元数据 (包名 @qingmeitks/create, bin: create-qingmei)
├── tsconfig.json             # TypeScript 构建配置
├── tsup.config.ts            # tsup 打包配置 (主入口注入 shebang 与 package.json 元数据，独立构建 worker)
├── README.md                 # 脚手架说明文档
├── DESIGN.md                 # 本设计规范文档
├── src/
│   ├── index.ts              # CLI 主入口 (读取缓存并拉起 worker、串联问答、官方优先路由与模板拷贝)
│   ├── cli.ts                # 零依赖命令行参数解析与帮助输出 (--offline/--no-git/--install 等)
│   ├── official.ts           # 官方 CLI 代理模块 (nestjs-ts / hono-ts 在线调用与参数映射)
│   ├── checkUpdate.ts        # 更新缓存读取、SemVer 比较、冷却期判断与 worker 调度模块
│   ├── update-worker.ts      # 独立后台更新检测进程 (双源竞速、5s 超时、原子写缓存)
│   ├── types.ts              # 核心数据结构接口定义
│   ├── config.ts             # 框架列表、颜色定义、默认值与包管理器映射表
│   ├── prompts.ts            # 交互式问答封装、目录/文件冲突检测与回退确认
│   └── utils.ts              # 路径与包名规范化、目录检测/清空、递归拷贝、git 初始化、依赖安装
└── templates/                # 9 套开箱即用后端工程模板
```

---

## 6. 生成后启动指引矩阵

创建完成后，脚手架会根据第四步选择的包管理器输出高亮启动指引：

| 包管理器 | 依赖安装命令 | 开发启动命令 (默认) | 开发启动命令 (NestJS) |
| :--- | :--- | :--- | :--- |
| **pnpm** | `pnpm install` | `pnpm run dev` | `pnpm run start:dev` |
| **npm** | `npm install` | `npm run dev` | `npm run start:dev` |
| **yarn** | `yarn install` | `yarn dev` | `yarn start:dev` |
| **bun** | `bun install` | `bun dev` | `bun run start:dev` |

---

## 7. 异常处理与边界防御

1. **非阻塞更新检测与静默开关**：
   - 启动时仅同步读取本地缓存（兼容 `XDG_CACHE_HOME` 与 Windows `LOCALAPPDATA`），零网络等待；
   - 后台 Worker 通过 `Promise.any` 并发请求 npmjs / npmmirror（5 秒超时，首个响应后立即 `abort` 其余请求），并通过临时文件 + `renameSync` 原子写入缓存；
   - 距上次检查不足 6 小时冷却期时跳过拉起 Worker；设置 `CI` 或 `NO_UPDATE_NOTIFIER`（非 `0` / `false`）时完全跳过检测与提示。
2. **用户强制退出 (Ctrl + C)**：
   - 捕获 `prompts` 的取消信号，友好输出 `✖ Operation cancelled` 并以状态码 0 退出。
3. **非法路径、文件冲突与安全清空**：
   - 校验目标路径若已存在且为普通文件则直接拒绝；
   - 非空目录默认选中 `Cancel`，清空操作延迟到最终确认及模板校验通过后执行，避免中途取消造成数据丢失。

---

## 8. 模板更新与维护工作流

```mermaid
flowchart LR
    A[修改 templates/ 某个模板代码] --> B[本地运行验证]
    B --> C[升级 package.json 版本号 patch]
    C --> D[执行 pnpm run build 打包]
    D --> E[执行 npm publish --access public]
    E --> F[全网用户即时生效，全局安装用户启动时直接看到升级提示]
```
