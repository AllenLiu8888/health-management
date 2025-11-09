import { Router } from 'express';
import { TrainingController } from '../controllers/training.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import {
  createTrainingSchema,
  updateTrainingSchema,
  healthDataQuerySchema,
  statsQuerySchema,
  idParamSchema
} from '../validators/health.validators';

const router = Router();

// 所有路由都需要认证
router.use(authenticateToken);

// 获取训练记录列表
router.get(
  '/',
  validateRequest(healthDataQuerySchema),
  TrainingController.getTrainings
);

// 获取今日训练记录
router.get('/today', TrainingController.getTodayTrainings);

// 获取训练统计
router.get(
  '/stats',
  validateRequest(statsQuerySchema),
  TrainingController.getTrainingStats
);

// 获取训练频率统计
router.get(
  '/frequency',
  validateRequest(statsQuerySchema),
  TrainingController.getTrainingFrequency
);

// 获取训练类型分布
router.get(
  '/type-distribution',
  validateRequest(statsQuerySchema),
  TrainingController.getTrainingTypeDistribution
);

// 获取训练强度分析
router.get(
  '/intensity-analysis',
  validateRequest(statsQuerySchema),
  TrainingController.getTrainingIntensityAnalysis
);

// 获取热门运动
router.get('/popular-exercises', TrainingController.getPopularExercises);

// 批量导入训练数据
router.post('/bulk-import', TrainingController.bulkImportTrainings);

// 创建新的训练记录
router.post(
  '/',
  validateRequest(createTrainingSchema),
  TrainingController.createTraining
);

// 获取单个训练记录
router.get(
  '/:id',
  validateRequest(idParamSchema),
  TrainingController.getTraining
);

// 更新训练记录
router.put(
  '/:id',
  validateRequest(idParamSchema),
  validateRequest(updateTrainingSchema),
  TrainingController.updateTraining
);

// 删除训练记录
router.delete(
  '/:id',
  validateRequest(idParamSchema),
  TrainingController.deleteTraining
);

export { router as trainingRoutes };