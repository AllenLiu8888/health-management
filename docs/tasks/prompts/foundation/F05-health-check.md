# [F05] 健康检查端点

## 🎯 任务概述

创建完善的应用健康检查系统，包括基础健康状态、数据库连接状态、系统资源监控和依赖服务检查，为生产环境监控和负载均衡提供支持。

## 📋 执行背景

**前置任务**: F04 错误处理系统已完成  
**技术栈**: Express + MongoDB + 系统监控  
**目标**: 建立全面的应用健康监控端点  

## 🎯 具体任务

### 1. 健康检查数据模型

#### 1.1 定义健康检查接口
```typescript
// server/src/types/health.types.ts
export interface HealthStatus {
  status: 'healthy' | 'unhealthy' | 'degraded';
  timestamp: string;
  uptime: number;
  environment: string;
  version: string;
  services: ServiceStatus;
  system: SystemMetrics;
  checks: HealthCheck[];
}

export interface ServiceStatus {
  database: {
    status: 'connected' | 'disconnected' | 'error';
    responseTime?: number;
    details?: string;
  };
  external?: {
    [serviceName: string]: {
      status: 'available' | 'unavailable' | 'timeout';
      responseTime?: number;
      details?: string;
    };
  };
}

export interface SystemMetrics {
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  cpu: {
    usage: number;
  };
  disk?: {
    used: number;
    total: number;
    percentage: number;
  };
}

export interface HealthCheck {
  name: string;
  status: 'pass' | 'fail' | 'warn';
  responseTime: number;
  details?: any;
  error?: string;
}
```

### 2. 健康检查服务

