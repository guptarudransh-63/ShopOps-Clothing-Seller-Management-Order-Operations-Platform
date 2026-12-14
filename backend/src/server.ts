import { createApp } from './app';
import { config } from './config/env';
import { connectDatabase } from './config/database';

async function startServer() {
  try {
    await connectDatabase();
    const app = createApp();

    const server = app.listen(config.port, () => {
      console.log(`[ShopOps Server] running on http://localhost:${config.port}`);
      console.log(`[ShopOps API] available at http://localhost:${config.port}/api/v1`);
    });

    const shutdown = () => {
      console.log('[ShopOps Server] Shutting down gracefully...');
      server.close(() => {
        console.log('[ShopOps Server] Closed all HTTP connections');
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (error) {
    console.error('[ShopOps Server] Fatal startup error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}
