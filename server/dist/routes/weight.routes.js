"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.weightRoutes = void 0;
const express_1 = require("express");
const weight_controller_1 = require("../controllers/weight.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const validation_middleware_1 = require("../middleware/validation.middleware");
const health_validators_1 = require("../validators/health.validators");
const router = (0, express_1.Router)();
exports.weightRoutes = router;
// 所有路由都需要认证
router.use(auth_middleware_1.authenticateToken);
// 获取体重记录列表
router.get('/', (0, validation_middleware_1.validateRequest)(health_validators_1.healthDataQuerySchema), weight_controller_1.WeightController.getWeights);
// 获取最新体重记录
router.get('/latest', weight_controller_1.WeightController.getLatestWeight);
// 获取体重统计
router.get('/stats', (0, validation_middleware_1.validateRequest)(health_validators_1.statsQuerySchema), weight_controller_1.WeightController.getWeightStats);
// 创建或更新今日体重记录
router.post('/today', (0, validation_middleware_1.validateRequest)(health_validators_1.createWeightSchema), weight_controller_1.WeightController.createOrUpdateTodayWeight);
// 批量导入体重数据
router.post('/bulk-import', weight_controller_1.WeightController.bulkImportWeights);
// 创建新的体重记录
router.post('/', (0, validation_middleware_1.validateRequest)(health_validators_1.createWeightSchema), weight_controller_1.WeightController.createWeight);
// 获取单个体重记录
router.get('/:id', (0, validation_middleware_1.validateRequest)(health_validators_1.idParamSchema), weight_controller_1.WeightController.getWeight);
// 更新体重记录
router.put('/:id', (0, validation_middleware_1.validateRequest)(health_validators_1.idParamSchema), (0, validation_middleware_1.validateRequest)(health_validators_1.updateWeightSchema), weight_controller_1.WeightController.updateWeight);
// 删除体重记录
router.delete('/:id', (0, validation_middleware_1.validateRequest)(health_validators_1.idParamSchema), weight_controller_1.WeightController.deleteWeight);
