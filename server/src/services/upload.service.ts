import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import { UploadedFile } from '../models/UploadedFile.model';
import { IUploadedFile, CreateFileUploadDTO, FileResponseDTO } from '../types/health.types';
import { AppError } from '../utils/errors/AppError';
import { deleteFile, createFileUrl, isImageFile } from '../config/upload';

export class UploadService {
  // 处理文件上传
  static async processFileUpload(
    userId: string,
    file: Express.Multer.File,
    uploadData: CreateFileUploadDTO
  ): Promise<FileResponseDTO> {
    try {
      let processedFilePath = file.path;
      let metadata: any = {
        description: uploadData.description,
        tags: uploadData.tags
      };

      // 如果是图片，处理图片并获取尺寸信息
      if (isImageFile(file.mimetype)) {
        const imageInfo = await this.processImage(file.path, uploadData.fileType);
        processedFilePath = imageInfo.path;
        metadata = {
          ...metadata,
          width: imageInfo.width,
          height: imageInfo.height
        };
      }

      // 创建文件记录
      const fileUrl = createFileUrl(processedFilePath);

      const uploadedFile = new UploadedFile({
        userId,
        originalName: file.originalname,
        filename: path.basename(processedFilePath),
        mimetype: file.mimetype,
        size: fs.statSync(processedFilePath).size,
        path: processedFilePath,
        url: fileUrl,
        fileType: uploadData.fileType,
        metadata,
        isActive: true
      });

      await uploadedFile.save();

      // 如果是头像，清理旧头像
      if (uploadData.fileType === 'profile_picture') {
        await (UploadedFile as any).cleanupOldProfilePictures(userId);
      }

      return this.transformToResponseDTO(uploadedFile);
    } catch (error) {
      // 如果出错，删除已上传的文件
      if (file.path) {
        await deleteFile(file.path).catch(() => {});
      }
      throw error;
    }
  }

