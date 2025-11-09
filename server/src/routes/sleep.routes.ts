import { Router } from 'express';
import { SleepController } from '../controllers/sleep.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import {
  createSleepSchema,
  updateSleepSchema,
  healthDataQuerySchema,
  statsQuerySchema,
  idParamSchema
} from '../validators/health.validators';

const router = Router();

// 所有路由都需要认证
router.use(authenticateToken);

// 获取睡眠记录列表
router.get(
  '/',
  validateRequest(healthDataQuerySchema),
  SleepController.getSleeps
);

// 获取最新睡眠记录
router.get('/latest', SleepController.getLatestSleep);

// 获取睡眠统计
router.get(
  '/stats',
  validateRequest(statsQuerySchema),
  SleepController.getSleepStats
);

// 获取睡眠趋势
router.get(
  '/trend',
  validateRequest(statsQuerySchema),
  SleepController.getSleepTrend
);

// 获取睡眠质量分析
router.get(
  '/quality-analysis',
  validateRequest(statsQuerySchema),
  SleepController.getSleepQualityAnalysis
);

// 获取睡眠建议
router.get('/recommendations', SleepController.getSleepRecommendations);

// 创建或更新今日睡眠记录
router.post(
  '/today',
  validateRequest(createSleepSchema),
  SleepController.createOrUpdateTodaySleep
);

// 批量导入睡眠数据
router.post('/bulk-import', SleepController.bulkImportSleeps);

// 创建新的睡眠记录
router.post(
  '/',
  validateRequest(createSleepSchema),
  SleepController.createSleep
);

// 获取单个睡眠记录
router.get(
  '/:id',
  validateRequest(idParamSchema),
  SleepController.getSleep
);

// 更新睡眠记录
router.put(
  '/:id',
  validateRequest(idParamSchema),
  validateRequest(updateSleepSchema),
  SleepController.updateSleep
);

// 删除睡眠记录
router.delete(
  '/:id',
  validateRequest(idParamSchema),
  SleepController.deleteSleep
);

export { router as sleepRoutes };