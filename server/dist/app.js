"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const compression_1 = __importDefault(require("compression"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const hpp_1 = __importDefault(require("hpp"));
// 配置导入
const cors_2 = require("./config/cors");
const security_1 = require("./config/security");
const logger_1 = require("./config/logger");
const performance_middleware_1 = require("./middleware/performance.middleware");
// 路由导入
const health_routes_1 = __importDefault(require("./routes/health.routes"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const weight_routes_1 = require("./routes/weight.routes");
const measurement_routes_1 = require("./routes/measurement.routes");
const training_routes_1 = require("./routes/training.routes");
const sleep_routes_1 = require("./routes/sleep.routes");
const health_stats_routes_1 = require("./routes/health-stats.routes");
const share_routes_1 = require("./routes/share.routes");
const upload_routes_1 = require("./routes/upload.routes");
// import { analyticsRoutes } from './routes/analytics.routes'; // Temporarily disabled
// 错误处理导入
const errorHandler_1 = require("./middleware/errorHandler");
const AppError_1 = require("./utils/errors/AppError");
// 健康监控导入
// import { requestMetricsMiddleware } from './middleware/healthMonitor'; // Temporarily disabled
const app = (0, express_1.default)();
exports.app = app;
// 信任代理（在 Railway/Heroku 等平台上很重要）
app.set('trust proxy', 1);
// 1. 安全中间件（最高优先级）
app.use((0, helmet_1.default)(security_1.helmetOptions));
app.use((0, cors_1.default)(cors_2.corsOptions));
app.use((0, hpp_1.default)(security_1.hppOptions));
// 2. 请求解析中间件
app.use((0, compression_1.default)()); // 响应压缩
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
app.use((0, cookie_parser_1.default)());
// 静态文件服务（上传文件）
app.use('/uploads', express_1.default.static('uploads'));
// 3. 日志和监控
app.use(logger_1.requestId); // 请求 ID
app.use(performance_middleware_1.performanceMiddleware); // 性能监控
app.use(performance_middleware_1.cacheControlMiddleware); // 缓存控制
app.use(performance_middleware_1.responseOptimizationMiddleware); // 响应优化
app.use(performance_middleware_1.memoryMonitoringMiddleware); // 内存监控
app.use((0, morgan_1.default)(logger_1.morganOptions.format, { skip: logger_1.morganOptions.skip }));
// 4. 速率限制
app.use('/api/', security_1.generalLimiter);
app.use('/api/', security_1.speedLimiter);
// 5. 健康监控（在速率限制之后）
// app.use(requestMetricsMiddleware); // Temporarily disabled for compilation
// 6. API 路由
const API_PREFIX = '/api/v1';
app.use(`${API_PREFIX}/auth`, auth_routes_1.default);
app.use(`${API_PREFIX}`, health_routes_1.default);
// 健康数据相关路由
app.use(`${API_PREFIX}/health/weight`, weight_routes_1.weightRoutes);
app.use(`${API_PREFIX}/health/measurements`, measurement_routes_1.measurementRoutes);
app.use(`${API_PREFIX}/health/training`, training_routes_1.trainingRoutes);
app.use(`${API_PREFIX}/health/sleep`, sleep_routes_1.sleepRoutes);
app.use(`${API_PREFIX}/health/stats`, health_stats_routes_1.healthStatsRoutes);
// 分享相关路由
app.use(`${API_PREFIX}/share`, share_routes_1.shareRoutes);
// 文件上传相关路由
app.use(`${API_PREFIX}/upload`, upload_routes_1.uploadRoutes);
// 分析统计路由 (temporarily disabled due to type issues)
// app.use(`${API_PREFIX}/analytics`, analyticsRoutes);
// 性能监控报告端点
app.get(`${API_PREFIX}/performance/report`, (0, performance_middleware_1.createPerformanceReportHandler)());
// 7. 处理未找到的路由
app.use((req, res, next) => {
    next(new AppError_1.AppError(`Can't find ${req.originalUrl} on this server!`, 404, 'ROUTE_NOT_FOUND'));
});
// 8. 全局错误处理中间件（必须在最后）
app.use(errorHandler_1.globalErrorHandler);
