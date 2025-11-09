"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const database_1 = require("./config/database");
const app_1 = require("./app");
const environment_1 = require("./config/environment");
const logger_1 = require("./utils/logger");
const errorHandler_1 = require("./middleware/errorHandler");
// 设置全局错误处理器
process.on('unhandledRejection', errorHandler_1.unhandledRejectionHandler);
process.on('uncaughtException', errorHandler_1.uncaughtExceptionHandler);
const startServer = async () => {
    try {
        logger_1.logger.info('Starting server...', { port: environment_1.env.PORT, nodeEnv: environment_1.env.NODE_ENV });
        await (0, database_1.connectDB)();
        logger_1.logger.info('Database connected successfully');
        const server = app_1.app.listen(environment_1.env.PORT, () => {
            logger_1.logger.info('Server started successfully', {
                port: environment_1.env.PORT,
                environment: environment_1.env.NODE_ENV,
                url: `http://localhost:${environment_1.env.PORT}`,
                apiUrl: `http://localhost:${environment_1.env.PORT}/api/v1`
            });
        });
        const gracefulShutdown = (signal) => {
            logger_1.logger.info('Graceful shutdown initiated', { signal });
            server.close(() => {
                logger_1.logger.info('Server closed successfully');
                process.exit(0);
            });
            // 强制关闭超时
            setTimeout(() => {
                logger_1.logger.error('Force shutdown after timeout');
                process.exit(1);
            }, 10000);
        };
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));
        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    }
    catch (error) {
        logger_1.logger.error('Failed to start server', { error: error instanceof Error ? error.message : error });
        process.exit(1);
    }
};
startServer();
