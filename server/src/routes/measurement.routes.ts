import { Router } from 'express';
import { MeasurementController } from '../controllers/measurement.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import {
  createMeasurementSchema,
  updateMeasurementSchema,
  healthDataQuerySchema,
  statsQuerySchema,
  idParamSchema
} from '../validators/health.validators';

const router = Router();

// 所有路由都需要认证
router.use(authenticateToken);

// 获取围度记录列表
router.get(
  '/',
  validateRequest(healthDataQuerySchema),
  MeasurementController.getMeasurements
);

// 获取最新围度记录
router.get('/latest', MeasurementController.getLatestMeasurement);

// 获取围度变化统计
router.get(
  '/change-stats',
  validateRequest(statsQuerySchema),
  MeasurementController.getMeasurementChangeStats
);

// 获取围度比例计算
router.get('/ratios', MeasurementController.getMeasurementRatios);

// 获取特定围度趋势
router.get(
  '/trend/:measurementType',
  validateRequest(statsQuerySchema),
  MeasurementController.getMeasurementTrend
);

// 创建或更新今日围度记录
router.post(
  '/today',
  validateRequest(createMeasurementSchema),
  MeasurementController.createOrUpdateTodayMeasurement
);

// 批量导入围度数据
router.post('/bulk-import', MeasurementController.bulkImportMeasurements);

// 创建新的围度记录
router.post(
  '/',
  validateRequest(createMeasurementSchema),
  MeasurementController.createMeasurement
);

// 获取单个围度记录
router.get(
  '/:id',
  validateRequest(idParamSchema),
  MeasurementController.getMeasurement
);

// 更新围度记录
router.put(
  '/:id',
  validateRequest(idParamSchema),
  validateRequest(updateMeasurementSchema),
  MeasurementController.updateMeasurement
);

// 删除围度记录
router.delete(
  '/:id',
  validateRequest(idParamSchema),
  MeasurementController.deleteMeasurement
);

export { router as measurementRoutes };