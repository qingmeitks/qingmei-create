# @qingmeitks/create 架构设计文档 (Design Document)

> **版本**：v0.1.0  
> **定位**：轻量、极速的聚合后端项目脚手架  
> **包名**：`@qingmeitks/create`  
> **推荐命令**：`npm create @qingmeitks` / `pnpm create @qingmeitks` / `bun create @qingmeitks`  
> **二进制命令**：`create-qingmei`

---

## 1. 核心设计理念与技术规范

本项目按照工业级标准构建，具备以下核心特性：

1. **秒级创建 (Zero-Latency Scaffolding)**：
   - 采用 **内置模板模式 (Bundled Templates)**，无需在创建时联网从 Git 仓库拉取，耗时小于 0.05 秒，天然支持离线与内网隔离环境。
2. **极简轻量 (Minimalist & Zero Bloat)**：
   - 核心仅依赖 `kolorist`（轻量着色）与 `prompts`（交互式终端），零冗余重度依赖，构建后单文件体积 < 100KB。
3. **用户端更新机制与启动即时版本检测 (Instant Version Check On Startup)**：
   - **非全局安装用户**（使用 `npm create @qingmeitks`）：npm 会在临时沙箱中自动拉取 npm 最新版本，模板更新完全无感；
   - **全局安装用户**（使用全局 `create-qingmei` 命令）：脚手架**在启动的第一时间（Banner 区域）直接检测并高亮提示新版本信息**，引导用户更新全局包。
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

# deno
deno run -A npm:@qingmeitks/create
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

### 3.1 启动 Banner 与新版本即时提示效果

脚手架在启动时，会率先展示欢迎标头；若检测到本地版本落后于 npm registry 最新版，**直接在问答开始前置顶显示醒目提示**：

```text
┌────────────────────────────────────────────────────────┐
│   🌱 青袂后端项目脚手架 @qingmeitks/create v0.1.0        │
│   轻量、极速的 Node.js / Runtime 后端脚手架生成器        │
└────────────────────────────────────────────────────────┘
⚠️  发现新版本 @qingmeitks/create v0.2.0 (当前版本: v0.1.0)
👉  全局更新命令: npm i -g @qingmeitks/create 或使用 npm create @qingmeitks@latest
──────────────────────────────────────────────────────────
```

---

### 3.2 5 步交互流程 (Interactive 5 Steps)

```mermaid
flowchart TD
    Start([启动脚手架]) --> CheckVer[启动检测版本 & 打印 Banner 提示]
    CheckVer --> Step1[第一步: 选择后端框架]
    Step1 --> Step2[第二步: 输入项目名称]
    Step2 --> CheckDir{检测目标目录是否非空?}
    CheckDir -- 是 --> ConfirmOverwrite[提示: 清空目录继续 / 取消操作]
    ConfirmOverwrite -- 清空继续 --> Step3[第三步: 选择开发语言]
    ConfirmOverwrite -- 取消 --> Abort([退出流程])
    CheckDir -- 否 --> Step3
    Step3 --> Step4[第四步: 选择包管理器/运行时]
    Step4 --> Step5[第五步: 确认创建清单]
    Step5 -- 确认 Y --> Exec[拷贝模板 & 动态修改 package.json]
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
  - 支持相对路径与绝对路径；
  - 自动将大写字母与空格转化为符合 npm 规范的 package name（如 `My Project` -> `my-project`）；
  - 若目标目录已存在且包含文件，弹出二次确认：`目标目录非空，是否清空后继续？`。

#### [3/5] 开发语言 (Select Language)
- **TypeScript**（推荐，预配置 tsconfig 与热更新）
- **JavaScript**（原生 ESM 模式）

#### [4/5] 包管理器 / 运行时 (Select Package Manager / Runtime)
- **pnpm**
- **npm**
- **yarn**
- **bun**
- **deno**

#### [5/5] 确认创建 (Confirm Creation)
在终端以结构化卡片展示用户的全部选择：
```text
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
   - 动态修改 `name` 为用户输入的项目名；
   - 重置 `version` 为 `0.1.0`，清空模板内部可能存在的私有发布标记。

---

## 5. 项目源码目录与核心模块划分

```
qingmei-create/
├── package.json              # 脚手架包元数据 (包名 @qingmeitks/create, bin: create-qingmei)
├── tsconfig.json             # TypeScript 构建配置
├── tsup.config.ts            # tsup 单文件打包配置 (保留 shebang)
├── README.md                 # 脚手架说明文档
├── DESIGN.md                 # 本设计规范文档
├── src/
│   ├── index.ts              # CLI 主入口 (启动版本检测、串联 5 步问答、流程中断捕获与结果呈现)
│   ├── checkUpdate.ts        # 启动即时版本检测模块 (轻量、带超时，不阻塞正常执行)
│   ├── types.ts              # 核心数据结构接口定义
│   ├── config.ts             # 框架列表、颜色定义、默认值与包管理器映射表
│   ├── prompts.ts            # 交互式问答封装与目录冲突检测
│   └── utils.ts              # 递归文件拷贝、_gitignore 转换、package.json 动态改写
└── templates/                # 9 套开箱即用后端工程模板
```

---

## 6. 生成后启动指引矩阵

创建完成后，脚手架会根据第四步选择的包管理器输出高亮启动指引：

| 包管理器 | 依赖安装命令 | 开发启动命令 | 生产构建命令 | 生产运行命令 |
| :--- | :--- | :--- | :--- | :--- |
| **pnpm** | `pnpm install` | `pnpm run dev` | `pnpm run build` | `pnpm run start` |
| **npm** | `npm install` | `npm run dev` | `npm run build` | `npm run start` |
| **yarn** | `yarn install` | `yarn dev` | `yarn build` | `yarn start` |
| **bun** | `bun install` | `bun dev` | `bun run build` | `bun run start` |
| **deno** | `deno install` | `deno task dev` | `deno task build` | `deno task start` |

---

## 7. 异常处理与边界防御

1. **版本检测超时控制**：
   - 版本检测设置 1.5 秒超时或异步并发；若用户处于离线或网络受限环境，静默跳过版本检查，不卡顿 CLI 交互。
2. **用户强制退出 (Ctrl + C)**：
   - 捕获 `prompts` 的取消信号，友好输出 `✖ 操作已取消` 并以状态码 0 退出。
3. **非法项目名与目录冲突**：
   - 自动格式化项目名，并在目标目录非空时提供清空确认选项。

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
