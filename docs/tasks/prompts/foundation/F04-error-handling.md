# [F04] 错误处理系统

## 🎯 任务概述

建立完整的错误处理架构，包括自定义错误类、全局错误处理中间件、统一响应格式和错误日志系统，确保应用具备健壮的错误处理能力。

## 📋 执行背景

**前置任务**: F03 基础中间件设置已完成  
**技术栈**: Express + Winston (日志) + 自定义错误类  
**目标**: 建立标准化、可维护的错误处理系统  

## 🎯 具体任务

### 1. 安装错误处理相关依赖

```bash
# 日志库
npm install winston winston-daily-rotate-file
npm install --save-dev @types/winston

# HTTP 状态码工具
npm install http-status-codes

# 验证库 (如果还没安装)
npm install joi express-validator
npm install --save-dev @types/joi
```

### 2. 自定义错误类系统

#### 2.1 创建基础错误类
```typescript
// server/src/utils/errors/AppError.ts
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;
  public readonly timestamp: string;
  public readonly path?: string;

  constructor(
    message: string,
    statusCode: number = 500,
    code: string = 'INTERNAL_ERROR',
    isOperational: boolean = true
  ) {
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
```

#### 2.2 创建具体错误类
```typescript
// server/src/utils/errors/ValidationError.ts
import { AppError } from './AppError';

export class ValidationError extends AppError {
  public readonly details: any[];

  constructor(message: string, details: any[] = []) {
    super(message, 400, 'VALIDATION_ERROR');
    this.details = details;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      details: this.details,
    };
  }
}

// server/src/utils/errors/NotFoundError.ts
import { AppError } from './AppError';

export class NotFoundError extends AppError {
  constructor(resource: string, identifier?: string) {
    const message = identifier 
      ? `${resource} with identifier '${identifier}' not found`
      : `${resource} not found`;
    
    super(message, 404, 'NOT_FOUND');
  }
}

// server/src/utils/errors/UnauthorizedError.ts
import { AppError } from './AppError';

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

// server/src/utils/errors/ForbiddenError.ts
import { AppError } from './AppError';

export class ForbiddenError extends AppError {
  constructor(message: string = 'Access forbidden') {
    super(message, 403, 'FORBIDDEN');
  }
}

// server/src/utils/errors/ConflictError.ts
import { AppError } from './AppError';

export class ConflictError extends AppError {
  constructor(message: string, conflictField?: string) {
    super(message, 409, 'CONFLICT');
    if (conflictField) {
      this.path = conflictField;
    }
  }
}

// server/src/utils/errors/DatabaseError.ts
import { AppError } from './AppError';

export class DatabaseError extends AppError {
  constructor(message: string, originalError?: Error) {
    super(`Database operation failed: ${message}`, 500, 'DATABASE_ERROR');
    
    if (originalError) {
      this.stack = originalError.stack;
    }
  }
}
```

#### 2.3 错误工厂函数
```typescript
// server/src/utils/errors/errorFactory.ts
import { AppError } from './AppError';
import { ValidationError } from './ValidationError';
import { NotFoundError } from './NotFoundError';
import { UnauthorizedError } from './UnauthorizedError';
import { ForbiddenError } from './ForbiddenError';
import { ConflictError } from './ConflictError';
import { DatabaseError } from './DatabaseError';

export const createError = {
  validation: (message: string, details?: any[]) => 
    new ValidationError(message, details),
    
  notFound: (resource: string, identifier?: string) => 
    new NotFoundError(resource, identifier),
    
  unauthorized: (message?: string) => 
    new UnauthorizedError(message),
    
  forbidden: (message?: string) => 
    new ForbiddenError(message),
    
  conflict: (message: string, field?: string) => 
    new ConflictError(message, field),
    
  database: (message: string, originalError?: Error) => 
    new DatabaseError(message, originalError),
    
  general: (message: string, statusCode: number = 500, code?: string) => 
    new AppError(message, statusCode, code),
};

// 导出所有错误类
export {
  AppError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  DatabaseError,
};
```

