# 后端架构文档

## 🎯 架构概述

健康管理系统后端采用 Node.js + Express.js 架构，基于分层设计原则，提供高性能、可扩展、安全的 RESTful API 服务。

## 🏗 技术栈

### 核心框架
- **Node.js 18+**: 运行时环境
- **Express.js**: Web 应用框架
- **TypeScript**: 类型安全的 JavaScript 超集

### 数据存储
- **MongoDB**: 文档型数据库
- **Mongoose**: MongoDB 对象建模库
- **Redis**: 缓存和会话存储（可选）

### 认证授权
- **JSON Web Token (JWT)**: 无状态认证
- **bcrypt**: 密码哈希加密
- **express-rate-limit**: 请求频率限制

### 中间件和工具
- **helmet**: 安全头设置
- **cors**: 跨域资源共享
- **morgan**: HTTP 请求日志
- **compression**: 响应压缩
- **express-validator**: 请求验证（备选）
- **zod**: 数据验证和类型推导

### 开发工具
- **nodemon**: 开发环境自动重启
- **ts-node**: TypeScript 直接执行
- **eslint**: 代码质量检查
- **prettier**: 代码格式化
- **jest**: 单元测试框架

## 📁 项目结构

```
server/
├── src/
│   ├── app.ts                  # Express 应用配置
│   ├── server.ts               # 服务器启动入口
│   ├── config/                 # 配置文件
│   │   ├── database.ts         # 数据库连接配置
│   │   ├── jwt.ts              # JWT 配置
│   │   └── environment.ts      # 环境变量配置
│   ├── controllers/            # 控制器层
│   │   ├── auth.controller.ts
│   │   ├── user.controller.ts
│   │   ├── health.controller.ts
│   │   └── share.controller.ts
│   ├── middleware/             # 中间件
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   ├── validation.middleware.ts
│   │   ├── rateLimiter.middleware.ts
│   │   └── logger.middleware.ts
│   ├── models/                 # 数据模型
│   │   ├── User.model.ts
│   │   ├── Weight.model.ts
│   │   ├── Measurement.model.ts
│   │   ├── Training.model.ts
│   │   ├── Sleep.model.ts
│   │   └── Share.model.ts
│   ├── routes/                 # 路由定义
│   │   ├── index.ts            # 主路由
│   │   ├── auth.routes.ts
│   │   ├── user.routes.ts
│   │   ├── health.routes.ts
│   │   └── share.routes.ts
│   ├── services/               # 业务逻辑层
│   │   ├── auth.service.ts
│   │   ├── user.service.ts
│   │   ├── health.service.ts
│   │   ├── email.service.ts
│   │   └── share.service.ts
│   ├── validators/             # 数据验证 Schema
│   │   ├── auth.validator.ts
│   │   ├── user.validator.ts
│   │   └── health.validator.ts
│   ├── utils/                  # 工具函数
│   │   ├── logger.ts
│   │   ├── response.ts
│   │   ├── encryption.ts
│   │   ├── date.ts
│   │   └── constants.ts
│   ├── types/                  # TypeScript 类型定义
│   │   ├── express.d.ts        # Express 类型扩展
│   │   ├── auth.types.ts
│   │   ├── health.types.ts
│   │   └── common.types.ts
│   └── __tests__/              # 测试文件
│       ├── unit/
│       ├── integration/
│       └── helpers/
├── .env.example                # 环境变量示例
├── .gitignore
├── package.json
├── tsconfig.json               # TypeScript 配置
├── nodemon.json                # Nodemon 配置
└── jest.config.js              # Jest 配置
```

## 🏛 分层架构

### 1. 架构层级

```
┌─────────────────────────────────┐
│        Presentation Layer       │  ← Routes & Controllers
├─────────────────────────────────┤
│         Business Layer          │  ← Services & Business Logic
├─────────────────────────────────┤
│       Data Access Layer         │  ← Models & Database Operations
├─────────────────────────────────┤
│         Database Layer          │  ← MongoDB & Mongoose
└─────────────────────────────────┘
```

### 2. 请求生命周期