#### 2.1 创建健康检查服务
```typescript
// server/src/services/health.service.ts
import mongoose from 'mongoose';
import { performance } from 'perf_hooks';
import { 
  HealthStatus, 
  ServiceStatus, 
  SystemMetrics, 
  HealthCheck 
} from '../types/health.types';
import { logger } from '../utils/logger';
import { env } from '../config/environment';

export class HealthService {
  private packageInfo: any;

  constructor() {
    // 读取 package.json 信息
    try {
      this.packageInfo = require('../../../package.json');
    } catch (error) {
      this.packageInfo = { version: '1.0.0' };
    }
  }

  async getHealthStatus(): Promise<HealthStatus> {
    const startTime = performance.now();
    
    const [services, systemMetrics, checks] = await Promise.allSettled([
      this.checkServices(),
      this.getSystemMetrics(),
      this.runHealthChecks(),
    ]);

    const overallStatus = this.determineOverallStatus(
      services.status === 'fulfilled' ? services.value : {} as ServiceStatus,
      checks.status === 'fulfilled' ? checks.value : []
    );

    const healthStatus: HealthStatus = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: env.NODE_ENV,
      version: this.packageInfo.version,
      services: services.status === 'fulfilled' ? services.value : {} as ServiceStatus,
      system: systemMetrics.status === 'fulfilled' ? systemMetrics.value : {} as SystemMetrics,
      checks: checks.status === 'fulfilled' ? checks.value : [],
    };

    const totalTime = performance.now() - startTime;
    logger.debug('Health check completed', { 
      status: overallStatus, 
      responseTime: totalTime 
    });

    return healthStatus;
  }

  private async checkServices(): Promise<ServiceStatus> {
    const services: ServiceStatus = {
      database: await this.checkDatabase(),
    };

    return services;
  }

  private async checkDatabase(): Promise<ServiceStatus['database']> {
    const startTime = performance.now();
    
    try {
      const state = mongoose.connection.readyState;
      
      if (state !== 1) {
        return {
          status: 'disconnected',
          details: `Connection state: ${this.getConnectionStateText(state)}`,
        };
      }

      // 执行简单的 ping 测试
      await mongoose.connection.db.admin().ping();
      
      const responseTime = performance.now() - startTime;
      
      return {
        status: 'connected',
        responseTime: Math.round(responseTime),
        details: `Database: ${mongoose.connection.name}`,
      };
    } catch (error) {
      const responseTime = performance.now() - startTime;
      logger.error('Database health check failed:', error);
      
      return {
        status: 'error',
        responseTime: Math.round(responseTime),
        details: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private getConnectionStateText(state: number): string {
    const states = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };
    return states[state as keyof typeof states] || 'unknown';
  }

  private async getSystemMetrics(): Promise<SystemMetrics> {
    const memoryUsage = process.memoryUsage();
    
    return {
      memory: {
        used: Math.round(memoryUsage.rss / 1024 / 1024), // MB
        total: Math.round(memoryUsage.heapTotal / 1024 / 1024), // MB
        percentage: Math.round(
          (memoryUsage.rss / (memoryUsage.rss + memoryUsage.heapTotal)) * 100
        ),
      },
      cpu: {
        usage: await this.getCpuUsage(),
      },
    };
  }

  private async getCpuUsage(): Promise<number> {
    return new Promise((resolve) => {
      const startTime = process.hrtime();
      const startUsage = process.cpuUsage();

      setTimeout(() => {
        const currentUsage = process.cpuUsage(startUsage);
        const currentTime = process.hrtime(startTime);
        
        const totalTime = currentTime[0] * 1000000 + currentTime[1] / 1000; // microseconds
        const totalUsage = currentUsage.user + currentUsage.system;
        
        const cpuPercent = (totalUsage / totalTime) * 100;
        resolve(Math.round(cpuPercent * 100) / 100); // 保留两位小数
      }, 100);
    });
  }

  private async runHealthChecks(): Promise<HealthCheck[]> {
    const checks: HealthCheck[] = [];

    // 内存使用检查
    checks.push(await this.checkMemoryUsage());
    
    // 数据库连接检查
    checks.push(await this.checkDatabaseConnection());
    
    // 响应时间检查
    checks.push(await this.checkResponseTime());

    return checks;
  }

  private async checkMemoryUsage(): Promise<HealthCheck> {
    const startTime = performance.now();
    const memoryUsage = process.memoryUsage();
    const usedMB = Math.round(memoryUsage.rss / 1024 / 1024);
    const responseTime = performance.now() - startTime;

    let status: 'pass' | 'warn' | 'fail' = 'pass';
    let details = `Memory usage: ${usedMB} MB`;

    if (usedMB > 1000) { // 1GB
      status = 'fail';
      details += ' (Critical: >1GB)';
    } else if (usedMB > 500) { // 500MB
      status = 'warn';
      details += ' (Warning: >500MB)';
    }

    return {
      name: 'memory-usage',
      status,
      responseTime: Math.round(responseTime),
      details,
    };
  }

  private async checkDatabaseConnection(): Promise<HealthCheck> {
    const startTime = performance.now();
    
    try {
      await mongoose.connection.db.admin().ping();
      const responseTime = performance.now() - startTime;
      
      let status: 'pass' | 'warn' | 'fail' = 'pass';
      if (responseTime > 1000) {
        status = 'warn';
      }

      return {
        name: 'database-connection',
        status,
        responseTime: Math.round(responseTime),
        details: `Database ping successful`,
      };
    } catch (error) {
      const responseTime = performance.now() - startTime;
      
      return {
        name: 'database-connection',
        status: 'fail',
        responseTime: Math.round(responseTime),
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private async checkResponseTime(): Promise<HealthCheck> {
    const startTime = performance.now();
    
    // 模拟简单的响应时间测试
    await new Promise(resolve => setTimeout(resolve, 10));
    
    const responseTime = performance.now() - startTime;
    
    let status: 'pass' | 'warn' | 'fail' = 'pass';
    if (responseTime > 500) {
      status = 'fail';
    } else if (responseTime > 200) {
      status = 'warn';
    }

    return {
      name: 'response-time',
      status,
      responseTime: Math.round(responseTime),
      details: `System response time check`,
    };
  }

  private determineOverallStatus(
    services: ServiceStatus,
    checks: HealthCheck[]
  ): 'healthy' | 'unhealthy' | 'degraded' {
    // 检查关键服务
    if (services.database?.status === 'error' || services.database?.status === 'disconnected') {
      return 'unhealthy';
    }

    // 检查健康检查结果
    const failedChecks = checks.filter(check => check.status === 'fail');
    const warnChecks = checks.filter(check => check.status === 'warn');

    if (failedChecks.length > 0) {
      return 'unhealthy';
    }

    if (warnChecks.length > 0 || services.database?.responseTime && services.database.responseTime > 1000) {
      return 'degraded';
    }

    return 'healthy';
  }

  // 简化的健康检查（用于负载均衡器）
  async getSimpleHealthStatus(): Promise<{ status: string; timestamp: string }> {
    try {
      const dbState = mongoose.connection.readyState;
      const status = dbState === 1 ? 'healthy' : 'unhealthy';
      
      return {
        status,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
      };
    }
  }
}
```

### 3. 健康检查控制器

