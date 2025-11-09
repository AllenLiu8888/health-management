import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors/AppError';
import { logger } from '../utils/logger';
import mongoose from 'mongoose';
import { env } from '../config/environment';

interface ErrorResponse {
  success: false;
  error: {
    message: string;
    code: string;
    timestamp: string;
    path?: string;
    details?: any[];
    stack?: string;
    requestId?: string;
  };
}

// MongoDB 错误转换
const handleMongoError = (error: any): AppError => {
  if (error.name === 'ValidationError') {
    const details = Object.values(error.errors).map((err: any) => ({
      field: err.path,
      message: err.message,
      value: err.value,
    }));
    return new AppError('Validation failed', 400, 'VALIDATION_ERROR');
  }

  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern)[0];
    return new AppError(
      `${field} already exists`,
      409,
      'DUPLICATE_FIELD'
    );
  }

  if (error.name === 'CastError') {
    return new AppError(
      `Invalid ${error.path}: ${error.value}`,
      400,
      'INVALID_ID'
    );
  }

  return new AppError('Database operation failed', 500, 'DATABASE_ERROR');
};

// JWT 错误转换
const handleJWTError = (): AppError => {
  return new AppError('Invalid token', 401, 'INVALID_TOKEN');
};

const handleJWTExpiredError = (): AppError => {
  return new AppError('Token expired', 401, 'TOKEN_EXPIRED');
};

// 生产环境错误过滤
const sendErrorProd = (err: AppError, res: Response): void => {
  const errorResponse: ErrorResponse = {
    success: false,
    error: {
      message: err.isOperational ? err.message : 'Something went wrong',
      code: err.isOperational ? err.code : 'INTERNAL_ERROR',
      timestamp: err.timestamp || new Date().toISOString(),
    },
  };

  // 添加请求 ID
  if ((res as any).locals.requestId) {
    errorResponse.error.requestId = (res as any).locals.requestId;
  }

  res.status(err.statusCode).json(errorResponse);
};

// 开发环境错误处理
const sendErrorDev = (err: AppError, res: Response): void => {
  const errorResponse: ErrorResponse = {
    success: false,
    error: {
      message: err.message,
      code: err.code,
      timestamp: err.timestamp || new Date().toISOString(),
      stack: (err as any).originalStack || err.stack,
      ...(err.path && { path: err.path }),
    },
  };

  // 添加额外的调试信息
  if ((err as any).details) {
    errorResponse.error.details = (err as any).details;
  }

  if ((res as any).locals.requestId) {
    errorResponse.error.requestId = (res as any).locals.requestId;
  }

  res.status(err.statusCode).json(errorResponse);
};

// 全局错误处理中间件
export const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let error = { ...err };
  error.message = err.message;

  // 记录错误到日志
  logger.error('Error occurred:', {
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
  if (err.name === 'ValidationError') error = handleMongoError(err);
  if (err.code === 11000) error = handleMongoError(err);
  if (err.name === 'CastError') error = handleMongoError(err);
  if (err.name === 'JsonWebTokenError') error = handleJWTError();
  if (err.name === 'TokenExpiredError') error = handleJWTExpiredError();

  // 如果不是操作性错误，转换为通用错误
  if (!(error instanceof AppError)) {
    // 在开发环境中保留原始错误信息
    const errorMessage = env.NODE_ENV === 'development' 
      ? (err.message || 'Something went wrong')
      : 'Something went wrong';
    
    error = new AppError(
      errorMessage,
      500,
      'INTERNAL_ERROR',
      false
    );
    
    // 在开发环境中，将原始错误堆栈附加到错误对象
    if (env.NODE_ENV === 'development' && err.stack) {
      (error as any).originalStack = err.stack;
    }
  }

  // 根据环境发送错误响应
  if (env.NODE_ENV === 'production') {
    sendErrorProd(error, res);
  } else {
    sendErrorDev(error, res);
  }
};

// 未捕获错误处理
export const unhandledRejectionHandler = (reason: any, promise: Promise<any>) => {
  logger.error('Unhandled Rejection:', { reason, promise });
  // 在生产环境中，考虑重启应用
  if (env.NODE_ENV === 'production') {
    process.exit(1);
  }
};

export const uncaughtExceptionHandler = (error: Error) => {
  logger.error('Uncaught Exception:', { error: error.message, stack: error.stack });
  // 立即退出，因为应用状态不确定
  process.exit(1);
};