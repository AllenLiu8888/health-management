# 部署文档

## 🎯 部署概述

健康管理系统采用云原生部署架构，前后端分离，确保高可用性、可扩展性和安全性。

## 🏗 部署架构

### 整体架构图

```
                    ┌─────────────────┐
                    │   用户请求       │
                    └─────────┬───────┘
                              │
                    ┌─────────▼───────┐
                    │  Cloudflare CDN │
                    │  (DNS + SSL)    │
                    └─────────┬───────┘
                              │
                    ┌─────────▼───────┐
                    │  Vercel Edge    │
                    │  (前端静态托管)  │
                    └─────────┬───────┘
                              │ API 请求
                    ┌─────────▼───────┐
                    │  Railway/Heroku │
                    │  (后端应用)     │
                    └─────────┬───────┘
                              │
                    ┌─────────▼───────┐
                    │  MongoDB Atlas  │
                    │  (云数据库)     │
                    └─────────────────┘
```

### 服务组件

| 组件 | 服务商 | 用途 | 成本 |
|------|--------|------|------|
| 前端托管 | Vercel | 静态网站部署 | 免费层 |
| 后端托管 | Railway/Heroku | Node.js 应用 | $5-20/月 |
| 数据库 | MongoDB Atlas | 云数据库 | 免费层-$57/月 |
| CDN | Cloudflare | 全球加速 | 免费层 |
| 监控 | Vercel Analytics | 性能监控 | 免费层 |

## 🌍 环境管理

### 环境分层

#### 1. 开发环境 (Development)
```
前端: http://localhost:5173
后端: http://localhost:3000
数据库: mongodb://localhost:27017/health-dev
```

#### 2. 测试环境 (Staging)
```
前端: https://health-staging.vercel.app
后端: https://health-api-staging.railway.app
数据库: MongoDB Atlas (staging cluster)
```

#### 3. 生产环境 (Production)
```
前端: https://health.yourdomain.com
后端: https://api.yourdomain.com
数据库: MongoDB Atlas (production cluster)
```

### 环境变量管理

#### 前端环境变量 (.env.local)
```bash
# 开发环境
VITE_NODE_ENV=development
VITE_API_URL=http://localhost:3000/api/v1
VITE_SENTRY_DSN=https://...
VITE_GOOGLE_ANALYTICS_ID=G-...

# 生产环境
VITE_NODE_ENV=production
VITE_API_URL=https://api.yourdomain.com/api/v1
VITE_SENTRY_DSN=https://...
VITE_GOOGLE_ANALYTICS_ID=G-...
```

#### 后端环境变量 (.env)
```bash
# 基础配置
NODE_ENV=production
PORT=3000
API_VERSION=v1

# 数据库配置
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/health_prod
MONGODB_MAX_CONNECTIONS=10
MONGODB_MIN_CONNECTIONS=5

# JWT 配置
JWT_SECRET=super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# CORS 配置
CLIENT_URL=https://health.yourdomain.com
ALLOWED_ORIGINS=https://health.yourdomain.com,https://www.yourdomain.com

# 邮件服务 (可选)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=noreply@yourdomain.com
SMTP_PASS=app-specific-password

# 第三方服务
SENTRY_DSN=https://...
REDIS_URL=redis://localhost:6379

# 安全配置
BCRYPT_ROUNDS=10
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX=100
```

## 🚀 前端部署 (Vercel)

### 1. 项目配置

#### vercel.json
```json
{
  "version": 2,
  "name": "health-management",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "installCommand": "npm ci",
  "buildCommand": "npm run build",
  
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "https://api.yourdomain.com/api/$1"
    },
    {
      "handle": "filesystem"
    },
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ],
  
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "no-cache, no-store, must-revalidate"
        }
      ]
    },
    {
      "source": "/assets/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000, immutable"
        }
      ]
    },
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options", 
          "value": "DENY"
        },
        {
          "key": "X-XSS-Protection",
          "value": "1; mode=block"
        }
      ]
    }
  ],
  
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://api.yourdomain.com/api/:path*"
    }
  ]
}
```

### 2. 构建优化

#### vite.config.ts (生产配置)
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  
  build: {
    outDir: 'dist',
    sourcemap: true,
    minify: 'terser',
    
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          ui: ['@headlessui/react', '@heroicons/react'],
          charts: ['recharts'],
          forms: ['react-hook-form', '@hookform/resolvers'],
          utils: ['axios', 'date-fns', 'clsx'],
        },
      },
    },
    
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
  },
  
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version),
  },
});
```

### 3. 部署流程

#### 自动部署 (推荐)
```bash
# 1. 连接 GitHub 仓库到 Vercel
# 2. 配置环境变量
# 3. 每次推送到 main 分支自动触发部署

# 手动部署
npx vercel --prod
```

#### 部署检查清单
- [ ] 环境变量配置正确
- [ ] API 端点配置正确
- [ ] CDN 缓存策略设置
- [ ] 自定义域名配置
- [ ] SSL 证书启用
- [ ] 安全头配置

## 🛠 后端部署 (Railway)

### 1. 项目配置

#### railway.toml
```toml
[build]
builder = "nixpacks"
buildCommand = "npm ci && npm run build"
watchPatterns = ["**/*.ts", "**/*.js", "package.json"]