### 3. 日志系统配置

#### 3.1 创建日志配置
```typescript
// server/src/utils/logger.ts
import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import { env } from '../config/environment';

// 自定义日志格式
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    return JSON.stringify({
      timestamp,
      level,
      message,
      ...meta,
    });
  })
);

// 日志传输配置
const transports: winston.transport[] = [
  // 控制台输出
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple(),
      winston.format.printf(({ timestamp, level, message, ...meta }) => {
        const metaString = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
        return `${timestamp} [${level}]: ${message} ${metaString}`;
      })
    ),
  }),
];

// 生产环境添加文件日志
if (env.NODE_ENV === 'production') {
  // 通用日志
  transports.push(
    new DailyRotateFile({
      filename: 'logs/application-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '14d',
      format: logFormat,
    })
  );

  // 错误日志
  transports.push(
    new DailyRotateFile({
      filename: 'logs/error-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxSize: '20m',
      maxFiles: '30d',
      format: logFormat,
    })
  );
}

// 创建 logger 实例
export const logger = winston.createLogger({
  level: env.LOG_LEVEL || 'info',
  format: logFormat,
  transports,
  // 处理未捕获的异常和 Promise 拒绝
  exceptionHandlers: [
    new winston.transports.Console(),
    ...(env.NODE_ENV === 'production' 
      ? [new winston.transports.File({ filename: 'logs/exceptions.log' })]
      : []
    ),
  ],
  rejectionHandlers: [
    new winston.transports.Console(),
    ...(env.NODE_ENV === 'production' 
      ? [new winston.transports.File({ filename: 'logs/rejections.log' })]
      : []
    ),
  ],
});

// 开发环境简化日志
if (env.NODE_ENV === 'development') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.printf(({ level, message, timestamp, ...meta }) => {
        return `${timestamp} ${level}: ${message} ${
          Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ''
        }`;
      })
    )
  }));
}
```

### 4. 全局错误处理中间件

#### 4.1 创建错误处理中间件
```typescript
// server/src/middleware/errorHandler.ts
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
      stack: err.stack,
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
    error = new AppError(
      'Something went wrong',
      500,
      'INTERNAL_ERROR',
      false
    );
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
```

### 5. 异步错误捕获工具

#### 5.1 创建异步包装器
```typescript
// server/src/utils/catchAsync.ts
import { Request, Response, NextFunction } from 'express';

type AsyncFunction = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<any>;

export const catchAsync = (fn: AsyncFunction) => {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
};
```

#### 5.2 创建响应工具
```typescript
// server/src/utils/response.ts
import { Response } from 'express';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code: string;
    details?: any[];
  };
  meta?: {
    timestamp: string;
    requestId?: string;
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export const sendSuccess = <T>(
  res: Response,
  data: T,
  statusCode: number = 200,
  meta?: any
): Response<ApiResponse<T>> => {
  const response: ApiResponse<T> = {
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...(meta && meta),
    },
  };

  return res.status(statusCode).json(response);
};

export const sendError = (
  res: Response,
  message: string,
  statusCode: number = 500,
  code: string = 'INTERNAL_ERROR',
  details?: any[]
): Response<ApiResponse> => {
  const response: ApiResponse = {
    success: false,
    error: {
      message,
      code,
      ...(details && { details }),
    },
    meta: {
      timestamp: new Date().toISOString(),
    },
  };

  return res.status(statusCode).json(response);
};
```

### 6. 更新应用配置

#### 6.1 更新 app.ts
```typescript
// server/src/app.ts - 在现有中间件之后添加
import { globalErrorHandler } from './middleware/errorHandler';
import { AppError } from './utils/errors/AppError';

// ... 现有中间件配置 ...

// API 路由
const API_PREFIX = '/api/v1';
app.use(`${API_PREFIX}`, healthRoutes);

// 处理未找到的路由
app.all('*', (req: Request, res: Response, next: NextFunction) => {
  next(new AppError(
    `Can't find ${req.originalUrl} on this server!`,
    404,
    'ROUTE_NOT_FOUND'
  ));
});

