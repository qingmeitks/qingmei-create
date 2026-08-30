# Hono + TypeScript Starter

An ultrafast and multi-runtime Hono backend project template with TypeScript.

## Getting Started

### 1. Install dependencies
```bash
pnpm install # or npm install / yarn / bun install / deno install
```

### 2. Development
```bash
pnpm run dev # or npm run dev / bun dev / deno task dev
```

### 3. Build & Production
```bash
pnpm run build
pnpm start
```

## Multi-Runtime Support
- **Node.js**: `npm run dev` (via `@hono/node-server`)
- **Bun**: `bun run src/index.ts`
- **Deno**: `deno run -A src/index.ts`

## API Endpoints
- `GET /` - Welcome message
- `GET /health` - Health check status
