import { Response } from 'express';
import { UploadService } from '../services/upload.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { AppError } from '../utils/errors/AppError';
import { CreateFileUploadDTO } from '../types/health.types';
import path from 'path';
import fs from 'fs';

export class UploadController {
  // 单文件上传
  static async uploadSingleFile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId!;
      const file = req.file;

      if (!file) {
        throw new AppError('没有文件被上传', 400, 'NO_FILE_UPLOADED');
      }

      const uploadData: CreateFileUploadDTO = {
        fileType: req.body.fileType,
        description: req.body.description,
        tags: req.body.tags
      };

      const result = await UploadService.processFileUpload(userId, file, uploadData);

      res.status(201).json({
        success: true,
        message: '文件上传成功',
        data: result
      });
    } catch (error) {
      throw error;
    }
  }

  // 多文件上传
  static async uploadMultipleFiles(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId!;
      const files = req.files as Express.Multer.File[];

      if (!files || files.length === 0) {
        throw new AppError('没有文件被上传', 400, 'NO_FILES_UPLOADED');
      }

      const uploadData: CreateFileUploadDTO = {
        fileType: req.body.fileType,
        description: req.body.description,
        tags: req.body.tags
      };

      const results = await UploadService.processMultipleFileUpload(userId, files, uploadData);

      res.status(201).json({
        success: true,
        message: `成功上传 ${results.length} 个文件`,
        data: {
          files: results,
          totalUploaded: results.length,
          totalRequested: files.length
        }
      });
    } catch (error) {
      throw error;
    }
  }

  // 头像上传
  static async uploadAvatar(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId!;
      const file = req.file;

      if (!file) {
        throw new AppError('没有头像文件被上传', 400, 'NO_AVATAR_UPLOADED');
      }

      const uploadData: CreateFileUploadDTO = {
        fileType: 'profile_picture',
        description: req.body.description
      };

      const result = await UploadService.processFileUpload(userId, file, uploadData);

      res.status(201).json({
        success: true,
        message: '头像上传成功',
        data: result
      });
    } catch (error) {
      throw error;
    }
  }

  // 获取用户文件列表
  static async getUserFiles(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId!;
      const { fileType, page, limit } = req.query as any;

      const result = await UploadService.getUserFiles(userId, fileType, page, limit);

      res.status(200).json({
        success: true,
        message: '获取文件列表成功',
        data: result
      });
    } catch (error) {
      throw error;
    }
  }

  // 获取文件详情
  static async getFileDetails(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId!;
      const { fileId } = req.params;

      const result = await UploadService.getFileById(fileId, userId);

      res.status(200).json({
        success: true,
        message: '获取文件详情成功',
        data: result
      });
    } catch (error) {
      throw error;
    }
  }

  // 删除文件
  static async deleteFile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId!;
      const { fileId } = req.params;

      await UploadService.deleteFile(fileId, userId);

      res.status(200).json({
        success: true,
        message: '文件删除成功'
      });
    } catch (error) {
      throw error;
    }
  }

  // 更新文件元数据
  static async updateFileMetadata(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId!;
      const { fileId } = req.params;
      const { description, tags } = req.body;

      const result = await UploadService.updateFileMetadata(fileId, userId, {
        description,
        tags
      });

      res.status(200).json({
        success: true,
        message: '文件信息更新成功',
        data: result
      });
    } catch (error) {
      throw error;
    }
  }

  // 获取存储统计
  static async getStorageStats(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId!;

      const result = await UploadService.getUserStorageStats(userId);

      res.status(200).json({
        success: true,
        message: '获取存储统计成功',
        data: result
      });
    } catch (error) {
      throw error;
    }
  }

  // 文件下载/预览
  static async downloadFile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId!;
      const { fileId } = req.params;
      const { download } = req.query;

      const file = await UploadService.getFileById(fileId, userId);

      // 构建文件路径
      const filePath = path.resolve(file.url.replace(/^\//, ''));

      // 检查文件是否存在
      if (!fs.existsSync(filePath)) {
        throw new AppError('文件不存在', 404, 'FILE_NOT_FOUND');
      }

      // 设置响应头
      res.setHeader('Content-Type', file.mimetype || 'application/octet-stream');

      if (download === 'true') {
        // 强制下载
        res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.originalName)}"`);
      } else {
        // 在线预览
        res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.originalName)}"`);
      }

      // 发送文件
      res.sendFile(filePath);
    } catch (error) {
      throw error;
    }
  }

  // 批量删除文件
  static async batchDeleteFiles(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId!;
      const { fileIds } = req.body;

      const results = {
        deleted: [] as string[],
        errors: [] as { fileId: string; error: string }[]
      };

      for (const fileId of fileIds) {
        try {
          await UploadService.deleteFile(fileId, userId);
          results.deleted.push(fileId);
        } catch (error) {
          results.errors.push({
            fileId,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      res.status(200).json({
        success: true,
        message: `批量删除完成，成功删除 ${results.deleted.length} 个文件`,
        data: results
      });
    } catch (error) {
      throw error;
    }
  }

  // 搜索文件
  static async searchFiles(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId!;
      const { q, fileType, page, limit, sortBy, sortOrder } = req.query as any;

      // 这里可以实现更复杂的搜索逻辑
      // 目前简化为按文件类型和描述搜索
      const result = await UploadService.getUserFiles(userId, fileType, page, limit);

      // 过滤搜索结果（简化版本）
      const filteredFiles = result.files.filter(file =>
        file.originalName.toLowerCase().includes(q.toLowerCase()) ||
        (file.metadata?.description && file.metadata.description.toLowerCase().includes(q.toLowerCase())) ||
        (file.metadata?.tags && file.metadata.tags.some(tag => tag.toLowerCase().includes(q.toLowerCase())))
      );

      res.status(200).json({
        success: true,
        message: '文件搜索成功',
        data: {
          files: filteredFiles,
          total: filteredFiles.length,
          currentPage: page,
          totalPages: Math.ceil(filteredFiles.length / limit),
          searchQuery: q
        }
      });
    } catch (error) {
      throw error;
    }
  }

  // 获取文件访问链接（临时链接）
  static async getFileAccessUrl(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId!;
      const { fileId } = req.params;

      const file = await UploadService.getFileById(fileId, userId);

      // 生成临时访问链接（这里简化为直接返回URL）
      const accessUrl = file.url;
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24小时后过期

      res.status(200).json({
        success: true,
        message: '获取文件访问链接成功',
        data: {
          fileId,
          accessUrl,
          expiresAt,
          directAccess: true
        }
      });
    } catch (error) {
      throw error;
    }
  }
}