import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { catchAsync } from '../utils/catchAsync';
import { sendSuccess } from '../utils/response';
import { logger } from '../utils/logger';
import {
  LivenessProbeResponse,
  ReadinessProbeResponse
} from '../types/health.types';

// 详细健康检查端点
export const getHealthStatus = catchAsync(
  async (req: Request, res: Response) => {
    const checks = [];
    let overallStatus = 'healthy';

    // 数据库连接检查
    const dbState = mongoose.connection.readyState;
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
      logger.warn('Application health status is not healthy', {
        status: overallStatus,
        checks: checks.filter((check: any) => check.status !== 'pass')
      });
    }

    const statusCode = overallStatus === 'healthy' ? 200 : 503;
    sendSuccess(res, healthStatus, statusCode);
  }
);

// 简化健康检查端点（用于负载均衡器）
export const getSimpleHealth = catchAsync(
  async (req: Request, res: Response) => {
    const dbState = mongoose.connection.readyState;
    const isHealthy = dbState === 1;

    const healthStatus = {
      status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString()
    };

    const statusCode = isHealthy ? 200 : 503;
    res.status(statusCode).json(healthStatus);
  }
);

// 存活检查端点
export const getLivenessProbe = catchAsync(
  async (req: Request, res: Response) => {
    // 简单检查应用是否运行
    const response: LivenessProbeResponse = {
      status: 'alive',
      timestamp: new Date().toISOString(),
    };

    res.status(200).json(response);
  }
);

// 就绪检查端点
export const getReadinessProbe = catchAsync(
  async (req: Request, res: Response) => {
    try {
      // 检查关键依赖是否就绪
      const dbState = mongoose.connection.readyState;

      if (dbState !== 1) {
        const response: ReadinessProbeResponse = {
          status: 'not-ready',
          reason: 'Database not connected',
          timestamp: new Date().toISOString(),
        };
        return res.status(503).json(response);
      }

      const response: ReadinessProbeResponse = {
        status: 'ready',
        timestamp: new Date().toISOString(),
      };

      res.status(200).json(response);
    } catch (error) {
      const response: ReadinessProbeResponse = {
        status: 'not-ready',
        reason: 'Service dependencies unavailable',
        timestamp: new Date().toISOString(),
      };

      res.status(503).json(response);
    }
  }
);