#### 3.1 创建健康检查控制器
```typescript
// server/src/controllers/health.controller.ts
import { Request, Response } from 'express';
import { HealthService } from '../services/health.service';
import { catchAsync } from '../utils/catchAsync';
import { sendSuccess } from '../utils/response';
import { logger } from '../utils/logger';

const healthService = new HealthService();

// 详细健康检查端点
export const getHealthStatus = catchAsync(
  async (req: Request, res: Response) => {
    const healthStatus = await healthService.getHealthStatus();
    
    const statusCode = healthStatus.status === 'healthy' 
      ? 200 
      : healthStatus.status === 'degraded' 
        ? 200 
        : 503;
    
    // 记录非健康状态
    if (healthStatus.status !== 'healthy') {
      logger.warn('Application health status is not healthy', {
        status: healthStatus.status,
        checks: healthStatus.checks.filter(check => check.status !== 'pass'),
      });
    }

    sendSuccess(res, healthStatus, statusCode);
  }
);

// 简化健康检查端点（用于负载均衡器）
export const getSimpleHealth = catchAsync(
  async (req: Request, res: Response) => {
    const healthStatus = await healthService.getSimpleHealthStatus();
    
    const statusCode = healthStatus.status === 'healthy' ? 200 : 503;
    
    res.status(statusCode).json(healthStatus);
  }
);

// 存活检查端点
export const getLivenessProbe = catchAsync(
  async (req: Request, res: Response) => {
    // 简单检查应用是否运行
    res.status(200).json({
      status: 'alive',
      timestamp: new Date().toISOString(),
    });
  }
);

// 就绪检查端点
export const getReadinessProbe = catchAsync(
  async (req: Request, res: Response) => {
    try {
      // 检查关键依赖是否就绪
      const dbState = mongoose.connection.readyState;
      
      if (dbState !== 1) {
        return res.status(503).json({
          status: 'not-ready',
          reason: 'Database not connected',
          timestamp: new Date().toISOString(),
        });
      }

      res.status(200).json({
        status: 'ready',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      res.status(503).json({
        status: 'not-ready',
        reason: 'Service dependencies unavailable',
        timestamp: new Date().toISOString(),
      });
    }
  }
);
```

### 4. 健康检查路由

#### 4.1 更新健康检查路由
```typescript
// server/src/routes/health.routes.ts
import { Router } from 'express';
import {
  getHealthStatus,
  getSimpleHealth,
  getLivenessProbe,
  getReadinessProbe,
} from '../controllers/health.controller';

const router = Router();

// 详细健康检查 - 用于监控面板
router.get('/health', getHealthStatus);

// 简单健康检查 - 用于负载均衡器
router.get('/health/simple', getSimpleHealth);

// Kubernetes 风格的探针
router.get('/health/live', getLivenessProbe);   // 存活探针
router.get('/health/ready', getReadinessProbe); // 就绪探针

// 兼容性端点
router.get('/ping', (req, res) => {
  res.status(200).json({
    message: 'pong',
    timestamp: new Date().toISOString(),
  });
});

export default router;
```

### 5. 健康检查中间件

#### 5.1 创建健康监控中间件
```typescript
// server/src/middleware/healthMonitor.ts
import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

interface RequestMetrics {
  totalRequests: number;
  errorCount: number;
  averageResponseTime: number;
  lastReset: Date;
}

class HealthMonitor {
  private metrics: RequestMetrics = {
    totalRequests: 0,
    errorCount: 0,
    averageResponseTime: 0,
    lastReset: new Date(),
  };

  private responseTimes: number[] = [];
  private readonly maxSamples = 1000;

  recordRequest(responseTime: number, hasError: boolean = false) {
    this.metrics.totalRequests++;
    
    if (hasError) {
      this.metrics.errorCount++;
    }

    // 记录响应时间
    this.responseTimes.push(responseTime);
    if (this.responseTimes.length > this.maxSamples) {
      this.responseTimes.shift();
    }

    // 计算平均响应时间
    this.metrics.averageResponseTime = 
      this.responseTimes.reduce((a, b) => a + b, 0) / this.responseTimes.length;

    // 每小时重置指标
    const hoursSinceReset = 
      (Date.now() - this.metrics.lastReset.getTime()) / (1000 * 60 * 60);
    
    if (hoursSinceReset >= 1) {
      this.resetMetrics();
    }
  }

  private resetMetrics() {
    this.metrics = {
      totalRequests: 0,
      errorCount: 0,
      averageResponseTime: 0,
      lastReset: new Date(),
    };
    this.responseTimes = [];
  }

  getMetrics(): RequestMetrics {
    return { ...this.metrics };
  }

  getErrorRate(): number {
    return this.metrics.totalRequests > 0 
      ? (this.metrics.errorCount / this.metrics.totalRequests) * 100 
      : 0;
  }
}

const healthMonitor = new HealthMonitor();

export const requestMetricsMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const startTime = Date.now();

  // 监听响应完成
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    const hasError = res.statusCode >= 400;
    
    healthMonitor.recordRequest(responseTime, hasError);

    // 记录慢请求
    if (responseTime > 5000) { // 5秒
      logger.warn('Slow request detected', {
        method: req.method,
        url: req.url,
        responseTime,
        statusCode: res.statusCode,
      });
    }
  });

  next();
};

export { healthMonitor };
```

