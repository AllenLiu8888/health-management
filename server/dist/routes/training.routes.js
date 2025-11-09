"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.trainingRoutes = void 0;
const express_1 = require("express");
const training_controller_1 = require("../controllers/training.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const validation_middleware_1 = require("../middleware/validation.middleware");
const health_validators_1 = require("../validators/health.validators");
const router = (0, express_1.Router)();
exports.trainingRoutes = router;
// 所有路由都需要认证
router.use(auth_middleware_1.authenticateToken);
// 获取训练记录列表
router.get('/', (0, validation_middleware_1.validateRequest)(health_validators_1.healthDataQuerySchema), training_controller_1.TrainingController.getTrainings);
// 获取今日训练记录
router.get('/today', training_controller_1.TrainingController.getTodayTrainings);
// 获取训练统计
router.get('/stats', (0, validation_middleware_1.validateRequest)(health_validators_1.statsQuerySchema), training_controller_1.TrainingController.getTrainingStats);
// 获取训练频率统计
router.get('/frequency', (0, validation_middleware_1.validateRequest)(health_validators_1.statsQuerySchema), training_controller_1.TrainingController.getTrainingFrequency);
// 获取训练类型分布
router.get('/type-distribution', (0, validation_middleware_1.validateRequest)(health_validators_1.statsQuerySchema), training_controller_1.TrainingController.getTrainingTypeDistribution);
// 获取训练强度分析
router.get('/intensity-analysis', (0, validation_middleware_1.validateRequest)(health_validators_1.statsQuerySchema), training_controller_1.TrainingController.getTrainingIntensityAnalysis);
// 获取热门运动
router.get('/popular-exercises', training_controller_1.TrainingController.getPopularExercises);
// 批量导入训练数据
router.post('/bulk-import', training_controller_1.TrainingController.bulkImportTrainings);
// 创建新的训练记录
router.post('/', (0, validation_middleware_1.validateRequest)(health_validators_1.createTrainingSchema), training_controller_1.TrainingController.createTraining);
// 获取单个训练记录
router.get('/:id', (0, validation_middleware_1.validateRequest)(health_validators_1.idParamSchema), training_controller_1.TrainingController.getTraining);
// 更新训练记录
router.put('/:id', (0, validation_middleware_1.validateRequest)(health_validators_1.idParamSchema), (0, validation_middleware_1.validateRequest)(health_validators_1.updateTrainingSchema), training_controller_1.TrainingController.updateTraining);
// 删除训练记录
router.delete('/:id', (0, validation_middleware_1.validateRequest)(health_validators_1.idParamSchema), training_controller_1.TrainingController.deleteTraining);
