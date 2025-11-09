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
import {
  performanceMiddleware,
  cacheControlMiddleware,
  responseOptimizationMiddleware,
  memoryMonitoringMiddleware,
  createPerformanceReportHandler
} from './middleware/performance.middleware';

// 路由导入
import healthRoutes from './routes/health.routes';
import authRoutes from './routes/auth.routes';
import { weightRoutes } from './routes/weight.routes';
import { measurementRoutes } from './routes/measurement.routes';
import { trainingRoutes } from './routes/training.routes';
import { sleepRoutes } from './routes/sleep.routes';
import { healthStatsRoutes } from './routes/health-stats.routes';
import { shareRoutes } from './routes/share.routes';
import { uploadRoutes } from './routes/upload.routes';
// import { analyticsRoutes } from './routes/analytics.routes'; // Temporarily disabled

// 错误处理导入
import { globalErrorHandler } from './middleware/errorHandler';
import { AppError } from './utils/errors/AppError';

// 健康监控导入
// import { requestMetricsMiddleware } from './middleware/healthMonitor'; // Temporarily disabled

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

// 静态文件服务（上传文件）
app.use('/uploads', express.static('uploads'));

// 3. 日志和监控
app.use(requestId); // 请求 ID
app.use(performanceMiddleware); // 性能监控
app.use(cacheControlMiddleware); // 缓存控制
app.use(responseOptimizationMiddleware); // 响应优化
app.use(memoryMonitoringMiddleware); // 内存监控
app.use(morgan(morganOptions.format, { skip: morganOptions.skip }));

// 4. 速率限制
app.use('/api/', generalLimiter);
app.use('/api/', speedLimiter);

// 5. 健康监控（在速率限制之后）
// app.use(requestMetricsMiddleware); // Temporarily disabled for compilation

// 6. API 路由
const API_PREFIX = '/api/v1';
app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}`, healthRoutes);

// 健康数据相关路由
app.use(`${API_PREFIX}/health/weight`, weightRoutes);
app.use(`${API_PREFIX}/health/measurements`, measurementRoutes);
app.use(`${API_PREFIX}/health/training`, trainingRoutes);
app.use(`${API_PREFIX}/health/sleep`, sleepRoutes);
app.use(`${API_PREFIX}/health/stats`, healthStatsRoutes);

// 分享相关路由
app.use(`${API_PREFIX}/share`, shareRoutes);

// 文件上传相关路由
app.use(`${API_PREFIX}/upload`, uploadRoutes);

// 分析统计路由 (temporarily disabled due to type issues)
// app.use(`${API_PREFIX}/analytics`, analyticsRoutes);

// 性能监控报告端点
app.get(`${API_PREFIX}/performance/report`, createPerformanceReportHandler());

// 7. 处理未找到的路由
app.use((req: Request, res: Response, next: NextFunction) => {
  next(new AppError(
    `Can't find ${req.originalUrl} on this server!`,
    404,
    'ROUTE_NOT_FOUND'
  ));
});

// 8. 全局错误处理中间件（必须在最后）
app.use(globalErrorHandler);

export { app };