  // 处理多文件上传
  static async processMultipleFileUpload(
    userId: string,
    files: Express.Multer.File[],
    uploadData: CreateFileUploadDTO
  ): Promise<FileResponseDTO[]> {
    const results: FileResponseDTO[] = [];
    const errors: string[] = [];

    for (const file of files) {
      try {
        const result = await this.processFileUpload(userId, file, uploadData);
        results.push(result);
      } catch (error) {
        errors.push(`${file.originalname}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    if (errors.length > 0 && results.length === 0) {
      throw new AppError(
        `All file uploads failed: ${errors.join(', ')}`,
        400,
        'ALL_UPLOADS_FAILED'
      );
    }

    return results;
  }

  // 图片处理
  private static async processImage(
    filePath: string,
    fileType: string
  ): Promise<{ path: string; width: number; height: number }> {
    try {
      const image = sharp(filePath);
      const metadata = await image.metadata();

      let processedImage = image;

      // 根据文件类型应用不同的处理策略
      switch (fileType) {
        case 'profile_picture':
          // 头像：调整为正方形，最大尺寸 400x400
          processedImage = image
            .resize(400, 400, {
              fit: 'cover',
              position: 'center'
            })
            .jpeg({ quality: 85 });
          break;

        case 'progress_photo':
          // 进度照片：保持比例，最大宽度 800px
          if (metadata.width && metadata.width > 800) {
            processedImage = image
              .resize(800, null, {
                withoutEnlargement: true
              })
              .jpeg({ quality: 90 });
          }
          break;

        case 'training_image':
          // 训练图片：保持比例，最大宽度 1200px
          if (metadata.width && metadata.width > 1200) {
            processedImage = image
              .resize(1200, null, {
                withoutEnlargement: true
              })
              .jpeg({ quality: 85 });
          }
          break;

        default:
          // 其他图片：保持原始尺寸，但优化质量
          processedImage = image.jpeg({ quality: 90 });
      }

      // 生成处理后的文件路径
      const ext = path.extname(filePath);
      const baseName = path.basename(filePath, ext);
      const dirName = path.dirname(filePath);
      const processedPath = path.join(dirName, `${baseName}-processed.jpg`);

      // 保存处理后的图片
      await processedImage.toFile(processedPath);

      // 获取处理后的图片信息
      const processedMetadata = await sharp(processedPath).metadata();

      // 删除原始文件
      await deleteFile(filePath);

      return {
        path: processedPath,
        width: processedMetadata.width || 0,
        height: processedMetadata.height || 0
      };
    } catch (error) {
      throw new AppError(
        'Failed to process image',
        500,
        'IMAGE_PROCESSING_FAILED'
      );
    }
  }

  // 获取用户文件列表
  static async getUserFiles(
    userId: string,
    fileType?: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{
    files: FileResponseDTO[];
    total: number;
    currentPage: number;
    totalPages: number;
  }> {
    const query: any = {
      userId,
      isActive: true
    };

    if (fileType) {
      query.fileType = fileType;
    }

    const skip = (page - 1) * limit;

    const [files, total] = await Promise.all([
      UploadedFile.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      UploadedFile.countDocuments(query)
    ]);

    return {
      files: files.map(file => this.transformToResponseDTO(file as any)),
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit)
    };
  }

  // 获取文件详情
  static async getFileById(fileId: string, userId: string): Promise<FileResponseDTO> {
    const file = await UploadedFile.findOne({
      _id: fileId,
      userId,
      isActive: true
    });

    if (!file) {
      throw new AppError('File not found', 404, 'FILE_NOT_FOUND');
    }

    return this.transformToResponseDTO(file);
  }

  // 删除文件
  static async deleteFile(fileId: string, userId: string): Promise<void> {
    const file = await UploadedFile.findOne({
      _id: fileId,
      userId,
      isActive: true
    });

    if (!file) {
      throw new AppError('File not found', 404, 'FILE_NOT_FOUND');
    }

    // 删除物理文件
    await deleteFile(file.path).catch(() => {
      // 忽略文件删除错误，只记录日志
      console.warn(`Failed to delete physical file: ${file.path}`);
    });

    // 标记为删除
    file.isActive = false;
    await file.save();
  }

  // 更新文件元数据
  static async updateFileMetadata(
    fileId: string,
    userId: string,
    metadata: {
      description?: string;
      tags?: string[];
    }
  ): Promise<FileResponseDTO> {
    const file = await UploadedFile.findOne({
      _id: fileId,
      userId,
      isActive: true
    });

    if (!file) {
      throw new AppError('File not found', 404, 'FILE_NOT_FOUND');
    }

    // 更新元数据
    if (metadata.description !== undefined) {
      file.metadata = file.metadata || {};
      file.metadata.description = metadata.description;
    }

    if (metadata.tags !== undefined) {
      file.metadata = file.metadata || {};
      file.metadata.tags = metadata.tags;
    }

    await file.save();

    return this.transformToResponseDTO(file);
  }

  // 获取用户存储统计
  static async getUserStorageStats(userId: string): Promise<{
    totalFiles: number;
    totalSize: number;
    fileTypeBreakdown: Array<{
      fileType: string;
      count: number;
      size: number;
    }>;
    storageUsedPercentage: number;
  }> {
    const storageLimit = 1024 * 1024 * 1024; // 1GB per user

    const stats = await UploadedFile.aggregate([
      {
        $match: {
          userId: userId,
          isActive: true
        }
      },
      {
        $group: {
          _id: '$fileType',
          count: { $sum: 1 },
          size: { $sum: '$size' }
        }
      }
    ]);

    const totalStats = await UploadedFile.aggregate([
      {
        $match: {
          userId: userId,
          isActive: true
        }
      },
      {
        $group: {
          _id: null,
          totalFiles: { $sum: 1 },
          totalSize: { $sum: '$size' }
        }
      }
    ]);

    const total = totalStats[0] || { totalFiles: 0, totalSize: 0 };

    return {
      totalFiles: total.totalFiles,
      totalSize: total.totalSize,
      fileTypeBreakdown: stats.map(stat => ({
        fileType: stat._id,
        count: stat.count,
        size: stat.size
      })),
      storageUsedPercentage: (total.totalSize / storageLimit) * 100
    };
  }

  // 转换为响应DTO
  private static transformToResponseDTO(file: IUploadedFile): FileResponseDTO {
    return {
      id: (file._id as any).toString(),
      originalName: file.originalName,
      filename: file.filename,
      mimetype: file.mimetype,
      url: file.url,
      fileType: file.fileType,
      size: file.size,
      metadata: file.metadata,
      createdAt: file.createdAt
    };
  }
}