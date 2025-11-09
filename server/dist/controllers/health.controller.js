"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getReadinessProbe = exports.getLivenessProbe = exports.getSimpleHealth = exports.getHealthStatus = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const catchAsync_1 = require("../utils/catchAsync");
const response_1 = require("../utils/response");
const logger_1 = require("../utils/logger");
// 详细健康检查端点
exports.getHealthStatus = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const checks = [];
    let overallStatus = 'healthy';
    // 数据库连接检查
    const dbState = mongoose_1.default.connection.readyState;
    const dbCheck = {
        component: 'database',
        status: dbState === 1 ? 'pass' : 'fail',
        details: {
            state: dbState,
            message: dbState === 1 ? 'Connected' : 'Not connected'
        }
    };
    checks.push(dbCheck);
    if (dbCheck.status === 'fail') {
        overallStatus = 'unhealthy';
    }
    // 内存使用检查
    const memUsage = process.memoryUsage();
    const memCheck = {
        component: 'memory',
        status: 'pass',
        details: {
            rss: `${Math.round(memUsage.rss / 1024 / 1024)} MB`,
            heapUsed: `${Math.round(memUsage.heapUsed / 1024 / 1024)} MB`,
            heapTotal: `${Math.round(memUsage.heapTotal / 1024 / 1024)} MB`
        }
    };
    checks.push(memCheck);
    const healthStatus = {
        status: overallStatus,
        timestamp: new Date().toISOString(),
        checks
    };
    // 记录非健康状态
    if (overallStatus !== 'healthy') {
        logger_1.logger.warn('Application health status is not healthy', {
            status: overallStatus,
            checks: checks.filter((check) => check.status !== 'pass')
        });
    }
    const statusCode = overallStatus === 'healthy' ? 200 : 503;
    (0, response_1.sendSuccess)(res, healthStatus, statusCode);
});
// 简化健康检查端点（用于负载均衡器）
exports.getSimpleHealth = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const dbState = mongoose_1.default.connection.readyState;
    const isHealthy = dbState === 1;
    const healthStatus = {
        status: isHealthy ? 'healthy' : 'unhealthy',
        timestamp: new Date().toISOString()
    };
    const statusCode = isHealthy ? 200 : 503;
    res.status(statusCode).json(healthStatus);
});
// 存活检查端点
exports.getLivenessProbe = (0, catchAsync_1.catchAsync)(async (req, res) => {
    // 简单检查应用是否运行
    const response = {
        status: 'alive',
        timestamp: new Date().toISOString(),
    };
    res.status(200).json(response);
});
// 就绪检查端点
exports.getReadinessProbe = (0, catchAsync_1.catchAsync)(async (req, res) => {
    try {
        // 检查关键依赖是否就绪
        const dbState = mongoose_1.default.connection.readyState;
        if (dbState !== 1) {
            const response = {
                status: 'not-ready',
                reason: 'Database not connected',
                timestamp: new Date().toISOString(),
            };
            return res.status(503).json(response);
        }
        const response = {
            status: 'ready',
            timestamp: new Date().toISOString(),
        };
        res.status(200).json(response);
    }
    catch (error) {
        const response = {
            status: 'not-ready',
            reason: 'Service dependencies unavailable',
            timestamp: new Date().toISOString(),
        };
        res.status(503).json(response);
    }
});
