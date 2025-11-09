"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uncaughtExceptionHandler = exports.unhandledRejectionHandler = exports.globalErrorHandler = void 0;
const AppError_1 = require("../utils/errors/AppError");
const logger_1 = require("../utils/logger");
const environment_1 = require("../config/environment");
// MongoDB 错误转换
const handleMongoError = (error) => {
    if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map((err) => ({
            field: err.path,
            message: err.message,
            value: err.value,
        }));
        return new AppError_1.AppError('Validation failed', 400, 'VALIDATION_ERROR');
    }
    if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        return new AppError_1.AppError(`${field} already exists`, 409, 'DUPLICATE_FIELD');
    }
    if (error.name === 'CastError') {
        return new AppError_1.AppError(`Invalid ${error.path}: ${error.value}`, 400, 'INVALID_ID');
    }
    return new AppError_1.AppError('Database operation failed', 500, 'DATABASE_ERROR');
};
// JWT 错误转换
const handleJWTError = () => {
    return new AppError_1.AppError('Invalid token', 401, 'INVALID_TOKEN');
};
const handleJWTExpiredError = () => {
    return new AppError_1.AppError('Token expired', 401, 'TOKEN_EXPIRED');
};
// 生产环境错误过滤
const sendErrorProd = (err, res) => {
    const errorResponse = {
        success: false,
        error: {
            message: err.isOperational ? err.message : 'Something went wrong',
            code: err.isOperational ? err.code : 'INTERNAL_ERROR',
            timestamp: err.timestamp || new Date().toISOString(),
        },
    };
    // 添加请求 ID
    if (res.locals.requestId) {
        errorResponse.error.requestId = res.locals.requestId;
    }
    res.status(err.statusCode).json(errorResponse);
};
// 开发环境错误处理
const sendErrorDev = (err, res) => {
    const errorResponse = {
        success: false,
        error: {
            message: err.message,
            code: err.code,
            timestamp: err.timestamp || new Date().toISOString(),
            stack: err.stack,
            ...(err.path && { path: err.path }),
        },
    };
    // 添加额外的调试信息
    if (err.details) {
        errorResponse.error.details = err.details;
    }
    if (res.locals.requestId) {
        errorResponse.error.requestId = res.locals.requestId;
    }
    res.status(err.statusCode).json(errorResponse);
};
// 全局错误处理中间件
const globalErrorHandler = (err, req, res, next) => {
    let error = { ...err };
    error.message = err.message;
    // 记录错误到日志
    logger_1.logger.error('Error occurred:', {
        message: err.message,
        stack: err.stack,
        url: req.url,
        method: req.method,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        body: req.body,
        params: req.params,
        query: req.query,
    });
    // 转换特定错误类型
    if (err.name === 'ValidationError')
        error = handleMongoError(err);
    if (err.code === 11000)
        error = handleMongoError(err);
    if (err.name === 'CastError')
        error = handleMongoError(err);
    if (err.name === 'JsonWebTokenError')
        error = handleJWTError();
    if (err.name === 'TokenExpiredError')
        error = handleJWTExpiredError();
    // 如果不是操作性错误，转换为通用错误
    if (!(error instanceof AppError_1.AppError)) {
        error = new AppError_1.AppError('Something went wrong', 500, 'INTERNAL_ERROR', false);
    }
    // 根据环境发送错误响应
    if (environment_1.env.NODE_ENV === 'production') {
        sendErrorProd(error, res);
    }
    else {
        sendErrorDev(error, res);
    }
};
exports.globalErrorHandler = globalErrorHandler;
// 未捕获错误处理
const unhandledRejectionHandler = (reason, promise) => {
    logger_1.logger.error('Unhandled Rejection:', { reason, promise });
    // 在生产环境中，考虑重启应用
    if (environment_1.env.NODE_ENV === 'production') {
        process.exit(1);
    }
};
exports.unhandledRejectionHandler = unhandledRejectionHandler;
const uncaughtExceptionHandler = (error) => {
    logger_1.logger.error('Uncaught Exception:', { error: error.message, stack: error.stack });
    // 立即退出，因为应用状态不确定
    process.exit(1);
};
exports.uncaughtExceptionHandler = uncaughtExceptionHandler;