[deploy]
startCommand = "npm start"
healthcheckPath = "/api/v1/health"
healthcheckTimeout = 300
restartPolicyType = "on_failure"
restartPolicyMaxRetries = 10

[environments.production]
[environments.production.variables]
NODE_ENV = "production"

[environments.staging]
[environments.staging.variables]
NODE_ENV = "staging"
```

#### Dockerfile (可选，用于更精确控制)
```dockerfile
FROM node:18-alpine

WORKDIR /app

# 复制包文件
COPY package*.json ./
RUN npm ci --only=production

# 复制源代码
COPY . .

# 构建应用
RUN npm run build

# 暴露端口
EXPOSE 3000

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/api/v1/health || exit 1

# 启动应用
CMD ["npm", "start"]
```

### 2. 部署优化

#### package.json (生产脚本)
```json
{
  "scripts": {
    "start": "node dist/server.js",
    "build": "tsc",
    "postbuild": "cp -r src/assets dist/ 2>/dev/null || true",
    "start:prod": "NODE_ENV=production node dist/server.js",
    "migrate": "node dist/scripts/migrate.js"
  },
  "engines": {
    "node": ">=18.0.0",
    "npm": ">=8.0.0"
  }
}
```

#### 生产配置 (config/production.ts)
```typescript
export const productionConfig = {
  server: {
    port: process.env.PORT || 3000,
    host: '0.0.0.0',
    keepAliveTimeout: 61000,
    headersTimeout: 65000,
  },
  
  database: {
    uri: process.env.MONGODB_URI!,
    options: {
      maxPoolSize: 10,
      minPoolSize: 5,
      maxIdleTimeMS: 30000,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      bufferMaxEntries: 0,
      bufferCommands: false,
      useNewUrlParser: true,
      useUnifiedTopology: true,
    },
  },
  
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || [],
    credentials: true,
    optionsSuccessStatus: 200,
  },
  
  security: {
    rateLimiting: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // requests per window
    },
    jwt: {
      secret: process.env.JWT_SECRET!,
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    },
  },
};
```

### 3. 部署流程

#### 使用 Railway CLI
```bash
# 1. 安装 Railway CLI
npm install -g @railway/cli

# 2. 登录
railway login

# 3. 初始化项目
railway init

# 4. 部署
railway up

# 5. 设置域名
railway domain
```

#### CI/CD 配置 (GitHub Actions)
```yaml
name: Deploy to Railway

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
          cache-dependency-path: server/package-lock.json
      
      - name: Install dependencies
        run: |
          cd server
          npm ci
      
      - name: Run tests
        run: |
          cd server
          npm test
      
      - name: Deploy to Railway
        uses: railway/cli@v2
        with:
          command: 'up --service backend'
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
```

## 🗄 数据库部署 (MongoDB Atlas)

### 1. 集群配置

#### 生产集群设置
```
集群层级: M10 (推荐最小生产规格)
区域: 选择最接近用户的区域
副本集: 3节点 (高可用)
备份: 自动备份 + 点时间恢复
监控: 启用性能顾问和实时监控
```

#### 网络安全配置
```
IP 白名单:
- 0.0.0.0/0 (开发期间，生产环境需要限制)
- Railway/Heroku 出站 IP 地址

数据库用户:
- 生产用户: health_prod (readWrite 权限)
- 只读用户: health_reader (read 权限)
- 备份用户: health_backup (backup 权限)
```

### 2. 连接配置

#### 连接字符串优化
```typescript
const MONGODB_URI = `mongodb+srv://${username}:${password}@${cluster}.mongodb.net/${database}?retryWrites=true&w=majority&maxPoolSize=50&wtimeoutMS=2500&ssl=true`;

const connectionOptions = {
  maxPoolSize: 50,
  minPoolSize: 5,
  maxIdleTimeMS: 30000,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  family: 4, // 强制使用 IPv4
};
```

### 3. 数据迁移策略

#### 迁移脚本示例
```javascript
// scripts/migrate.js
const { MongoClient } = require('mongodb');

async function migrate() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db();
    
    // 版本检查
    const version = await db.collection('migrations').findOne({ _id: 'version' });
    
    if (!version || version.value < 1) {
      console.log('Running migration 1...');
      await migration1(db);
      await db.collection('migrations').updateOne(
        { _id: 'version' },
        { $set: { value: 1 } },
        { upsert: true }
      );
    }
    
    console.log('Migrations completed');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

async function migration1(db) {
  // 添加索引
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('weights').createIndex({ userId: 1, date: 1 }, { unique: true });
  // ... 其他迁移操作
}

if (require.main === module) {
  migrate();
}
```

## 🔄 CI/CD 流程

### GitHub Actions 完整配置

```yaml
name: Health Management CI/CD

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

env:
  NODE_VERSION: '18'

