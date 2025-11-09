import { Router } from 'express';
import { UploadController } from '../controllers/upload.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import { uploadSingle, uploadMultiple, uploadAvatar } from '../config/upload';
import {
  uploadSingleFileSchema,
  uploadMultipleFilesSchema,
  uploadAvatarSchema,
  getFilesQuerySchema,
  fileIdParamSchema,
  updateFileMetadataSchema,
  storageStatsQuerySchema,
  searchFilesQuerySchema,
  batchDeleteFilesSchema,
  downloadFileParamSchema
} from '../validators/upload.validators';

const router = Router();

// 所有上传路由都需要认证
router.use(authenticateToken);

// 单文件上传
router.post(
  '/single',
  uploadSingle('file'),
  validateRequest(uploadSingleFileSchema),
  UploadController.uploadSingleFile
);

// 多文件上传
router.post(
  '/multiple',
  uploadMultiple('files', 5),
  validateRequest(uploadMultipleFilesSchema),
  UploadController.uploadMultipleFiles
);

// 头像上传（专用端点）
router.post(
  '/avatar',
  uploadAvatar,
  validateRequest(uploadAvatarSchema),
  UploadController.uploadAvatar
);

// 获取用户文件列表
router.get(
  '/files',
  validateRequest(getFilesQuerySchema),
  UploadController.getUserFiles
);

// 搜索文件
router.get(
  '/search',
  validateRequest(searchFilesQuerySchema),
  UploadController.searchFiles
);

// 获取存储统计
router.get(
  '/stats',
  validateRequest(storageStatsQuerySchema),
  UploadController.getStorageStats
);

// 获取文件详情
router.get(
  '/files/:fileId',
  validateRequest(fileIdParamSchema),
  UploadController.getFileDetails
);

// 文件下载/预览
router.get(
  '/files/:fileId/download',
  validateRequest(downloadFileParamSchema),
  UploadController.downloadFile
);

// 获取文件访问链接
router.get(
  '/files/:fileId/access-url',
  validateRequest(fileIdParamSchema),
  UploadController.getFileAccessUrl
);

// 更新文件元数据
router.patch(
  '/files/:fileId',
  validateRequest(updateFileMetadataSchema),
  UploadController.updateFileMetadata
);

// 删除单个文件
router.delete(
  '/files/:fileId',
  validateRequest(fileIdParamSchema),
  UploadController.deleteFile
);

// 批量删除文件
router.delete(
  '/files',
  validateRequest(batchDeleteFilesSchema),
  UploadController.batchDeleteFiles
);

export { router as uploadRoutes };