```
HTTP Request → Middleware → Router → Controller → Service → Model → Database
                ↑            ↓
         Response ← Middleware ← Error Handling ← Business Logic ← Data Processing
```

## 🛣 路由设计

### 1. 路由结构

```typescript
// routes/index.ts
import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import healthRoutes from './health.routes';
import shareRoutes from './share.routes';

const router = Router();

// API 版本前缀
router.use('/api/v1/auth', authRoutes);
router.use('/api/v1/users', userRoutes);
router.use('/api/v1/health', healthRoutes);
router.use('/api/v1/share', shareRoutes);

export default router;
```

### 2. 路由模块示例

```typescript
// routes/health.routes.ts
import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import { rateLimiter } from '../middleware/rateLimiter.middleware';
import * as healthController from '../controllers/health.controller';
import * as validators from '../validators/health.validator';

const router = Router();

// 所有健康数据路由都需要认证
router.use(authenticate);
router.use(rateLimiter.healthData);

// 体重相关路由
router.get('/weight', healthController.getWeightRecords);
router.post('/weight', 
  validateRequest(validators.createWeightSchema),
  healthController.createWeightRecord
);
router.put('/weight/:id', 
  validateRequest(validators.updateWeightSchema),
  healthController.updateWeightRecord
);
router.delete('/weight/:id', healthController.deleteWeightRecord);

// 围度相关路由
router.get('/measurements', healthController.getMeasurementRecords);
router.post('/measurements',
  validateRequest(validators.createMeasurementSchema),
  healthController.createMeasurementRecord
);

// 训练相关路由
router.get('/training', healthController.getTrainingRecords);
router.post('/training',
  validateRequest(validators.createTrainingSchema),
  healthController.createTrainingRecord
);

// 作息相关路由
router.get('/sleep', healthController.getSleepRecords);
router.post('/sleep',
  validateRequest(validators.createSleepSchema),
  healthController.createSleepRecord
);

// 统计数据
router.get('/stats', healthController.getHealthStats);

export default router;
```

## 🎮 控制器层设计

### 1. 控制器结构

```typescript
// controllers/health.controller.ts
import { Request, Response, NextFunction } from 'express';
import { HealthService } from '../services/health.service';
import { successResponse, paginatedResponse } from '../utils/response';
import { AppError } from '../utils/errors';

export const getWeightRecords = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { page = 1, limit = 20, startDate, endDate } = req.query;
    
    const result = await HealthService.getWeightRecords(userId, {
      page: Number(page),
      limit: Number(limit),
      startDate: startDate as string,
      endDate: endDate as string,
    });
    
    res.json(paginatedResponse(result.data, result.pagination));
  } catch (error) {
    next(error);
  }
};

export const createWeightRecord = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const weightData = req.body;
    
    const result = await HealthService.createWeightRecord(userId, weightData);
    
    res.status(201).json(successResponse(result, 'Weight record created successfully'));
  } catch (error) {
    next(error);
  }
};
```

### 2. 控制器职责

- **请求解析**: 提取请求参数和数据
- **参数验证**: 基础参数检查（详细验证在中间件层）
- **业务调用**: 调用服务层处理业务逻辑
- **响应格式化**: 统一响应格式
- **错误传递**: 将错误传递给错误处理中间件

## 🔧 服务层设计

### 1. 服务层结构

