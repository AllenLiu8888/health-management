import { Router } from 'express';
import {
  getHealthStatus,
  getSimpleHealth,
  getLivenessProbe,
  getReadinessProbe,
} from '../controllers/health.controller';

const router = Router();

// 详细健康检查 - 用于监控面板
router.get('/health', getHealthStatus);

// 简单健康检查 - 用于负载均衡器
router.get('/health/simple', getSimpleHealth);

// Kubernetes 风格的探针
router.get('/health/live', getLivenessProbe);   // 存活探针
router.get('/health/ready', getReadinessProbe); // 就绪探针

// 兼容性端点
router.get('/ping', (req, res) => {
  res.status(200).json({
    message: 'pong',
    timestamp: new Date().toISOString(),
  });
});

export default router;