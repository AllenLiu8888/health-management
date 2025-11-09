import { Router } from 'express';
import { WeightController } from '../controllers/weight.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import {
  createWeightSchema,
  updateWeightSchema,
  healthDataQuerySchema,
  statsQuerySchema,
  idParamSchema
} from '../validators/health.validators';

const router = Router();

// 所有路由都需要认证
router.use(authenticateToken);

// 获取体重记录列表
router.get(
  '/',
  validateRequest(healthDataQuerySchema),
  WeightController.getWeights
);

// 获取最新体重记录
router.get('/latest', WeightController.getLatestWeight);

// 获取体重统计
router.get(
  '/stats',
  validateRequest(statsQuerySchema),
  WeightController.getWeightStats
);

// 创建或更新今日体重记录
router.post(
  '/today',
  validateRequest(createWeightSchema),
  WeightController.createOrUpdateTodayWeight
);

// 批量导入体重数据
router.post('/bulk-import', WeightController.bulkImportWeights);

// 创建新的体重记录
router.post(
  '/',
  validateRequest(createWeightSchema),
  WeightController.createWeight
);

// 获取单个体重记录
router.get(
  '/:id',
  validateRequest(idParamSchema),
  WeightController.getWeight
);

// 更新体重记录
router.put(
  '/:id',
  validateRequest(idParamSchema),
  validateRequest(updateWeightSchema),
  WeightController.updateWeight
);

// 删除体重记录
router.delete(
  '/:id',
  validateRequest(idParamSchema),
  WeightController.deleteWeight
);

export { router as weightRoutes };