"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = void 0;
class AppError extends Error {
    constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', isOperational = true) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = isOperational;
        this.timestamp = new Date().toISOString();
        // 保持正确的错误栈
        Error.captureStackTrace(this, this.constructor);
        // 设置错误名称
        this.name = this.constructor.name;
    }
    // 序列化为 JSON 响应格式
    toJSON() {
        return {
            name: this.name,
            message: this.message,
            code: this.code,
            statusCode: this.statusCode,
            timestamp: this.timestamp,
            ...(this.path && { path: this.path }),
        };
    }
}
exports.AppError = AppError;
