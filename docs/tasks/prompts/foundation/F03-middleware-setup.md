# [F03] 基础中间件设置

## 🎯 任务概述

配置 Express 应用的核心中间件，包括 CORS、安全中间件、请求日志、请求体解析和全局错误处理基础架构。

## 📋 执行背景

**前置任务**: F02 数据库连接配置已完成  
**技术栈**: Express + Morgan + CORS + Helmet + compression  
**目标**: 建立安全、高效的中间件管道  

## 🎯 具体任务

### 1. 安装必要依赖

```bash
# 核心中间件
npm install cors helmet morgan compression cookie-parser express-rate-limit
npm install --save-dev @types/cors @types/morgan @types/compression @types/cookie-parser

# 安全和工具中间件
npm install express-validator express-slow-down hpp
npm install --save-dev @types/hpp
```

### 2. CORS 配置

#### 2.1 创建 CORS 配置模块
```typescript
// server/src/config/cors.ts
import cors, { CorsOptions } from 'cors';
import { env } from './environment';

const allowedOrigins = [
  env.CLIENT_URL,
  'http://localhost:5173', // Vite dev server
  'http://localhost:3000', // 备用开发端口
];

if (env.NODE_ENV === 'development') {
  allowedOrigins.push('http://localhost:*'); // 开发环境允许所有本地端口
}

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // 允许没有 origin 的请求 (例如移动端应用)
    if (!origin) return callback(null, true);
    
    // 检查是否在允许列表中
    if (allowedOrigins.some(allowed => {
      if (allowed.includes('*')) {
        return origin.startsWith('http://localhost:');
      }
      return allowed === origin;
    })) {
      return callback(null, true);
    }
    
    console.warn(`CORS blocked request from origin: ${origin}`);
    callback(new Error('CORS policy violation'));
  },
  credentials: true, // 允许携带认证信息
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With', 
    'Content-Type',
    'Accept',
    'Authorization',
    'Cache-Control',
  ],
  exposedHeaders: ['X-RateLimit-*'], // 暴露速率限制头
  maxAge: 86400, // 24小时预检缓存
};
```

### 3. 安全中间件配置

#### 3.1 创建安全配置
```typescript
// server/src/config/security.ts
import helmet, { HelmetOptions } from 'helmet';
import rateLimit from 'express-rate-limit';
import slowDown from 'express-slow-down';
import hpp from 'hpp';
import { env } from './environment';

// Helmet 安全头配置
export const helmetOptions: HelmetOptions = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", env.CLIENT_URL],
    },
  },
  crossOriginEmbedderPolicy: false, // 为了兼容性暂时禁用
};

// 通用速率限制
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: env.NODE_ENV === 'production' ? 100 : 1000, // 生产环境更严格
  message: {
    error: {
      message: 'Too many requests from this IP, please try again later',
      code: 'RATE_LIMIT_EXCEEDED'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
  // 跳过成功的请求计数
  skipSuccessfulRequests: true,
});

// 认证相关API的严格限制
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: env.NODE_ENV === 'production' ? 5 : 50,
  message: {
    error: {
      message: 'Too many authentication attempts, please try again later',
      code: 'AUTH_RATE_LIMIT_EXCEEDED'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// 慢速化攻击防护
export const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000, // 15分钟
  delayAfter: 10, // 10个请求后开始延迟
  delayMs: 500, // 每次增加500ms延迟
  maxDelayMs: 2000, // 最大延迟2秒
});

// HPP 防护配置
export const hppOptions = {
  whitelist: ['sort', 'fields'] // 允许的重复参数
};
```

### 4. 日志中间件配置

#### 4.1 创建日志配置
```typescript
// server/src/config/logger.ts
import morgan from 'morgan';
import { env } from './environment';

// 自定义 token 定义
morgan.token('id', (req: any) => req.id);
morgan.token('user', (req: any) => req.user?.id || 'anonymous');

// 开发环境日志格式
const developmentFormat = ':method :url :status :res[content-length] - :response-time ms';

// 生产环境日志格式
const productionFormat = ':remote-addr - :user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" - :response-time ms';

export const morganOptions = {
  format: env.NODE_ENV === 'production' ? productionFormat : developmentFormat,
  skip: (req: any, res: any) => {
    // 跳过健康检查和静态资源日志
    if (req.url === '/api/v1/health') return true;
    if (req.url.startsWith('/static')) return true;
    return false;
  }
};

// 请求 ID 中间件
export const requestId = (req: any, res: any, next: any) => {
  req.id = Math.random().toString(36).substring(2, 15);
  res.set('X-Request-Id', req.id);
  next();
};
```

### 5. 集成中间件到应用

#### 5.1 更新 app.ts
```typescript
// server/src/app.ts
import express, { Express, Request, Response, NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import hpp from 'hpp';

// 配置导入
import { corsOptions } from './config/cors';
import { helmetOptions, generalLimiter, speedLimiter, hppOptions } from './config/security';
import { morganOptions, requestId } from './config/logger';

// 路由导入
import healthRoutes from './routes/health.routes';

const app: Express = express();

// 信任代理（在 Railway/Heroku 等平台上很重要）
app.set('trust proxy', 1);

// 1. 安全中间件（最高优先级）
app.use(helmet(helmetOptions));
app.use(cors(corsOptions));
app.use(hpp(hppOptions));

// 2. 请求解析中间件
app.use(compression()); // 响应压缩
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// 3. 日志和监控
app.use(requestId); // 请求 ID
app.use(morgan(morganOptions.format, { skip: morganOptions.skip }));

// 4. 速率限制
app.use('/api/', generalLimiter);
app.use('/api/', speedLimiter);

// 5. API 路由
const API_PREFIX = '/api/v1';
app.use(`${API_PREFIX}`, healthRoutes);

// 6. 404 处理
app.use('*', (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: {
      message: `Route ${req.method} ${req.originalUrl} not found`,
      code: 'ROUTE_NOT_FOUND'
    }
  });
});

// 7. 全局错误处理中间件（将在 F04 中完善）
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled error:', err);
  
  res.status(err.status || 500).json({
    success: false,
    error: {
      message: err.message || 'Internal server error',
      code: err.code || 'INTERNAL_ERROR',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
});

export { app };
```

