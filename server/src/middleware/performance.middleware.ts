import { Request, Response, NextFunction } from 'express';
import { cacheService } from '../services/cache.service';
import { performanceConfig } from '../config/performance';

interface PerformanceMetrics {
  requestCount: number;
  totalResponseTime: number;
  slowQueries: number;
  cacheHitRate: number;
  memoryUsage: NodeJS.MemoryUsage;
  lastReset: Date;
}

class PerformanceMonitor {
  private metrics: PerformanceMetrics = {
    requestCount: 0,
    totalResponseTime: 0,
    slowQueries: 0,
    cacheHitRate: 0,
    memoryUsage: process.memoryUsage(),
    lastReset: new Date()
  };

  private requestTimes: number[] = [];
  private maxRequestTimes = 1000; // 保留最近1000个请求时间

  public getMetrics(): PerformanceMetrics & {
    averageResponseTime: number;
    recentAverageResponseTime: number;
    p95ResponseTime: number;
    p99ResponseTime: number;
  } {
    const avgResponseTime = this.metrics.requestCount > 0
      ? this.metrics.totalResponseTime / this.metrics.requestCount
      : 0;

    const sortedTimes = [...this.requestTimes].sort((a, b) => a - b);
    const p95Index = Math.floor(sortedTimes.length * 0.95);
    const p99Index = Math.floor(sortedTimes.length * 0.99);

    const recentAvg = this.requestTimes.length > 0
      ? this.requestTimes.reduce((sum, time) => sum + time, 0) / this.requestTimes.length
      : 0;

    return {
      ...this.metrics,
      averageResponseTime: Math.round(avgResponseTime * 100) / 100,
      recentAverageResponseTime: Math.round(recentAvg * 100) / 100,
      p95ResponseTime: sortedTimes[p95Index] || 0,
      p99ResponseTime: sortedTimes[p99Index] || 0,
      cacheHitRate: cacheService.getHitRate(),
      memoryUsage: process.memoryUsage()
    };
  }

  public recordRequest(responseTime: number): void {
    this.metrics.requestCount++;
    this.metrics.totalResponseTime += responseTime;

    // 记录慢查询
    if (responseTime > 1000) {
      this.metrics.slowQueries++;
    }

    // 维护最近的请求时间数组
    this.requestTimes.push(responseTime);
    if (this.requestTimes.length > this.maxRequestTimes) {
      this.requestTimes.shift();
    }
  }

  public reset(): void {
    this.metrics = {
      requestCount: 0,
      totalResponseTime: 0,
      slowQueries: 0,
      cacheHitRate: 0,
      memoryUsage: process.memoryUsage(),
      lastReset: new Date()
    };
    this.requestTimes = [];
    cacheService.resetHitStats();
  }

  public shouldOptimize(): boolean {
    const metrics = this.getMetrics();
    return (
      metrics.averageResponseTime > 500 ||
      metrics.p95ResponseTime > 2000 ||
      metrics.cacheHitRate < 50 ||
      metrics.slowQueries > metrics.requestCount * 0.05
    );
  }
}

export const performanceMonitor = new PerformanceMonitor();

// 性能监控中间件
export function performanceMiddleware(req: Request, res: Response, next: NextFunction): void {
  const startTime = Date.now();

  // 在响应发送前设置性能头
  if (process.env.NODE_ENV === 'development') {
    res.once('finish', () => {
      const responseTime = Date.now() - startTime;
      // 注意：此时响应已发送，不能设置 header
      // 只在日志中记录
      console.log(`[PERF] ${req.method} ${req.path} - ${responseTime}ms`);
    });
  }

  // 监听响应完成（用于性能监控）
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    performanceMonitor.recordRequest(responseTime);

    // 记录慢请求
    if (responseTime > 500) {
      console.warn(`[SLOW REQUEST] ${req.method} ${req.path} took ${responseTime}ms`);
    }
  });

  next();
}

