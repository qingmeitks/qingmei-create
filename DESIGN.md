# @qingmeitks/create Architecture & Design Document

**English** | [简体中文](./DESIGN_ZH.md)

> **Version**: v0.1.2  
> **Positioning**: Lightweight, ultrafast aggregation scaffolding CLI for backend projects  
> **Package Name**: `@qingmeitks/create`  
> **Recommended Commands**: `npm create @qingmeitks` / `pnpm create @qingmeitks` / `bun create @qingmeitks`  
> **Binary**: `create-qingmei`

---

## 1. Core Design Principles & Technical Specifications

This project is built with production-grade conventions around four core principles:

1. **Official-First with Offline Fallback**:
   - Templates with maintained modern official CLIs (`nestjs-ts`, `hono-ts`) invoke the upstream CLI online by default for real-time parity. When offline, if the official CLI fails, or when `--offline` / `--builtin` is passed, the CLI seamlessly falls back to synced built-in templates. The other 7 templates use curated built-in starters for instant scaffolding.
2. **Minimalist & Zero Bloat**:
   - Only two lightweight runtime dependencies (`kolorist` for terminal colors and `prompts` for interactive flows). Single bundled CLI entrypoint remains well under 100 KB.
3. **Non-Blocking Update Notifier with Smart Upgrade Commands**:
   - **Ephemeral runs** (`npm create` / `pnpm create` / `yarn create` / `bun create` / `npx` / `dlx`): automatically detects the invocation context and suggests `<pm> create @qingmeitks@latest`.
   - **Global installs** (`create-qingmei`): synchronously reads a local cache on startup (24-hour TTL, zero network blocking), displays a rounded update box with the package-manager-specific global upgrade command (`npm i -g` / `pnpm add -g` / `yarn global add` / `bun add -g`), and spawns a detached background worker (`update-worker.ts`) only after a 6-hour cooldown. Can be disabled via `CI` or `NO_UPDATE_NOTIFIER`.
4. **Unified Namespace & Zero Binary Conflict**:
   - Published under the official `@qingmeitks` scope alongside `@qingmeitks/cli`.
   - Registered binary is `create-qingmei`, fully isolated from `@qingmeitks/cli`'s `qingmei` binary.

---

## 2. Command Conventions, Ecosystem Mapping & CLI Options

### 2.1 Standard User Commands

All major package managers natively support `@scope` create aliases:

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

### 2.2 Binary Declaration

```json
{
  "name": "@qingmeitks/create",
  "bin": {
    "create-qingmei": "./dist/index.js"
  }
}
```

- When installed globally, invoke directly via `create-qingmei`.
- When invoked via `npm create @qingmeitks`, npm resolves and runs the `create-qingmei` binary.

### 2.3 How `npm create` Maps Internally

```mermaid
flowchart LR
    A["User runs: npm create @qingmeitks"] --> B["npm maps to: npx @qingmeitks/create"]
    B --> C["Fetch latest @qingmeitks/create from registry"]
    C --> D["Run bin create-qingmei in isolated sandbox"]
    D --> E["Cache check, arg parsing / prompts, official-first or built-in scaffolding"]
```

### 2.4 CLI Arguments & Non-Interactive Mode

Command-line arguments are parsed by the zero-dependency module `src/cli.ts` (supports `--flag value`, `--flag=value`, and the `--` positional terminator):

| Option | Description |
| :--- | :--- |
| `[project-name]` | Target directory / project name (supports relative paths, `.`, and `@scope/name`) |
| `-f, --framework <name>` | Framework (`nestjs`, `express`, `koa`, `fastify`, `hono`) |
| `-l, --lang <lang>` | Language (`ts`, `js`) |
| `-t, --template <name>` | Template shorthand (`<framework>-<lang>`, e.g. `express-ts`) |
| `-p, --pm <name>` | Package manager (`pnpm`, `npm`, `yarn`, `bun`) |
| `-y, --yes` | Skip confirmation prompts using defaults (still refuses non-empty dirs without `--overwrite`) |
| `--overwrite` | Empty target directory if it is not empty |
| `--no-git` | Skip `git init` initialization |
| `--install` | Install dependencies automatically after scaffolding |
| `--offline, --builtin` | Always use built-in templates (skip official CLI) |
| `-h, --help` | Show help message |
| `-v, --version` | Show CLI version |

---

## 3. Startup Interface & 5-Step Interactive Workflow

### 3.1 Startup Header & Smart Update Notification Box

The CLI prints a clean single-line header at startup. When a newer version exists in the local cache (and neither `CI` nor `NO_UPDATE_NOTIFIER` is set), a rounded update box is rendered **before any prompts**, adapting the suggested command to the detected package manager and invocation mode (global install vs ephemeral `create`/`npx`/`dlx`):

```text
@qingmeitks/create v0.1.2

╭──────────────────────────────────╮
│  Update available! 0.1.2 → 0.2.0 │
│  Run: npm i -g @qingmeitks/create│
╰──────────────────────────────────╯
```

