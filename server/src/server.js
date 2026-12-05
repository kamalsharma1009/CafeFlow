import http from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { prisma } from './config/prisma.js';
import { initSocketServer } from './sockets/index.js';

const app = createApp();
const httpServer = http.createServer(app);
initSocketServer(httpServer);

httpServer.listen(env.PORT, () => {
  logger.info(`CafeFlow backend listening on port ${env.PORT}`, {
    environment: env.NODE_ENV,
  });
});

async function shutdown(signal) {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  httpServer.close(async () => {
    await prisma.$disconnect();
    logger.info('Database disconnected. Exiting.');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