// 全局错误处理中间件（必须在最后）
app.use(globalErrorHandler);

export { app };
```

#### 6.2 更新 server.ts
```typescript
// server/src/server.ts - 添加到现有代码
import { unhandledRejectionHandler, uncaughtExceptionHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';

// 处理未捕获的异常
process.on('uncaughtException', uncaughtExceptionHandler);
process.on('unhandledRejection', unhandledRejectionHandler);

// ... 现有服务器启动代码 ...

const startServer = async (): Promise<void> => {
  try {
    await connectDB();
    
    const server = app.listen(env.PORT, () => {
      logger.info('Server started successfully', {
        port: env.PORT,
        environment: env.NODE_ENV,
        nodeVersion: process.version,
      });
    });

    // 优雅关闭处理
    const gracefulShutdown = (signal: string) => {
      logger.info(`Received ${signal}, shutting down gracefully...`);
      server.close(() => {
        logger.info('Server closed successfully');
        process.exit(0);
      });

      // 强制退出超时
      setTimeout(() => {
        logger.error('Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    logger.error('Failed to start server:', { error });
    process.exit(1);
  }
};

startServer();
```

### 7. 使用示例

#### 7.1 在控制器中使用
```typescript
// server/src/controllers/example.controller.ts
import { Request, Response, NextFunction } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { sendSuccess } from '../utils/response';
import { createError } from '../utils/errors/errorFactory';

export const getExample = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    
    // 模拟查找数据
    const data = await findExampleById(id);
    
    if (!data) {
      throw createError.notFound('Example', id);
    }
    
    sendSuccess(res, data);
  }
);

export const createExample = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { email } = req.body;
    
    // 检查重复
    const existing = await findExampleByEmail(email);
    if (existing) {
      throw createError.conflict('Email already registered', 'email');
    }
    
    const newExample = await createExampleRecord(req.body);
    sendSuccess(res, newExample, 201);
  }
);
```

## ✅ 验收标准

### 错误类系统验证
- [ ] 自定义错误类正确继承和工作
- [ ] 错误工厂函数创建正确的错误类型
- [ ] 错误可以正确序列化为 JSON

### 全局错误处理验证
- [ ] MongoDB 错误正确转换
- [ ] JWT 错误正确处理
- [ ] 开发和生产环境错误格式不同
- [ ] 错误日志正确记录

### 日志系统验证
- [ ] 控制台和文件日志正确输出
- [ ] 日志轮转配置工作正常
- [ ] 不同级别的日志正确分类

## 🧪 测试方法

### 1. 错误处理测试
```bash
# 测试 404 错误
curl http://localhost:3000/nonexistent

# 测试无效 JSON
curl -X POST http://localhost:3000/api/v1/test \
     -H "Content-Type: application/json" \
     -d "invalid json"
```

### 2. 日志测试
```bash
# 检查日志目录
ls -la logs/

# 查看错误日志
tail -f logs/error-*.log

# 查看应用日志
tail -f logs/application-*.log
```

## 🔧 故障排除

### 常见问题
1. **日志文件权限**: 确保应用有写入 logs 目录的权限
2. **错误栈丢失**: 检查错误是否正确继承 Error 类
3. **生产环境泄露信息**: 验证 isOperational 标志使用

### 调试技巧
```typescript
// 添加调试日志
logger.debug('Processing request', { 
  method: req.method, 
  url: req.url, 
  body: req.body 
});
```

## 📚 参考资料

- [Node.js Error Handling Best Practices](https://nodejs.org/api/errors.html)
- [Winston Logger Documentation](https://github.com/winstonjs/winston)
- [Express Error Handling](https://expressjs.com/en/guide/error-handling.html)

---

**💡 提示**: 错误处理是应用稳定性的关键，确保所有异步操作都使用 catchAsync 包装，并且错误信息对用户友好。

**📅 预估时间**: 2-3 小时  
**🔄 下一个任务**: [F05] 健康检查端点