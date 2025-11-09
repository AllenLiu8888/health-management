"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UploadController = void 0;
const upload_service_1 = require("../services/upload.service");
const AppError_1 = require("../utils/errors/AppError");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
class UploadController {
    // 单文件上传
    static async uploadSingleFile(req, res) {
        try {
            const userId = req.user?.userId;
            const file = req.file;
            if (!file) {
                throw new AppError_1.AppError('没有文件被上传', 400, 'NO_FILE_UPLOADED');
            }
            const uploadData = {
                fileType: req.body.fileType,
                description: req.body.description,
                tags: req.body.tags
            };
            const result = await upload_service_1.UploadService.processFileUpload(userId, file, uploadData);
            res.status(201).json({
                success: true,
                message: '文件上传成功',
                data: result
            });
        }
        catch (error) {
            throw error;
        }
    }
    // 多文件上传
    static async uploadMultipleFiles(req, res) {
        try {
            const userId = req.user?.userId;
            const files = req.files;
            if (!files || files.length === 0) {
                throw new AppError_1.AppError('没有文件被上传', 400, 'NO_FILES_UPLOADED');
            }
            const uploadData = {
                fileType: req.body.fileType,
                description: req.body.description,
                tags: req.body.tags
            };
            const results = await upload_service_1.UploadService.processMultipleFileUpload(userId, files, uploadData);
            res.status(201).json({
                success: true,
                message: `成功上传 ${results.length} 个文件`,
                data: {
                    files: results,
                    totalUploaded: results.length,
                    totalRequested: files.length
                }
            });
        }
        catch (error) {
            throw error;
        }
    }
    // 头像上传
    static async uploadAvatar(req, res) {
        try {
            const userId = req.user?.userId;
            const file = req.file;
            if (!file) {
                throw new AppError_1.AppError('没有头像文件被上传', 400, 'NO_AVATAR_UPLOADED');
            }
            const uploadData = {
                fileType: 'profile_picture',
                description: req.body.description
            };
            const result = await upload_service_1.UploadService.processFileUpload(userId, file, uploadData);
            res.status(201).json({
                success: true,
                message: '头像上传成功',
                data: result
            });
        }
        catch (error) {
            throw error;
        }
    }
    // 获取用户文件列表
    static async getUserFiles(req, res) {
        try {
            const userId = req.user?.userId;
            const { fileType, page, limit } = req.query;
            const result = await upload_service_1.UploadService.getUserFiles(userId, fileType, page, limit);
            res.status(200).json({
                success: true,
                message: '获取文件列表成功',
                data: result
            });
        }
        catch (error) {
            throw error;
        }
    }
    // 获取文件详情
    static async getFileDetails(req, res) {
        try {
            const userId = req.user?.userId;
            const { fileId } = req.params;
            const result = await upload_service_1.UploadService.getFileById(fileId, userId);
            res.status(200).json({
                success: true,
                message: '获取文件详情成功',
                data: result
            });
        }
        catch (error) {
            throw error;
        }
    }
    // 删除文件
    static async deleteFile(req, res) {
        try {
            const userId = req.user?.userId;
            const { fileId } = req.params;
            await upload_service_1.UploadService.deleteFile(fileId, userId);
            res.status(200).json({
                success: true,
                message: '文件删除成功'
            });
        }
        catch (error) {
            throw error;
        }
    }
    // 更新文件元数据
    static async updateFileMetadata(req, res) {
        try {
            const userId = req.user?.userId;
            const { fileId } = req.params;
            const { description, tags } = req.body;
            const result = await upload_service_1.UploadService.updateFileMetadata(fileId, userId, {
                description,
                tags
            });
            res.status(200).json({
                success: true,
                message: '文件信息更新成功',
                data: result
            });
        }
        catch (error) {
            throw error;
        }
    }
    // 获取存储统计
    static async getStorageStats(req, res) {
        try {
            const userId = req.user?.userId;
            const result = await upload_service_1.UploadService.getUserStorageStats(userId);
            res.status(200).json({
                success: true,
                message: '获取存储统计成功',
                data: result
            });
        }
        catch (error) {
            throw error;
        }
    }
    // 文件下载/预览
    static async downloadFile(req, res) {
        try {
            const userId = req.user?.userId;
            const { fileId } = req.params;
            const { download } = req.query;
            const file = await upload_service_1.UploadService.getFileById(fileId, userId);
            // 构建文件路径
            const filePath = path_1.default.resolve(file.url.replace(/^\//, ''));
            // 检查文件是否存在
            if (!fs_1.default.existsSync(filePath)) {
                throw new AppError_1.AppError('文件不存在', 404, 'FILE_NOT_FOUND');
            }
            // 设置响应头
            res.setHeader('Content-Type', file.mimetype || 'application/octet-stream');
            if (download === 'true') {
                // 强制下载
                res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.originalName)}"`);
            }
            else {
                // 在线预览
                res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.originalName)}"`);
            }
            // 发送文件
            res.sendFile(filePath);
        }
        catch (error) {
            throw error;
        }
    }
    // 批量删除文件
    static async batchDeleteFiles(req, res) {
        try {
            const userId = req.user?.userId;
            const { fileIds } = req.body;
            const results = {
                deleted: [],
                errors: []
            };
            for (const fileId of fileIds) {
                try {
                    await upload_service_1.UploadService.deleteFile(fileId, userId);
                    results.deleted.push(fileId);
                }
                catch (error) {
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
        }
        catch (error) {
            throw error;
        }
    }
    // 搜索文件
    static async searchFiles(req, res) {
        try {
            const userId = req.user?.userId;
            const { q, fileType, page, limit, sortBy, sortOrder } = req.query;
            // 这里可以实现更复杂的搜索逻辑
            // 目前简化为按文件类型和描述搜索
            const result = await upload_service_1.UploadService.getUserFiles(userId, fileType, page, limit);
            // 过滤搜索结果（简化版本）
            const filteredFiles = result.files.filter(file => file.originalName.toLowerCase().includes(q.toLowerCase()) ||
                (file.metadata?.description && file.metadata.description.toLowerCase().includes(q.toLowerCase())) ||
                (file.metadata?.tags && file.metadata.tags.some(tag => tag.toLowerCase().includes(q.toLowerCase()))));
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
        }
        catch (error) {
            throw error;
        }
    }
    // 获取文件访问链接（临时链接）
    static async getFileAccessUrl(req, res) {
        try {
            const userId = req.user?.userId;
            const { fileId } = req.params;
            const file = await upload_service_1.UploadService.getFileById(fileId, userId);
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
        }
        catch (error) {
            throw error;
        }
    }
}
exports.UploadController = UploadController;
