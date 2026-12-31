import Koa, { Context, Next } from 'koa';
import Router from '@koa/router';
import { bodyParser } from '@koa/bodyparser';
import cors from '@koa/cors';

const app = new Koa();
const router = new Router();
const port = process.env.PORT || 3000;

// Logger & Error Handling Middleware (Onion Model)
app.use(async (ctx: Context, next: Next) => {
  const start = Date.now();
  try {
    await next();
    const ms = Date.now() - start;
    console.log(`[${ctx.method}] ${ctx.url} - ${ctx.status} (${ms}ms)`);
  } catch (err: any) {
    ctx.status = err.status || 500;
    ctx.body = {
      error: true,
      message: err.message || 'Internal Server Error',
    };
    console.error('Request Error:', err);
  }
});

app.use(cors());
app.use(bodyParser());

router.get('/', (ctx: Context) => {
  ctx.body = {
    message: 'Hello from Koa + TypeScript! 🌱',
    timestamp: new Date().toISOString(),
  };
});

router.get('/health', (ctx: Context) => {
  ctx.body = {
    status: 'ok',
    uptime: process.uptime(),
  };
});

app.use(router.routes()).use(router.allowedMethods());

const server = app.listen(port, () => {
  console.log(`🚀 Koa server running on: http://localhost:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    console.log(`\nReceived ${signal}, shutting down gracefully...`);
    server.close(() => {
      process.exit(0);
    });
  });
}