```typescript
// services/health.service.ts
import { Types } from 'mongoose';
import { Weight } from '../models/Weight.model';
import { Measurement } from '../models/Measurement.model';
import { AppError } from '../utils/errors';
import { PaginationOptions, PaginationResult } from '../types/common.types';

export class HealthService {
  static async getWeightRecords(
    userId: Types.ObjectId,
    options: PaginationOptions & {
      startDate?: string;
      endDate?: string;
    }
  ): Promise<PaginationResult<WeightRecord[]>> {
    const { page, limit, startDate, endDate } = options;
    
    // 构建查询条件
    const query: any = { userId };
    
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }
    
    // 执行查询
    const [data, total] = await Promise.all([
      Weight.find(query)
        .sort({ date: -1 })
        .limit(limit)
        .skip((page - 1) * limit)
        .lean()
        .exec(),
      Weight.countDocuments(query)
    ]);
    
    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }
  
  static async createWeightRecord(
    userId: Types.ObjectId,
    weightData: CreateWeightData
  ): Promise<WeightRecord> {
    const { weight, date, unit = 'kg', notes } = weightData;
    
    // 检查是否已存在当天记录
    const existingRecord = await Weight.findOne({
      userId,
      date: new Date(date)
    });
    
    if (existingRecord) {
      // 更新现有记录
      existingRecord.weight = weight;
      existingRecord.unit = unit;
      existingRecord.notes = notes;
      
      const updatedRecord = await existingRecord.save();
      return updatedRecord.toObject();
    } else {
      // 创建新记录
      const newRecord = new Weight({
        userId,
        weight,
        date: new Date(date),
        unit,
        notes
      });
      
      const savedRecord = await newRecord.save();
      return savedRecord.toObject();
    }
  }
  
  static async deleteWeightRecord(
    userId: Types.ObjectId,
    recordId: string
  ): Promise<void> {
    const record = await Weight.findOne({
      _id: recordId,
      userId
    });
    
    if (!record) {
      throw new AppError('Weight record not found', 404, 'RECORD_NOT_FOUND');
    }
    
    await record.deleteOne();
  }
  
  // 统计数据
  static async getWeightStats(
    userId: Types.ObjectId,
    period: 'week' | 'month' | 'quarter' | 'year' = 'month'
  ): Promise<WeightStats> {
    const startDate = this.getPeriodStartDate(period);
    
    const stats = await Weight.aggregate([
      {
        $match: {
          userId,
          date: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
          avgWeight: { $avg: '$weight' },
          minWeight: { $min: '$weight' },
          maxWeight: { $max: '$weight' },
          count: { $sum: 1 },
          latest: { $last: '$weight' },
          earliest: { $first: '$weight' }
        }
      }
    ]);
    
    const result = stats[0] || {
      avgWeight: 0,
      minWeight: 0,
      maxWeight: 0,
      count: 0,
      latest: 0,
      earliest: 0
    };
    
    return {
      ...result,
      change: result.latest - result.earliest,
      changePercent: result.earliest > 0 
        ? ((result.latest - result.earliest) / result.earliest) * 100 
        : 0
    };
  }
  
  private static getPeriodStartDate(period: string): Date {
    const now = new Date();
    const startDate = new Date(now);
    
    switch (period) {
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'quarter':
        startDate.setMonth(now.getMonth() - 3);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
    }
    
    return startDate;
  }
}
```

### 2. 服务层职责

- **业务逻辑**: 核心业务规则实现
- **数据处理**: 数据转换和计算
- **数据访问**: 数据库操作封装
- **事务管理**: 跨模型的数据一致性
- **缓存管理**: 数据缓存策略

## 🛡 中间件设计

### 1. 认证中间件

```typescript
// middleware/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.model';
import { AppError } from '../utils/errors';

interface JwtPayload {
  userId: string;
  email: string;
  iat: number;
  exp: number;
}

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractToken(req);
    
    if (!token) {
      throw new AppError('No token provided', 401, 'NO_TOKEN');
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
    
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      throw new AppError('User not found', 401, 'USER_NOT_FOUND');
    }
    
    // 将用户信息附加到请求对象
    req.user = user;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new AppError('Invalid token', 401, 'INVALID_TOKEN'));
    } else {
      next(error);
    }
  }
};

const extractToken = (req: Request): string | null => {
  const authHeader = req.headers.authorization;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  
  return null;
};

// 可选认证中间件（用于分享链接等）
export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractToken(req);
    
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
      const user = await User.findById(decoded.userId).select('-password');
      
      if (user) {
        req.user = user;
      }
    }
    
    next();
  } catch (error) {
    // 可选认证失败不影响请求继续
    next();
  }
};
```

### 2. 错误处理中间件

