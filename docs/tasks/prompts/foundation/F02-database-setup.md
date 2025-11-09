# [F02] 数据库连接配置

## 🎯 任务概述

配置 MongoDB 数据库连接，建立数据库操作基础架构，包括连接池管理、环境配置和基础的数据库操作工具。

## 📋 执行背景

**前置任务**: F01 项目环境搭建已完成  
**数据库**: MongoDB (本地开发 + MongoDB Atlas 生产)  
**ODM**: Mongoose  
**目标**: 建立稳定、安全的数据库连接架构  

## 🎯 具体任务

### 1. 环境变量配置

#### 1.1 创建环境配置验证
```typescript
// server/src/config/environment.ts
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.string().regex(/^\d+$/).transform(Number),
  MONGODB_URI: z.string().min(1, 'MongoDB URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT Secret must be at least 32 characters'),
  CLIENT_URL: z.string().url('Must be a valid URL'),
});

export const validateEnv = () => {
  const parsed = envSchema.safeParse(process.env);
  
  if (!parsed.success) {
    console.error('❌ Invalid environment variables:', parsed.error.flatten());
    process.exit(1);
  }
  
  return parsed.data;
};

export const env = validateEnv();
```

#### 1.2 更新 .env.example
```bash
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/health-management-dev
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars
CLIENT_URL=http://localhost:5173
```

### 2. 数据库连接配置

#### 2.1 创建数据库连接模块
```typescript
// server/src/config/database.ts
import mongoose from 'mongoose';
import { env } from './environment';

interface ConnectionOptions {
  maxPoolSize?: number;
  minPoolSize?: number;
  maxIdleTimeMS?: number;
  serverSelectionTimeoutMS?: number;
  socketTimeoutMS?: number;
}

const getConnectionOptions = (): ConnectionOptions => {
  const baseOptions: ConnectionOptions = {
    maxPoolSize: 10,
    minPoolSize: 5,
    maxIdleTimeMS: 30000,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  };

  if (env.NODE_ENV === 'production') {
    return {
      ...baseOptions,
      maxPoolSize: 50,
      minPoolSize: 10,
    };
  }

  return baseOptions;
};

export const connectDB = async (): Promise<void> => {
  const maxRetries = 5;
  let retries = 0;

  while (retries < maxRetries) {
    try {
      const options = getConnectionOptions();
      
      await mongoose.connect(env.MONGODB_URI, options);
      
      console.log('✅ MongoDB connected successfully');
      console.log(`📍 Database: ${mongoose.connection.name}`);
      console.log(`🌐 Host: ${mongoose.connection.host}:${mongoose.connection.port}`);
      
      // 监听连接事件
      mongoose.connection.on('error', (err) => {
        console.error('❌ MongoDB connection error:', err);
      });
      
      mongoose.connection.on('disconnected', () => {
        console.warn('⚠️ MongoDB disconnected');
      });
      
      break;
    } catch (error) {
      retries++;
      console.error(`❌ MongoDB connection attempt ${retries} failed:`, error.message);
      
      if (retries === maxRetries) {
        console.error('💥 Could not connect to MongoDB after maximum retries');
        process.exit(1);
      }
      
      // 等待 5 秒后重试
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
};

export const disconnectDB = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    console.log('✅ MongoDB disconnected successfully');
  } catch (error) {
    console.error('❌ Error disconnecting from MongoDB:', error);
  }
};

// 优雅关闭处理
process.on('SIGINT', async () => {
  console.log('\\n🛑 Received SIGINT, closing MongoDB connection...');
  await disconnectDB();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\\n🛑 Received SIGTERM, closing MongoDB connection...');
  await disconnectDB();
  process.exit(0);
});
```

### 3. 基础数据库工具

#### 3.1 创建数据库操作基类
```typescript
// server/src/utils/database.ts
import { Document, Model, FilterQuery, UpdateQuery } from 'mongoose';

export interface PaginationOptions {
  page: number;
  limit: number;
  sort?: string;
}

export interface PaginationResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export class BaseRepository<T extends Document> {
  constructor(private model: Model<T>) {}

  async findById(id: string): Promise<T | null> {
    return this.model.findById(id).lean();
  }

  async findOne(filter: FilterQuery<T>): Promise<T | null> {
    return this.model.findOne(filter).lean();
  }

  async find(
    filter: FilterQuery<T> = {},
    options: PaginationOptions
  ): Promise<PaginationResult<T>> {
    const { page, limit, sort = '-createdAt' } = options;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.model
        .find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      this.model.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  async create(data: Partial<T>): Promise<T> {
    const document = new this.model(data);
    const saved = await document.save();
    return saved.toObject();
  }

  async updateById(id: string, update: UpdateQuery<T>): Promise<T | null> {
    return this.model
      .findByIdAndUpdate(id, update, { new: true, runValidators: true })
      .lean();
  }

  async deleteById(id: string): Promise<boolean> {
    const result = await this.model.findByIdAndDelete(id);
    return !!result;
  }
}
```

