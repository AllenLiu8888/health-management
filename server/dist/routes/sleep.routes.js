"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sleepRoutes = void 0;
const express_1 = require("express");
const sleep_controller_1 = require("../controllers/sleep.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const validation_middleware_1 = require("../middleware/validation.middleware");
const health_validators_1 = require("../validators/health.validators");
const router = (0, express_1.Router)();
exports.sleepRoutes = router;
// 所有路由都需要认证
router.use(auth_middleware_1.authenticateToken);
// 获取睡眠记录列表
router.get('/', (0, validation_middleware_1.validateRequest)(health_validators_1.healthDataQuerySchema), sleep_controller_1.SleepController.getSleeps);
// 获取最新睡眠记录
router.get('/latest', sleep_controller_1.SleepController.getLatestSleep);
// 获取睡眠统计
router.get('/stats', (0, validation_middleware_1.validateRequest)(health_validators_1.statsQuerySchema), sleep_controller_1.SleepController.getSleepStats);
// 获取睡眠趋势
router.get('/trend', (0, validation_middleware_1.validateRequest)(health_validators_1.statsQuerySchema), sleep_controller_1.SleepController.getSleepTrend);
// 获取睡眠质量分析
router.get('/quality-analysis', (0, validation_middleware_1.validateRequest)(health_validators_1.statsQuerySchema), sleep_controller_1.SleepController.getSleepQualityAnalysis);
// 获取睡眠建议
router.get('/recommendations', sleep_controller_1.SleepController.getSleepRecommendations);
// 创建或更新今日睡眠记录
router.post('/today', (0, validation_middleware_1.validateRequest)(health_validators_1.createSleepSchema), sleep_controller_1.SleepController.createOrUpdateTodaySleep);
// 批量导入睡眠数据
router.post('/bulk-import', sleep_controller_1.SleepController.bulkImportSleeps);
// 创建新的睡眠记录
router.post('/', (0, validation_middleware_1.validateRequest)(health_validators_1.createSleepSchema), sleep_controller_1.SleepController.createSleep);
// 获取单个睡眠记录
router.get('/:id', (0, validation_middleware_1.validateRequest)(health_validators_1.idParamSchema), sleep_controller_1.SleepController.getSleep);
// 更新睡眠记录
router.put('/:id', (0, validation_middleware_1.validateRequest)(health_validators_1.idParamSchema), (0, validation_middleware_1.validateRequest)(health_validators_1.updateSleepSchema), sleep_controller_1.SleepController.updateSleep);
// 删除睡眠记录
router.delete('/:id', (0, validation_middleware_1.validateRequest)(health_validators_1.idParamSchema), sleep_controller_1.SleepController.deleteSleep);