(When invoked ephemerally via `pnpm create` / `npm create`, it suggests `pnpm create @qingmeitks@latest` / `npm create @qingmeitks@latest`.)

---

### 3.2 Interactive 5-Step Flow

```mermaid
flowchart TD
    Start([Start CLI]) --> CheckVer[Read update cache & spawn worker if stale]
    CheckVer --> Step1[Step 1: Select framework]
    Step1 --> Step2[Step 2: Enter project name]
    Step2 --> CheckDir{Target directory non-empty?}
    CheckDir -- Yes --> ConfirmOverwrite[Default Cancel / Empty dir / Ignore existing]
    ConfirmOverwrite -- Cancel --> Abort([Exit])
    ConfirmOverwrite -- Empty or Ignore --> Step3[Step 3: Select language]
    CheckDir -- No --> Step3
    Step3 --> Step4[Step 4: Select package manager]
    Step4 --> Step5[Step 5: Confirm summary]
    Step5 -- Confirm Y --> Route{Official CLI & not --offline?}
    Route -- Yes --> Official[Run official CLI]
    Official -- Success --> Done([Done])
    Official -- Failure --> Fallback{Confirm / auto fallback?}
    Fallback -- No --> Abort
    Fallback -- Yes --> Exec[Verify template -> Clean partial/empty -> Copy & rewrite package.json]
    Route -- No --> Exec
    Step5 -- Cancel n --> Abort
    Exec --> Install[Optional git init & interactive/auto install]
    Install --> Done2([Print next steps])
```

#### [1/5] Select Framework
Five backend frameworks with color highlights and concise descriptions:
- 🟢 **NestJS**: Enterprise-grade progressive Node.js framework (TypeScript-first)
- 🟡 **Express**: Minimalist, flexible, classic web framework
- 🔵 **Koa**: Next-generation onion-middleware framework
- 🔴 **Fastify**: High-performance, low-overhead modern web framework
- 🟠 **Hono**: Ultrafast, multi-runtime support (Node.js / Bun / Deno)

#### [2/5] Project Name
- **Dynamic default**: Adapts to the chosen framework (e.g., `nestjs-project`, `express-project`).
- **Validation**:
  - Supports relative paths, absolute paths, `.` (current directory), and scoped names (`@org/api`).
  - `resolvePackageName` derives and sanitizes a valid npm package name (basename for `.` or nested paths, invalid chars replaced with `-`, falling back to framework default).
  - Rejects paths that already exist as regular files.
  - For non-empty directories, offers `Cancel` (safe default), `Empty directory and continue`, and `Ignore files and continue`. Selecting clear only sets `shouldEmptyDir`; actual clearing is **deferred until after final confirmation and template verification**.

#### [3/5] Select Language
- **TypeScript** (Recommended, preconfigured with `tsconfig.json` and hot reload)
- **JavaScript** (Native ESM)
- Automatically skipped for single-language frameworks (e.g., NestJS).

#### [4/5] Select Package Manager / Runtime
- **pnpm**
- **npm**
- **yarn**
- **bun**

#### [5/5] Confirm Creation
Displays the full summary before scaffolding (with optional `Source`, `Target Action`, `Git Init`, and `Auto Install` lines; in interactive mode after built-in scaffolding, also prompts whether to install dependencies now):
```text
Project Summary:
  • Framework:        NestJS
  • Package Name:     nestjs-project
  • Language:         TypeScript
  • Package Manager:  pnpm
  • Target Path:      /path/to/nestjs-project
  • Source:           Official CLI (auto-fallback to built-in if unavailable)

? Ready to scaffold project? › (Y/n) - Default: Yes (Enter)
```

---

## 4. Template Architecture (`templates/`)

Nine ready-to-use templates are bundled:

```
templates/
├── template-nestjs-ts/       # NestJS + TypeScript (1:1 @nestjs/cli synced, ESM + Vitest + Oxlint)
├── template-hono-ts/         # Hono + TypeScript (1:1 create-hono synced, NodeNext)
├── template-hono-js/         # Hono + ESM JavaScript (curated starter, /health + graceful shutdown)
├── template-express-ts/      # Express + TypeScript (curated starter, tsx/tsup + typecheck + graceful shutdown)
├── template-express-js/      # Express + ESM JavaScript (curated starter, /health + graceful shutdown)
├── template-koa-ts/          # Koa + TypeScript (curated starter, @koa/bodyparser + @koa/router + typecheck + graceful shutdown)
├── template-koa-js/          # Koa + ESM JavaScript (curated starter, @koa/bodyparser + @koa/router + graceful shutdown)
├── template-fastify-ts/      # Fastify + TypeScript (curated starter, tsx/tsup + typecheck + graceful shutdown)
└── template-fastify-js/      # Fastify + ESM JavaScript (curated starter, /health + graceful shutdown)
```

