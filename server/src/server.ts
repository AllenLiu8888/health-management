import dotenv from 'dotenv';
dotenv.config();

import { connectDB } from './config/database';
import { app } from './app';
import { env } from './config/environment';
import { logger } from './utils/logger';
import {
  unhandledRejectionHandler,
  uncaughtExceptionHandler
} from './middleware/errorHandler';

// 设置全局错误处理器
process.on('unhandledRejection', unhandledRejectionHandler);
process.on('uncaughtException', uncaughtExceptionHandler);

const startServer = async (): Promise<void> => {
  try {
    logger.info('Starting server...', { port: env.PORT, nodeEnv: env.NODE_ENV });

    await connectDB();
    logger.info('Database connected successfully');

    const server = app.listen(env.PORT, () => {
      logger.info('Server started successfully', {
        port: env.PORT,
        environment: env.NODE_ENV,
        url: `http://localhost:${env.PORT}`,
        apiUrl: `http://localhost:${env.PORT}/api/v1`
      });
    });

    const gracefulShutdown = (signal: string) => {
      logger.info('Graceful shutdown initiated', { signal });
      server.close(() => {
        logger.info('Server closed successfully');
        process.exit(0);
      });

      // 强制关闭超时
      setTimeout(() => {
        logger.error('Force shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

  } catch (error) {
    logger.error('Failed to start server', { error: error instanceof Error ? error.message : error });
    process.exit(1);
  }
};

startServer();