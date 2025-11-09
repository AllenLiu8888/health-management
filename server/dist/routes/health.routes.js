"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const health_controller_1 = require("../controllers/health.controller");
const router = (0, express_1.Router)();
// 详细健康检查 - 用于监控面板
router.get('/health', health_controller_1.getHealthStatus);
// 简单健康检查 - 用于负载均衡器
router.get('/health/simple', health_controller_1.getSimpleHealth);
// Kubernetes 风格的探针
router.get('/health/live', health_controller_1.getLivenessProbe); // 存活探针
router.get('/health/ready', health_controller_1.getReadinessProbe); // 就绪探针
// 兼容性端点
router.get('/ping', (req, res) => {
    res.status(200).json({
        message: 'pong',
        timestamp: new Date().toISOString(),
    });
});
exports.default = router;
