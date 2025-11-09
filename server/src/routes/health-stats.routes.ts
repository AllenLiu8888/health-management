import { Router } from 'express';
import { HealthStatsController } from '../controllers/health-stats.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import { statsQuerySchema } from '../validators/health.validators';

const router = Router();

// 所有路由都需要认证
router.use(authenticateToken);

// 获取健康数据仪表板概览
router.get(
  '/dashboard',
  validateRequest(statsQuerySchema),
  HealthStatsController.getDashboardOverview
);

// 获取健康数据对比分析
router.get('/comparison', HealthStatsController.getHealthComparison);

// 获取健康目标进度
router.get('/goal-progress', HealthStatsController.getHealthGoalProgress);

// 获取健康报告
router.get('/report', HealthStatsController.getHealthReport);

// 获取数据记录统计
router.get(
  '/recording-stats',
  validateRequest(statsQuerySchema),
  HealthStatsController.getRecordingStats
);

export { router as healthStatsRoutes };