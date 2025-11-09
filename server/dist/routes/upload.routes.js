"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadRoutes = void 0;
const express_1 = require("express");
const upload_controller_1 = require("../controllers/upload.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const validation_middleware_1 = require("../middleware/validation.middleware");
const upload_1 = require("../config/upload");
const upload_validators_1 = require("../validators/upload.validators");
const router = (0, express_1.Router)();
exports.uploadRoutes = router;
// 所有上传路由都需要认证
router.use(auth_middleware_1.authenticateToken);
// 单文件上传
router.post('/single', (0, upload_1.uploadSingle)('file'), (0, validation_middleware_1.validateRequest)(upload_validators_1.uploadSingleFileSchema), upload_controller_1.UploadController.uploadSingleFile);
// 多文件上传
router.post('/multiple', (0, upload_1.uploadMultiple)('files', 5), (0, validation_middleware_1.validateRequest)(upload_validators_1.uploadMultipleFilesSchema), upload_controller_1.UploadController.uploadMultipleFiles);
// 头像上传（专用端点）
router.post('/avatar', upload_1.uploadAvatar, (0, validation_middleware_1.validateRequest)(upload_validators_1.uploadAvatarSchema), upload_controller_1.UploadController.uploadAvatar);
// 获取用户文件列表
router.get('/files', (0, validation_middleware_1.validateRequest)(upload_validators_1.getFilesQuerySchema), upload_controller_1.UploadController.getUserFiles);
// 搜索文件
router.get('/search', (0, validation_middleware_1.validateRequest)(upload_validators_1.searchFilesQuerySchema), upload_controller_1.UploadController.searchFiles);
// 获取存储统计
router.get('/stats', (0, validation_middleware_1.validateRequest)(upload_validators_1.storageStatsQuerySchema), upload_controller_1.UploadController.getStorageStats);
// 获取文件详情
router.get('/files/:fileId', (0, validation_middleware_1.validateRequest)(upload_validators_1.fileIdParamSchema), upload_controller_1.UploadController.getFileDetails);
// 文件下载/预览
router.get('/files/:fileId/download', (0, validation_middleware_1.validateRequest)(upload_validators_1.downloadFileParamSchema), upload_controller_1.UploadController.downloadFile);
// 获取文件访问链接
router.get('/files/:fileId/access-url', (0, validation_middleware_1.validateRequest)(upload_validators_1.fileIdParamSchema), upload_controller_1.UploadController.getFileAccessUrl);
// 更新文件元数据
router.patch('/files/:fileId', (0, validation_middleware_1.validateRequest)(upload_validators_1.updateFileMetadataSchema), upload_controller_1.UploadController.updateFileMetadata);
// 删除单个文件
router.delete('/files/:fileId', (0, validation_middleware_1.validateRequest)(upload_validators_1.fileIdParamSchema), upload_controller_1.UploadController.deleteFile);
// 批量删除文件
router.delete('/files', (0, validation_middleware_1.validateRequest)(upload_validators_1.batchDeleteFilesSchema), upload_controller_1.UploadController.batchDeleteFiles);
