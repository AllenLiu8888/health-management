"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shareRoutes = void 0;
const express_1 = require("express");
const share_controller_1 = require("../controllers/share.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const validation_middleware_1 = require("../middleware/validation.middleware");
const shareSecurityMiddleware_1 = require("../middleware/shareSecurityMiddleware");
const share_validators_1 = require("../validators/share.validators");
const router = (0, express_1.Router)();
exports.shareRoutes = router;
// 私有路由（需要认证）
// 创建分享链接
router.post('/', auth_middleware_1.authenticateToken, (0, validation_middleware_1.validateRequest)(share_validators_1.createShareSchema), share_controller_1.ShareController.createShare);
// 获取用户的分享列表
router.get('/', auth_middleware_1.authenticateToken, (0, validation_middleware_1.validateRequest)(share_validators_1.shareListQuerySchema), share_controller_1.ShareController.getUserShares);
// 获取单个分享详情（用户自己的）
router.get('/:shareId', auth_middleware_1.authenticateToken, (0, validation_middleware_1.validateRequest)(share_validators_1.shareIdParamSchema), share_controller_1.ShareController.getShare);
// 更新分享
router.put('/:shareId', auth_middleware_1.authenticateToken, (0, validation_middleware_1.validateRequest)(share_validators_1.shareIdParamSchema), (0, validation_middleware_1.validateRequest)(share_validators_1.updateShareSchema), share_controller_1.ShareController.updateShare);
// 删除分享
router.delete('/:shareId', auth_middleware_1.authenticateToken, (0, validation_middleware_1.validateRequest)(share_validators_1.shareIdParamSchema), share_controller_1.ShareController.deleteShare);
// 获取分享统计
router.get('/:shareId/stats', auth_middleware_1.authenticateToken, (0, validation_middleware_1.validateRequest)(share_validators_1.shareIdParamSchema), share_controller_1.ShareController.getShareStats);
// 公开路由（无需认证）
// 获取分享的数据内容 - 无需认证的公开端点，但需要安全检查
router.get('/public/:shareId', shareSecurityMiddleware_1.shareSecurityMiddleware, (0, validation_middleware_1.validateRequest)(share_validators_1.shareIdParamSchema), (0, validation_middleware_1.validateRequest)(share_validators_1.shareDataQuerySchema), share_controller_1.ShareController.getSharedData);
