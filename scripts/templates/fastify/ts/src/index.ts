import Fastify from 'fastify';
import cors from '@fastify/cors';

const fastify = Fastify({
  logger: true,
});

await fastify.register(cors);

fastify.get('/', async (request, reply) => {
  return {
    message: 'Hello from Fastify + TypeScript! 🌱',
    timestamp: new Date().toISOString(),
  };
});

fastify.get('/health', async (request, reply) => {
  return {
    status: 'ok',
    uptime: process.uptime(),
  };
});

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '0.0.0.0';

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    fastify.log.info(`Received ${signal}, shutting down gracefully...`);
    await fastify.close();
    process.exit(0);
  });
}

try {
  await fastify.listen({ port, host });
  console.log(`🚀 Fastify server listening on: http://localhost:${port}`);
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}