jobs:
  test-frontend:
    name: Frontend Tests
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
          cache-dependency-path: client/package-lock.json
      
      - name: Install dependencies
        run: |
          cd client
          npm ci
      
      - name: Run linting
        run: |
          cd client
          npm run lint
      
      - name: Run tests
        run: |
          cd client
          npm run test:ci
      
      - name: Build
        run: |
          cd client
          npm run build

  test-backend:
    name: Backend Tests
    runs-on: ubuntu-latest
    
    services:
      mongodb:
        image: mongo:6.0
        ports:
          - 27017:27017
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
          cache-dependency-path: server/package-lock.json
      
      - name: Install dependencies
        run: |
          cd server
          npm ci
      
      - name: Run linting
        run: |
          cd server
          npm run lint
      
      - name: Run tests
        run: |
          cd server
          npm test
        env:
          MONGODB_URI: mongodb://localhost:27017/health_test
          JWT_SECRET: test_secret
      
      - name: Build
        run: |
          cd server
          npm run build

  deploy-frontend:
    name: Deploy Frontend
    needs: [test-frontend, test-backend]
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
          working-directory: client

  deploy-backend:
    name: Deploy Backend
    needs: [test-frontend, test-backend]
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Deploy to Railway
        run: |
          npm install -g @railway/cli
          railway up --service backend
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}

  notify:
    name: Notify Deployment
    needs: [deploy-frontend, deploy-backend]
    runs-on: ubuntu-latest
    if: always()
    
    steps:
      - name: Notify Success
        if: needs.deploy-frontend.result == 'success' && needs.deploy-backend.result == 'success'
        run: |
          echo "✅ Deployment successful!"
          # 这里可以添加 Slack/Discord 通知
      
      - name: Notify Failure
        if: needs.deploy-frontend.result == 'failure' || needs.deploy-backend.result == 'failure'
        run: |
          echo "❌ Deployment failed!"
          # 这里可以添加失败通知
```

## 📊 监控和日志

### 1. 应用监控

#### Sentry 错误监控
```typescript
// 前端监控配置
import * as Sentry from '@sentry/react';

Sentry.init({
  dsn: process.env.VITE_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  integrations: [
    new Sentry.BrowserTracing(),
  ],
  tracesSampleRate: 0.1,
  beforeSend(event) {
    // 过滤敏感信息
    if (event.exception) {
      const error = event.exception.values?.[0];
      if (error?.stacktrace?.frames) {
        error.stacktrace.frames = error.stacktrace.frames.map(frame => ({
          ...frame,
          vars: undefined, // 移除变量信息
        }));
      }
    }
    return event;
  },
});

// 后端监控配置
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1,
  beforeSend(event) {
    // 过滤敏感数据
    if (event.request) {
      event.request.data = '[Filtered]';
      event.request.headers = undefined;
    }
    return event;
  },
});
```

### 2. 性能监控

#### Web Vitals 监控
```typescript
// src/utils/analytics.ts
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

function sendToAnalytics({ name, value, id }: any) {
  // 发送到分析服务
  if (window.gtag) {
    window.gtag('event', name, {
      event_category: 'Web Vitals',
      event_label: id,
      value: Math.round(name === 'CLS' ? value * 1000 : value),
    });
  }
}

getCLS(sendToAnalytics);
getFID(sendToAnalytics);
getFCP(sendToAnalytics);
getLCP(sendToAnalytics);
getTTFB(sendToAnalytics);
```

### 3. 日志管理

#### 结构化日志
```typescript
// utils/logger.ts
import winston from 'winston';

export const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

// 生产环境添加云日志服务
if (process.env.NODE_ENV === 'production') {
  // 例如：Logtail, Papertrail, CloudWatch 等
}
```

## 🔐 安全配置

### 1. SSL/TLS 配置

#### Cloudflare 安全设置
```
SSL/TLS 模式: Full (Strict)
最小 TLS 版本: 1.2
HSTS: 启用 (max-age=31536000; includeSubDomains; preload)
安全头: 启用 X-Content-Type-Options, X-Frame-Options, X-XSS-Protection
```

### 2. 环境隔离

#### 生产环境安全检查清单
- [ ] 所有密钥使用环境变量
- [ ] 数据库连接使用 SSL
- [ ] API 启用 CORS 限制
- [ ] 启用请求频率限制
- [ ] 配置安全 HTTP 头
- [ ] 启用日志监控
- [ ] 配置备份策略
- [ ] 设置监控告警

## 🚀 部署检查清单

### 预部署检查
- [ ] 所有测试通过
- [ ] 代码经过 code review
- [ ] 环境变量配置完成
- [ ] 数据库迁移脚本准备
- [ ] 监控和日志配置
- [ ] 备份策略确认

### 部署执行
- [ ] 数据库备份
- [ ] 执行数据库迁移
- [ ] 部署后端服务
- [ ] 部署前端应用
- [ ] 验证服务健康状态
- [ ] 执行冒烟测试

### 部署后验证
- [ ] 应用访问正常
- [ ] 关键功能测试
- [ ] 性能指标正常
- [ ] 错误率监控
- [ ] 日志输出正常
- [ ] 监控告警配置

---

**📋 相关文档**
- [环境配置](./environments.md)
- [CI/CD 流水线](./ci-cd.md)
- [监控和日志](./monitoring.md)