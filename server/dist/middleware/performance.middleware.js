"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.performanceMonitor = void 0;
exports.performanceMiddleware = performanceMiddleware;
exports.cacheControlMiddleware = cacheControlMiddleware;
exports.responseOptimizationMiddleware = responseOptimizationMiddleware;
exports.memoryMonitoringMiddleware = memoryMonitoringMiddleware;
exports.createPerformanceReportHandler = createPerformanceReportHandler;
const cache_service_1 = require("../services/cache.service");
const performance_1 = require("../config/performance");
class PerformanceMonitor {
    constructor() {
        this.metrics = {
            requestCount: 0,
            totalResponseTime: 0,
            slowQueries: 0,
            cacheHitRate: 0,
            memoryUsage: process.memoryUsage(),
            lastReset: new Date()
        };
        this.requestTimes = [];
        this.maxRequestTimes = 1000; // 保留最近1000个请求时间
    }
    getMetrics() {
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
            cacheHitRate: cache_service_1.cacheService.getHitRate(),
            memoryUsage: process.memoryUsage()
        };
    }
    recordRequest(responseTime) {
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
    reset() {
        this.metrics = {
            requestCount: 0,
            totalResponseTime: 0,
            slowQueries: 0,
            cacheHitRate: 0,
            memoryUsage: process.memoryUsage(),
            lastReset: new Date()
        };
        this.requestTimes = [];
        cache_service_1.cacheService.resetHitStats();
    }
    shouldOptimize() {
        const metrics = this.getMetrics();
        return (metrics.averageResponseTime > 500 ||
            metrics.p95ResponseTime > 2000 ||
            metrics.cacheHitRate < 50 ||
            metrics.slowQueries > metrics.requestCount * 0.05);
    }
}
exports.performanceMonitor = new PerformanceMonitor();
// 性能监控中间件
function performanceMiddleware(req, res, next) {
    const startTime = Date.now();
    // 监听响应完成
    res.on('finish', () => {
        const responseTime = Date.now() - startTime;
        exports.performanceMonitor.recordRequest(responseTime);
        // 记录慢请求
        if (responseTime > 500) {
            console.warn(`[SLOW REQUEST] ${req.method} ${req.path} took ${responseTime}ms`);
        }
        // 添加性能头
        if (process.env.NODE_ENV === 'development') {
            res.setHeader('X-Response-Time', `${responseTime}ms`);
        }
    });
    next();
}
// 缓存控制中间件
function cacheControlMiddleware(req, res, next) {
    // 根据路径设置缓存控制头
    const path = req.path;
    if (path.includes('/api/')) {
        if (path.includes('/health/') && req.method === 'GET') {
            res.setHeader('Cache-Control', performance_1.performanceConfig.headers.cacheControl.healthData);
        }
        else if (req.method === 'GET') {
            res.setHeader('Cache-Control', performance_1.performanceConfig.headers.cacheControl.api);
        }
        else {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
    }
    // 启用 ETag
    if (performance_1.performanceConfig.headers.etag.enabled) {
        res.setHeader('ETag', performance_1.performanceConfig.headers.etag.weak ? 'W/' : '');
    }
    next();
}
// 响应压缩优化中间件
function responseOptimizationMiddleware(req, res, next) {
    const originalSend = res.send;
    res.send = function (body) {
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
function removeEmptyValues(obj) {
    if (Array.isArray(obj)) {
        return obj.map(removeEmptyValues).filter(item => item !== null && item !== undefined);
    }
    if (obj !== null && typeof obj === 'object') {
        const cleaned = {};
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
function memoryMonitoringMiddleware(req, res, next) {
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
function createPerformanceReportHandler() {
    return (req, res) => {
        const metrics = exports.performanceMonitor.getMetrics();
        const cacheInfo = cache_service_1.cacheService.getCacheInfo();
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
function generateRecommendations(metrics, cacheInfo) {
    const recommendations = [];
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
exports.default = {
    performanceMiddleware,
    cacheControlMiddleware,
    responseOptimizationMiddleware,
    memoryMonitoringMiddleware,
    createPerformanceReportHandler,
    performanceMonitor: exports.performanceMonitor
};
