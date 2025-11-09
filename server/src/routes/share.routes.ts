import { Router } from 'express';
import { ShareController } from '../controllers/share.controller';
import { authenticateToken, optionalAuth } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import { shareSecurityMiddleware } from '../middleware/shareSecurityMiddleware';
import {
  createShareSchema,
  updateShareSchema,
  shareIdParamSchema,
  shareListQuerySchema,
  shareDataQuerySchema
} from '../validators/share.validators';

const router = Router();

// 私有路由（需要认证）
// 创建分享链接
router.post(
  '/',
  authenticateToken,
  validateRequest(createShareSchema),
  ShareController.createShare
);

// 获取用户的分享列表
router.get(
  '/',
  authenticateToken,
  validateRequest(shareListQuerySchema),
  ShareController.getUserShares
);

// 获取单个分享详情（用户自己的）
router.get(
  '/:shareId',
  authenticateToken,
  validateRequest(shareIdParamSchema),
  ShareController.getShare
);

// 更新分享
router.put(
  '/:shareId',
  authenticateToken,
  validateRequest(shareIdParamSchema),
  validateRequest(updateShareSchema),
  ShareController.updateShare
);

// 删除分享
router.delete(
  '/:shareId',
  authenticateToken,
  validateRequest(shareIdParamSchema),
  ShareController.deleteShare
);

// 获取分享统计
router.get(
  '/:shareId/stats',
  authenticateToken,
  validateRequest(shareIdParamSchema),
  ShareController.getShareStats
);

// 公开路由（无需认证）
// 获取分享的数据内容 - 无需认证的公开端点，但需要安全检查
router.get(
  '/public/:shareId',
  shareSecurityMiddleware,
  validateRequest(shareIdParamSchema),
  validateRequest(shareDataQuerySchema),
  ShareController.getSharedData
);

export { router as shareRoutes };