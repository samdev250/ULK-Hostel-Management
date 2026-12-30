import app from './app.js';
import { environment } from './config/environment.js';
import { logger } from './utils/logger.js';

const server = app.listen(environment.port, () => {
  logger.info(`Backend listening on port ${environment.port} (${environment.nodeEnv})`);
  logger.info(`API base path: ${environment.apiPrefix}`);
});

function shutdown(signal) {
  logger.info(`${signal} received, closing HTTP server`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

export default server;