### 4.1 Template Processing Mechanics

1. **`_gitignore` renaming**:
   - Because npm strips or renames `.gitignore` to `.npmignore` during publishing, templates store the file as `_gitignore` and rename it back to `.gitignore` when copying.
2. **`package.json` rewriting**:
   - Rewrites `name` to the resolved valid package name and resets `version` to `0.1.0`.

---

## 5. Repository Structure & Core Modules

```
qingmei-create/
├── package.json              # Package metadata (@qingmeitks/create, bin: create-qingmei)
├── tsconfig.json             # TypeScript compiler configuration
├── tsup.config.ts            # tsup build config (shebang + injected pkg metadata, separate worker entry)
├── README.md                 # English documentation
├── README_ZH.md              # Simplified Chinese documentation
├── DESIGN.md                 # English architecture & design document
├── DESIGN_ZH.md              # Simplified Chinese architecture & design document
├── src/
│   ├── index.ts              # CLI entry (update cache, arg parsing, official-first routing, scaffolding)
│   ├── cli.ts                # Zero-dependency CLI argument parser and help formatter
│   ├── official.ts           # Official CLI proxy (nestjs-ts / hono-ts invocation & flag mapping)
│   ├── checkUpdate.ts        # Update cache reader, SemVer comparator, smart upgrade command, worker scheduler
│   ├── update-worker.ts      # Detached background update checker (dual-registry race, 5s timeout, atomic write)
│   ├── types.ts              # Core TypeScript interfaces
│   ├── config.ts             # Frameworks, languages, colors, and package manager command matrix
│   ├── prompts.ts            # Interactive prompts, file/dir conflict handling, fallback confirmation
│   └── utils.ts              # Path/name normalization, dir checks/clearing, copyDir, git init, dependency install
├── scripts/
│   ├── sync-templates.mjs    # Full 9-template sync (official CLI --skip-git + local blueprints + test verification)
│   ├── update-blueprints.mjs # Concurrent SemVer-safe blueprint dependency updater (major-locked by default, --major opt-in)
│   ├── test-scaffold.mjs     # Real CLI E2E tests (9 templates + safety/edge cases)
│   └── test-templates.mjs    # Real template smoke tests (install + typecheck + build + HTTP probe)
├── tests/
│   └── unit.test.mjs         # Zero-dependency node:test unit test suite
├── .github/workflows/
│   ├── ci.yml                # Multi-Node CI (typecheck + build + unit + e2e + pack)
│   └── sync-templates.yml    # Weekly template drift detection, smoke testing, and auto-PR workflow
└── templates/                # 9 bundled backend project templates
```

---

## 6. Post-Scaffold Startup Command Matrix

After scaffolding a built-in template, the CLI prints highlighted next steps tailored to the selected package manager:

| Package Manager | Install Command | Dev Command (Default) | Dev Command (NestJS) |
| :--- | :--- | :--- | :--- |
| **pnpm** | `pnpm install` | `pnpm run dev` | `pnpm run start:dev` |
| **npm** | `npm install` | `npm run dev` | `npm run start:dev` |
| **yarn** | `yarn install` | `yarn dev` | `yarn start:dev` |
| **bun** | `bun install` | `bun dev` | `bun run start:dev` |

---

## 7. Error Handling & Edge-Case Defense

1. **Non-blocking update check & opt-out flags**:
   - Startup only reads the local cache synchronously (supporting `XDG_CACHE_HOME` and Windows `LOCALAPPDATA`) with zero network blocking.
   - The detached worker races npmjs and npmmirror via `Promise.any` (5s timeout, aborts remaining request upon first success) and writes atomically via temp file + `renameSync`.
   - Skips spawning the worker if checked within the last 6 hours; completely disables checks and notifications when `CI` or `NO_UPDATE_NOTIFIER` is truthy (and not `'0'` / `'false'`).
2. **User cancellation (Ctrl + C)**:
   - Catches `prompts` cancellation signals, prints `✖ Operation cancelled`, and exits cleanly with code `0`.
3. **Invalid paths, file conflicts & safe clearing**:
   - Rejects target paths that already exist as regular files.
   - Defaults non-empty directory conflicts to `Cancel`, and defers `emptyDir` until after final confirmation and template validation so mid-flow cancellations never destroy existing files.

---

## 8. Template Sync & Release Maintenance Workflow

- **Automated**: `.github/workflows/sync-templates.yml` runs every Monday at `02:00 UTC` via `node scripts/sync-templates.mjs`. If `templates/` or `scripts/templates/` changed, it runs `npm run test:templates` (real install, typecheck, build, and HTTP probe) and opens or updates a PR targeting `dev`.
- **Manual maintenance & release**:

```mermaid
flowchart LR
    A[npm run sync:templates] --> B[npm run test:templates]
    B --> C[Bump package.json version & update CHANGELOG]
    C --> D[npm run typecheck && npm run build && npm test]
    D --> E[npm publish --access public]
```