### 6. 环境变量更新

#### 6.1 更新 .env.example
```bash
# 现有环境变量...
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/health-management-dev
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars
CLIENT_URL=http://localhost:5173

# 新增：安全配置
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
AUTH_RATE_LIMIT_MAX=5

# 新增：日志配置
LOG_LEVEL=info
LOG_FORMAT=combined
```

#### 6.2 更新环境验证
```typescript
// server/src/config/environment.ts - 添加到现有 schema
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.string().regex(/^\d+$/).transform(Number),
  MONGODB_URI: z.string().min(1, 'MongoDB URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT Secret must be at least 32 characters'),
  CLIENT_URL: z.string().url('Must be a valid URL'),
  
  // 新增字段
  RATE_LIMIT_WINDOW_MS: z.string().regex(/^\d+$/).transform(Number).default('900000'),
  RATE_LIMIT_MAX: z.string().regex(/^\d+$/).transform(Number).default('100'),
  AUTH_RATE_LIMIT_MAX: z.string().regex(/^\d+$/).transform(Number).default('5'),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  LOG_FORMAT: z.string().default('combined'),
});
```

### 7. 中间件测试工具

#### 7.1 创建中间件测试脚本
```typescript
// server/src/scripts/testMiddleware.ts
import { Request, Response } from 'express';
import { corsOptions } from '../config/cors';
import { generalLimiter } from '../config/security';

export const testCorsSettings = () => {
  console.log('🧪 Testing CORS configuration...');
  console.log('Allowed origins:', corsOptions.origin);
  console.log('Credentials allowed:', corsOptions.credentials);
  console.log('Allowed methods:', corsOptions.methods);
};

export const testSecurityHeaders = (req: Request, res: Response) => {
  console.log('🛡️ Security headers test:');
  const headers = res.getHeaders();
  
  const securityHeaders = [
    'x-content-type-options',
    'x-frame-options', 
    'x-xss-protection',
    'strict-transport-security',
  ];
  
  securityHeaders.forEach(header => {
    if (headers[header]) {
      console.log(`✅ ${header}: ${headers[header]}`);
    } else {
      console.log(`❌ Missing: ${header}`);
    }
  });
};

if (require.main === module) {
  testCorsSettings();
}
```

## ✅ 验收标准

### 基础中间件验证
- [ ] CORS 配置正确处理跨域请求
- [ ] 安全头正确设置 (helmet)
- [ ] 请求体解析正常工作
- [ ] 压缩中间件启用
- [ ] 请求日志记录正常

### 安全功能验证
- [ ] 速率限制正确工作
- [ ] HPP 防护启用
- [ ] Cookie 解析安全配置
- [ ] 请求 ID 正确生成和传递

### 错误处理验证
- [ ] 404 路由正确返回标准格式
- [ ] 中间件错误能被捕获
- [ ] CORS 错误显示友好信息

## 🧪 测试方法

### 1. 基础功能测试
```bash
# 启动服务器
npm run dev

# 测试 CORS
curl -H "Origin: http://localhost:5173" \
     -H "Access-Control-Request-Method: POST" \
     -H "Access-Control-Request-Headers: Content-Type" \
     -X OPTIONS \
     http://localhost:3000/api/v1/health

# 测试压缩
curl -H "Accept-Encoding: gzip, deflate" \
     http://localhost:3000/api/v1/health
```

### 2. 安全测试
```bash
# 测试速率限制
for i in {1..10}; do
  curl http://localhost:3000/api/v1/health
  echo "Request $i"
done

# 测试安全头
curl -I http://localhost:3000/api/v1/health
```

### 3. 错误处理测试
```bash
# 测试 404
curl http://localhost:3000/nonexistent

# 测试 CORS 拒绝
curl -H "Origin: http://malicious-site.com" \
     http://localhost:3000/api/v1/health
```

## 🔧 故障排除

### 常见问题
1. **CORS 错误**: 检查 CLIENT_URL 环境变量配置
2. **速率限制过严**: 调整开发环境限制参数
3. **安全头冲突**: 检查代理服务器配置
4. **日志过多**: 调整 morgan skip 条件

### 开发建议
```bash
# 禁用某些中间件用于调试
NODE_ENV=development npm run dev

# 查看详细请求日志
DEBUG=express:* npm run dev
```

## 📚 参考资料

- [Express 安全最佳实践](https://expressjs.com/en/advanced/best-practice-security.html)
- [Helmet.js 文档](https://helmetjs.github.io/)
- [CORS 配置指南](https://github.com/expressjs/cors)
- [Morgan 日志格式](https://github.com/expressjs/morgan)

---

**💡 提示**: 中间件的执行顺序很重要，安全中间件应该优先，错误处理中间件应该最后。

**📅 预估时间**: 1.5-2 小时  
**🔄 下一个任务**: [F04] 错误处理系统