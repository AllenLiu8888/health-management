"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
const winston_1 = __importDefault(require("winston"));
const winston_daily_rotate_file_1 = __importDefault(require("winston-daily-rotate-file"));
const environment_1 = require("../config/environment");
// 自定义日志格式
const logFormat = winston_1.default.format.combine(winston_1.default.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), winston_1.default.format.errors({ stack: true }), winston_1.default.format.json(), winston_1.default.format.printf(({ timestamp, level, message, ...meta }) => {
    return JSON.stringify({
        timestamp,
        level,
        message,
        ...meta,
    });
}));
// 日志传输配置
const transports = [
    // 控制台输出
    new winston_1.default.transports.Console({
        format: winston_1.default.format.combine(winston_1.default.format.colorize(), winston_1.default.format.simple(), winston_1.default.format.printf(({ timestamp, level, message, ...meta }) => {
            const metaString = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
            return `${timestamp} [${level}]: ${message} ${metaString}`;
        })),
    }),
];
// 生产环境添加文件日志
if (environment_1.env.NODE_ENV === 'production') {
    // 通用日志
    transports.push(new winston_daily_rotate_file_1.default({
        filename: 'logs/application-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        maxSize: '20m',
        maxFiles: '14d',
        format: logFormat,
    }));
    // 错误日志
    transports.push(new winston_daily_rotate_file_1.default({
        filename: 'logs/error-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        level: 'error',
        maxSize: '20m',
        maxFiles: '30d',
        format: logFormat,
    }));
}
// 创建 logger 实例
exports.logger = winston_1.default.createLogger({
    level: environment_1.env.LOG_LEVEL || 'info',
    format: logFormat,
    transports,
    // 处理未捕获的异常和 Promise 拒绝
    exceptionHandlers: [
        new winston_1.default.transports.Console(),
        ...(environment_1.env.NODE_ENV === 'production'
            ? [new winston_1.default.transports.File({ filename: 'logs/exceptions.log' })]
            : []),
    ],
    rejectionHandlers: [
        new winston_1.default.transports.Console(),
        ...(environment_1.env.NODE_ENV === 'production'
            ? [new winston_1.default.transports.File({ filename: 'logs/rejections.log' })]
            : []),
    ],
});
// 开发环境简化日志
if (environment_1.env.NODE_ENV === 'development') {
    exports.logger.add(new winston_1.default.transports.Console({
        format: winston_1.default.format.combine(winston_1.default.format.colorize(), winston_1.default.format.printf(({ level, message, timestamp, ...meta }) => {
            return `${timestamp} ${level}: ${message} ${Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ''}`;
        }))
    }));
}