### 4. 应用集成

#### 4.1 更新 server.ts
```typescript
// server/src/server.ts
import dotenv from 'dotenv';
dotenv.config();

import { connectDB } from './config/database';
import { app } from './app';
import { env } from './config/environment';

const startServer = async (): Promise<void> => {
  try {
    // 连接数据库
    await connectDB();
    
    // 启动服务器
    const server = app.listen(env.PORT, () => {
      console.log('🚀 Server is running');
      console.log(`📍 Environment: ${env.NODE_ENV}`);
      console.log(`🌐 URL: http://localhost:${env.PORT}`);
      console.log(`🔗 API: http://localhost:${env.PORT}/api/v1`);
    });

    // 优雅关闭
    const gracefulShutdown = (signal: string) => {
      console.log(`\\n🛑 Received ${signal}, shutting down gracefully...`);
      server.close(() => {
        console.log('✅ Server closed successfully');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    
  } catch (error) {
    console.error('💥 Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
```

#### 4.2 创建健康检查端点
```typescript
// server/src/routes/health.routes.ts
import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';

const router = Router();

router.get('/health', async (req: Request, res: Response) => {
  const healthcheck = {
    uptime: process.uptime(),
    message: 'OK',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV,
    database: 'unknown',
    memory: process.memoryUsage(),
  };

  try {
    // 检查数据库连接
    const dbState = mongoose.connection.readyState;
    const states = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };
    
    if (dbState === 1) {
      await mongoose.connection.db.admin().ping();
      healthcheck.database = 'connected';
    } else {
      healthcheck.database = states[dbState] || 'unknown';
    }
    
    res.status(200).json({
      success: true,
      data: healthcheck
    });
  } catch (error) {
    healthcheck.database = 'error';
    res.status(503).json({
      success: false,
      error: {
        message: 'Service temporarily unavailable',
        code: 'SERVICE_UNAVAILABLE'
      },
      data: healthcheck
    });
  }
});

export default router;
```

### 5. 开发工具配置

#### 5.1 数据库开发脚本
```json
// server/package.json scripts 新增
{
  "scripts": {
    "db:reset": "node -e \"require('./dist/scripts/resetDb.js')\"",
    "db:seed": "node -e \"require('./dist/scripts/seedDb.js')\"",
    "db:migrate": "node -e \"require('./dist/scripts/migrate.js')\""
  }
}
```

#### 5.2 创建数据库重置脚本
```typescript
// server/src/scripts/resetDb.ts
import { connectDB, disconnectDB } from '../config/database';
import mongoose from 'mongoose';

const resetDatabase = async () => {
  try {
    await connectDB();
    
    console.log('🗑️ Dropping database...');
    await mongoose.connection.db.dropDatabase();
    
    console.log('✅ Database reset successfully');
    
    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error('❌ Database reset failed:', error);
    process.exit(1);
  }
};

if (require.main === module) {
  resetDatabase();
}
```

## ✅ 验收标准

### 基础连接验证
- [ ] 数据库连接成功建立
- [ ] 健康检查端点返回正确状态
- [ ] 环境变量验证正常工作
- [ ] 连接池配置生效

### 功能验证
- [ ] `GET /api/v1/health` 返回数据库连接状态
- [ ] 数据库断开重连机制正常
- [ ] 优雅关闭流程正常
- [ ] 开发脚本可以正常执行

### 错误处理验证
- [ ] 无效 MongoDB URI 时应用正确退出
- [ ] 连接失败时显示清晰错误信息
- [ ] 环境变量缺失时显示验证错误

## 🧪 测试方法

### 1. 连接测试
```bash
# 启动服务器
npm run dev

# 测试健康检查
curl http://localhost:3000/api/v1/health
```

### 2. 环境变量测试
```bash
# 测试缺失环境变量
mv server/.env server/.env.backup
npm run dev  # 应该显示验证错误

# 恢复环境变量
mv server/.env.backup server/.env
```

### 3. 数据库重置测试
```bash
# 重置数据库
npm run db:reset
```

## 🔧 故障排除

### 常见问题
1. **连接超时**: 检查 MongoDB 服务是否启动
2. **认证失败**: 验证用户名密码和权限
3. **环境变量错误**: 检查 .env 文件格式和内容

### MongoDB 本地安装
```bash
# macOS (Homebrew)
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community

# 验证安装
mongo --eval 'db.runCommand({ connectionStatus: 1 })'
```

## 📚 参考资料

- [数据库设计文档](../../database/README.md)
- [Mongoose 官方文档](https://mongoosejs.com/docs/)
- [MongoDB 连接最佳实践](https://docs.mongodb.com/drivers/node/master/fundamentals/connection/)

---

**💡 提示**: 数据库连接是应用的基础架构，确保配置稳定可靠，特别注意生产环境的连接池和安全配置。

**📅 预估时间**: 1-2 小时  
**🔄 下一个任务**: [F03] 基础中间件设置