// 缓存控制中间件
export function cacheControlMiddleware(req: Request, res: Response, next: NextFunction): void {
  // 根据路径设置缓存控制头
  const path = req.path;

  if (path.includes('/api/')) {
    if (path.includes('/health/') && req.method === 'GET') {
      res.setHeader('Cache-Control', performanceConfig.headers.cacheControl.healthData);
    } else if (req.method === 'GET') {
      res.setHeader('Cache-Control', performanceConfig.headers.cacheControl.api);
    } else {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  }

  // 启用 ETag
  if (performanceConfig.headers.etag.enabled) {
    res.setHeader('ETag', performanceConfig.headers.etag.weak ? 'W/' : '');
  }

  next();
}

// 响应压缩优化中间件
export function responseOptimizationMiddleware(req: Request, res: Response, next: NextFunction): void {
  const originalSend = res.send;

  res.send = function(this: Response, body: any): Response {
    // 只对 JSON 响应进行优化
    const contentType = this.getHeader('Content-Type');
    if (typeof body === 'object' && typeof contentType === 'string' && contentType.includes('application/json')) {
      // 移除空值和未定义值
      const optimizedBody = removeEmptyValues(body);
      return originalSend.call(this, optimizedBody);
    }

    return originalSend.call(this, body);
  };

  next();
}

// 移除空值函数
function removeEmptyValues(obj: any): any {
  if (Array.isArray(obj)) {
    return obj.map(removeEmptyValues).filter(item => item !== null && item !== undefined);
  }

  if (obj !== null && typeof obj === 'object') {
    const cleaned: any = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== null && value !== undefined && value !== '') {
        cleaned[key] = removeEmptyValues(value);
      }
    }
    return cleaned;
  }

  return obj;
}

// 内存监控中间件
export function memoryMonitoringMiddleware(req: Request, res: Response, next: NextFunction): void {
  const memUsage = process.memoryUsage();
  const heapUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
  const heapTotalMB = Math.round(memUsage.heapTotal / 1024 / 1024);

  // 内存使用率过高时发出警告
  if (heapUsedMB > 512) { // 512MB 警告阈值
    console.warn(`[MEMORY WARNING] Heap used: ${heapUsedMB}MB / ${heapTotalMB}MB`);
  }

  // 添加内存使用头（仅开发环境）
  if (process.env.NODE_ENV === 'development') {
    res.setHeader('X-Memory-Usage', `${heapUsedMB}MB`);
  }

  next();
}

// API 性能报告路由
export function createPerformanceReportHandler() {
  return (req: Request, res: Response) => {
    const metrics = performanceMonitor.getMetrics();
    const cacheInfo = cacheService.getCacheInfo();

    const report = {
      timestamp: new Date().toISOString(),
      performance: metrics,
      cache: cacheInfo,
      recommendations: generateRecommendations(metrics, cacheInfo),
      system: {
        uptime: process.uptime(),
        version: process.version,
        platform: process.platform,
        arch: process.arch
      }
    };

    res.json({
      success: true,
      data: report
    });
  };
}

// 生成性能优化建议
function generateRecommendations(metrics: any, cacheInfo: any): string[] {
  const recommendations: string[] = [];

  if (metrics.averageResponseTime > 500) {
    recommendations.push('考虑添加数据库索引或优化查询');
  }

  if (metrics.cacheHitRate < 50) {
    recommendations.push('提高缓存策略，增加缓存命中率');
  }

  if (metrics.slowQueries > metrics.requestCount * 0.05) {
    recommendations.push('优化慢查询，考虑添加聚合管道优化');
  }

  if (cacheInfo.keys > 80) {
    recommendations.push('考虑清理过期缓存或增加缓存大小');
  }

  const memUsageMB = Math.round(metrics.memoryUsage.heapUsed / 1024 / 1024);
  if (memUsageMB > 400) {
    recommendations.push('内存使用较高，考虑优化数据结构或清理无用对象');
  }

  if (recommendations.length === 0) {
    recommendations.push('性能表现良好，无需特别优化');
  }

  return recommendations;
}

export default {
  performanceMiddleware,
  cacheControlMiddleware,
  responseOptimizationMiddleware,
  memoryMonitoringMiddleware,
  createPerformanceReportHandler,
  performanceMonitor
};