### 6. 集成到应用

#### 6.1 更新 app.ts
```typescript
// server/src/app.ts - 添加到现有配置
import { requestMetricsMiddleware } from './middleware/healthMonitor';

// ... 现有中间件 ...

// 请求指标监控（在速率限制之后）
app.use(requestMetricsMiddleware);

// ... 其他配置 ...
```

### 7. 环境特定配置

#### 7.1 更新环境变量
```bash
# .env.example - 添加健康检查配置
# 健康检查配置
HEALTH_CHECK_INTERVAL=30000
HEALTH_CHECK_TIMEOUT=5000
ENABLE_DETAILED_HEALTH=true

# 监控配置
METRICS_COLLECTION=true
SLOW_REQUEST_THRESHOLD=5000
```

#### 7.2 更新环境验证
```typescript
// server/src/config/environment.ts - 添加到 schema
const envSchema = z.object({
  // ... 现有字段 ...
  
  HEALTH_CHECK_INTERVAL: z.string().regex(/^\d+$/).transform(Number).default('30000'),
  HEALTH_CHECK_TIMEOUT: z.string().regex(/^\d+$/).transform(Number).default('5000'),
  ENABLE_DETAILED_HEALTH: z.string().transform(val => val === 'true').default('true'),
  METRICS_COLLECTION: z.string().transform(val => val === 'true').default('true'),
  SLOW_REQUEST_THRESHOLD: z.string().regex(/^\d+$/).transform(Number).default('5000'),
});
```

### 8. Docker 健康检查

#### 8.1 创建 Docker 健康检查脚本
```dockerfile
# 在 Dockerfile 中添加
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:${PORT}/api/v1/health/simple || exit 1
```

## ✅ 验收标准

### 基础健康检查验证
- [ ] `/health` 端点返回详细健康状态
- [ ] `/health/simple` 端点返回简化状态
- [ ] 数据库连接状态正确反映
- [ ] 系统指标正确收集

### 探针端点验证
- [ ] 存活探针 (`/health/live`) 正常工作
- [ ] 就绪探针 (`/health/ready`) 正确检查依赖
- [ ] 响应时间在可接受范围内
- [ ] 错误状态正确返回

### 监控功能验证
- [ ] 请求指标正确收集
- [ ] 慢请求警告正常工作
- [ ] 错误率计算准确
- [ ] 日志记录完整

## 🧪 测试方法

### 1. 基础健康检查测试
```bash
# 详细健康检查
curl -s http://localhost:3000/api/v1/health | jq

# 简单健康检查
curl -s http://localhost:3000/api/v1/health/simple

# 存活检查
curl -s http://localhost:3000/api/v1/health/live

# 就绪检查
curl -s http://localhost:3000/api/v1/health/ready
```

### 2. 故障模拟测试
```bash
# 停止 MongoDB 后测试
# (在另一个终端停止 MongoDB 服务)
curl -s http://localhost:3000/api/v1/health

# 高负载测试
for i in {1..100}; do
  curl -s http://localhost:3000/api/v1/health/simple &
done
```

### 3. 监控集成测试
```bash
# 使用 wget 模拟负载均衡器检查
wget --spider -q --timeout=3 http://localhost:3000/api/v1/health/simple
echo $? # 应该返回 0 (成功)
```

## 🔧 故障排除

### 常见问题
1. **健康检查超时**: 调整数据库连接和系统检查的超时时间
2. **内存泄漏警告**: 检查指标收集是否导致内存积累
3. **负载均衡器误判**: 确认简单健康检查的响应格式

### 性能优化
- 健康检查缓存：避免频繁的数据库查询
- 异步检查：对非关键检查使用异步方式
- 指标采样：限制指标收集的样本数量

## 📚 参考资料

- [Kubernetes Health Checks](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/)
- [Express Health Check Patterns](https://expressjs.com/en/advanced/healthcheck-graceful-shutdown.html)
- [Node.js Performance Monitoring](https://nodejs.org/api/perf_hooks.html)

---

**💡 提示**: 健康检查是生产环境监控的基础，确保检查逻辑简单可靠，避免检查本身成为性能瓶颈。

**📅 预估时间**: 1.5-2 小时  
**🔄 下一个任务**: [A01] 用户数据模型