```typescript
// middleware/error.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let error = { ...err };
  error.message = err.message;
  
  // 记录错误日志
  logger.error({
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userId: req.user?.id,
  });
  
  // Mongoose 验证错误
  if (err.name === 'ValidationError') {
    const message = Object.values((err as any).errors)
      .map((val: any) => val.message)
      .join(', ');
    error = new AppError(message, 400, 'VALIDATION_ERROR');
  }
  
  // Mongoose 重复键错误
  if ((err as any).code === 11000) {
    const field = Object.keys((err as any).keyValue)[0];
    const message = `${field} already exists`;
    error = new AppError(message, 400, 'DUPLICATE_ERROR');
  }
  
  // Mongoose 类型转换错误
  if (err.name === 'CastError') {
    const message = 'Invalid ID format';
    error = new AppError(message, 400, 'INVALID_ID');
  }
  
  // JWT 错误
  if (err.name === 'JsonWebTokenError') {
    error = new AppError('Invalid token', 401, 'INVALID_TOKEN');
  }
  
  if (err.name === 'TokenExpiredError') {
    error = new AppError('Token expired', 401, 'TOKEN_EXPIRED');
  }
  
  const statusCode = (error as AppError).statusCode || 500;
  const errorCode = (error as AppError).code || 'SERVER_ERROR';
  
  res.status(statusCode).json({
    success: false,
    error: {
      code: errorCode,
      message: error.message || 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && { 
        stack: err.stack 
      }),
    },
  });
};

// 404 处理中间件
export const notFound = (req: Request, res: Response, next: NextFunction): void => {
  const error = new AppError(`Route ${req.originalUrl} not found`, 404, 'ROUTE_NOT_FOUND');
  next(error);
};
```

### 3. 验证中间件

```typescript
// middleware/validation.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError } from 'zod';
import { AppError } from '../utils/errors';

export const validateRequest = (schema: AnyZodObject) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
          code: err.code,
        }));
        
        const appError = new AppError(
          'Validation failed',
          400,
          'VALIDATION_ERROR'
        );
        
        (appError as any).details = errors;
        next(appError);
      } else {
        next(error);
      }
    }
  };
};
```

## 🗄 数据模型设计

### 1. 用户模型

```typescript
// models/User.model.ts
import { Schema, model, Document } from 'mongoose';
import bcrypt from 'bcrypt';

export interface IUser extends Document {
  email: string;
  password: string;
  profile: {
    nickname?: string;
    gender?: 'male' | 'female' | 'other';
    age?: number;
    height?: number;
    targetWeight?: number;
  };
  settings: {
    weightUnit: 'kg' | 'lb';
    heightUnit: 'cm' | 'inch';
    timezone: string;
    language: string;
  };
  isEmailVerified: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  
  // 实例方法
  comparePassword(candidatePassword: string): Promise<boolean>;
  toJSON(): object;
}

const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false, // 默认不返回密码字段
    },
    profile: {
      nickname: {
        type: String,
        trim: true,
        maxlength: 50,
      },
      gender: {
        type: String,
        enum: ['male', 'female', 'other'],
      },
      age: {
        type: Number,
        min: 13,
        max: 120,
      },
      height: {
        type: Number,
        min: 50,
        max: 250,
      },
      targetWeight: {
        type: Number,
        min: 30,
        max: 300,
      },
    },
    settings: {
      weightUnit: {
        type: String,
        enum: ['kg', 'lb'],
        default: 'kg',
      },
      heightUnit: {
        type: String,
        enum: ['cm', 'inch'],
        default: 'cm',
      },
      timezone: {
        type: String,
        default: 'UTC',
      },
      language: {
        type: String,
        default: 'zh-CN',
      },
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    lastLoginAt: Date,
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// 索引
userSchema.index({ email: 1 });
userSchema.index({ createdAt: 1 });

// 中间件：密码哈希
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// 实例方法：密码比较
userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// 实例方法：JSON 序列化
userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;
  return user;
};

export const User = model<IUser>('User', userSchema);
```

### 2. 体重模型

