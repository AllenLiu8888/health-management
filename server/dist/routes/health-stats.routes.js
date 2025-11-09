"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.healthStatsRoutes = void 0;
const express_1 = require("express");
const health_stats_controller_1 = require("../controllers/health-stats.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const validation_middleware_1 = require("../middleware/validation.middleware");
const health_validators_1 = require("../validators/health.validators");
const router = (0, express_1.Router)();
exports.healthStatsRoutes = router;
// 所有路由都需要认证
router.use(auth_middleware_1.authenticateToken);
// 获取健康数据仪表板概览
router.get('/dashboard', (0, validation_middleware_1.validateRequest)(health_validators_1.statsQuerySchema), health_stats_controller_1.HealthStatsController.getDashboardOverview);
// 获取健康数据对比分析
router.get('/comparison', health_stats_controller_1.HealthStatsController.getHealthComparison);
// 获取健康目标进度
router.get('/goal-progress', health_stats_controller_1.HealthStatsController.getHealthGoalProgress);
// 获取健康报告
router.get('/report', health_stats_controller_1.HealthStatsController.getHealthReport);
// 获取数据记录统计
router.get('/recording-stats', (0, validation_middleware_1.validateRequest)(health_validators_1.statsQuerySchema), health_stats_controller_1.HealthStatsController.getRecordingStats);
