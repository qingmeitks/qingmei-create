import { Hono } from 'hono';
import { serve } from '@hono/node-server';

const app = new Hono();

app.get('/', (c) => {
  return c.json({
    message: 'Hello from Hono + JavaScript (ESM)! 🌱',
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', (c) => {
  return c.json({
    status: 'ok',
    uptime: typeof process !== 'undefined' && process.uptime ? process.uptime() : 0,
  });
});

const port = Number(process.env.PORT) || 3000;

console.log(`🚀 Hono server running on: http://localhost:${port}`);

const server = serve({
  fetch: app.fetch,
  port,
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    console.log(`\nReceived ${signal}, shutting down gracefully...`);
    server.close(() => {
      process.exit(0);
    });
  });
}

export default app;