```typescript
// models/Weight.model.ts
import { Schema, model, Document } from 'mongoose';

export interface IWeight extends Document {
  userId: Schema.Types.ObjectId;
  weight: number;
  date: Date;
  unit: 'kg' | 'lb';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const weightSchema = new Schema<IWeight>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    weight: {
      type: Number,
      required: true,
      min: [30, 'Weight must be at least 30kg'],
      max: [300, 'Weight must be less than 300kg'],
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    unit: {
      type: String,
      enum: ['kg', 'lb'],
      default: 'kg',
    },
    notes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// 复合索引：用户ID + 日期（唯一性约束）
weightSchema.index({ userId: 1, date: 1 }, { unique: true });

// 前置中间件：日期标准化
weightSchema.pre('save', function (next) {
  // 将日期标准化为当天的开始时间
  this.date = new Date(this.date.setHours(0, 0, 0, 0));
  next();
});

export const Weight = model<IWeight>('Weight', weightSchema);
```

## 🧪 测试策略

### 1. 测试分层

#### 单元测试
- 服务层逻辑测试
- 工具函数测试
- 中间件测试

```typescript
// __tests__/unit/services/health.service.test.ts
import { HealthService } from '../../../src/services/health.service';
import { Weight } from '../../../src/models/Weight.model';
import { Types } from 'mongoose';

// Mock Mongoose 模型
jest.mock('../../../src/models/Weight.model');

describe('HealthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createWeightRecord', () => {
    test('should create new weight record when no existing record', async () => {
      const userId = new Types.ObjectId();
      const weightData = {
        weight: 75.5,
        date: '2024-01-15',
        unit: 'kg' as const,
        notes: 'Morning weight'
      };

      // Mock 查找现有记录
      (Weight.findOne as jest.Mock).mockResolvedValue(null);
      
      // Mock 创建新记录
      const mockSave = jest.fn().mockResolvedValue({
        toObject: () => ({ ...weightData, userId, _id: new Types.ObjectId() })
      });
      (Weight as any).mockImplementation(() => ({
        save: mockSave
      }));

      const result = await HealthService.createWeightRecord(userId, weightData);

      expect(Weight.findOne).toHaveBeenCalledWith({
        userId,
        date: new Date('2024-01-15')
      });
      expect(mockSave).toHaveBeenCalled();
      expect(result.weight).toBe(75.5);
    });
  });
});
```

#### 集成测试
- API 端点测试
- 数据库集成测试

```typescript
// __tests__/integration/health.routes.test.ts
import request from 'supertest';
import { app } from '../../src/app';
import { connectDB, closeDB } from '../helpers/database';
import { createTestUser, generateToken } from '../helpers/auth';

describe('Health Routes', () => {
  let authToken: string;

  beforeAll(async () => {
    await connectDB();
    const user = await createTestUser();
    authToken = generateToken(user);
  });

  afterAll(async () => {
    await closeDB();
  });

  describe('POST /api/v1/health/weight', () => {
    test('should create weight record with valid data', async () => {
      const weightData = {
        weight: 75.5,
        date: '2024-01-15',
        notes: 'Morning weight'
      };

      const response = await request(app)
        .post('/api/v1/health/weight')
        .set('Authorization', `Bearer ${authToken}`)
        .send(weightData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.weight).toBe(75.5);
    });

    test('should return 400 for invalid weight', async () => {
      const invalidData = {
        weight: 500, // 超出范围
        date: '2024-01-15'
      };

      const response = await request(app)
        .post('/api/v1/health/weight')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });
});
```

### 2. 测试配置

```typescript
// jest.config.js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src', '<rootDir>/__tests__'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  transform: {
    '^.+\\.ts$': 'ts-jest',
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/server.ts',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  setupFilesAfterEnv: ['<rootDir>/__tests__/setup.ts'],
};
```

## 📊 性能优化

### 1. 数据库优化
- 合理的索引设计
- 查询优化
- 连接池管理
- 数据分页

### 2. 缓存策略
- Redis 缓存热点数据
- 查询结果缓存
- 会话缓存

### 3. 请求优化
- 响应压缩
- 静态资源缓存
- 请求频率限制

---

**📋 相关文档**
- [API 设计规范](./api-design.md)
- [数据库设计](../database/README.md)
- [错误处理机制](./error-handling.md)