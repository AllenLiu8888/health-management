"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.measurementRoutes = void 0;
const express_1 = require("express");
const measurement_controller_1 = require("../controllers/measurement.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const validation_middleware_1 = require("../middleware/validation.middleware");
const health_validators_1 = require("../validators/health.validators");
const router = (0, express_1.Router)();
exports.measurementRoutes = router;
// 所有路由都需要认证
router.use(auth_middleware_1.authenticateToken);
// 获取围度记录列表
router.get('/', (0, validation_middleware_1.validateRequest)(health_validators_1.healthDataQuerySchema), measurement_controller_1.MeasurementController.getMeasurements);
// 获取最新围度记录
router.get('/latest', measurement_controller_1.MeasurementController.getLatestMeasurement);
// 获取围度变化统计
router.get('/change-stats', (0, validation_middleware_1.validateRequest)(health_validators_1.statsQuerySchema), measurement_controller_1.MeasurementController.getMeasurementChangeStats);
// 获取围度比例计算
router.get('/ratios', measurement_controller_1.MeasurementController.getMeasurementRatios);
// 获取特定围度趋势
router.get('/trend/:measurementType', (0, validation_middleware_1.validateRequest)(health_validators_1.statsQuerySchema), measurement_controller_1.MeasurementController.getMeasurementTrend);
// 创建或更新今日围度记录
router.post('/today', (0, validation_middleware_1.validateRequest)(health_validators_1.createMeasurementSchema), measurement_controller_1.MeasurementController.createOrUpdateTodayMeasurement);
// 批量导入围度数据
router.post('/bulk-import', measurement_controller_1.MeasurementController.bulkImportMeasurements);
// 创建新的围度记录
router.post('/', (0, validation_middleware_1.validateRequest)(health_validators_1.createMeasurementSchema), measurement_controller_1.MeasurementController.createMeasurement);
// 获取单个围度记录
router.get('/:id', (0, validation_middleware_1.validateRequest)(health_validators_1.idParamSchema), measurement_controller_1.MeasurementController.getMeasurement);
// 更新围度记录
router.put('/:id', (0, validation_middleware_1.validateRequest)(health_validators_1.idParamSchema), (0, validation_middleware_1.validateRequest)(health_validators_1.updateMeasurementSchema), measurement_controller_1.MeasurementController.updateMeasurement);
// 删除围度记录
router.delete('/:id', (0, validation_middleware_1.validateRequest)(health_validators_1.idParamSchema), measurement_controller_1.MeasurementController.deleteMeasurement);
