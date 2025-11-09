"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShareController = void 0;
const Share_model_1 = require("../models/Share.model");
const Weight_model_1 = require("../models/Weight.model");
const Measurement_model_1 = require("../models/Measurement.model");
const Training_model_1 = require("../models/Training.model");
const Sleep_model_1 = require("../models/Sleep.model");
const User_model_1 = require("../models/User.model");
const AppError_1 = require("../utils/errors/AppError");
const logger_1 = require("../utils/logger");
class ShareController {
    // 创建分享链接
    static async createShare(req, res) {
        try {
            const userId = req.user.userId;
            const shareData = req.body;
            // 检查用户是否存在
            const user = await User_model_1.User.findById(userId);
            if (!user) {
                throw new AppError_1.AppError('用户不存在', 404, 'USER_NOT_FOUND');
            }
            // 生成唯一分享ID
            let shareId;
            let attempts = 0;
            const maxAttempts = 10;
            do {
                shareId = Share_model_1.Share.generateShareId();
                const existingShare = await Share_model_1.Share.findOne({ shareId });
                if (!existingShare)
                    break;
                attempts++;
                if (attempts >= maxAttempts) {
                    throw new AppError_1.AppError('生成分享ID失败，请重试', 500, 'SHARE_ID_GENERATION_FAILED');
                }
            } while (attempts < maxAttempts);
            // 创建分享记录
            const share = new Share_model_1.Share({
                userId,
                shareId,
                title: shareData.title,
                description: shareData.description,
                dataTypes: shareData.dataTypes,
                dateRange: shareData.dateRange,
                settings: shareData.settings,
                expiresAt: shareData.expiresAt
            });
            await share.save();
            // 构建响应数据
            const response = {
                shareId: share.shareId,
                title: share.title,
                description: share.description,
                dataTypes: share.dataTypes,
                dateRange: share.dateRange,
                settings: share.settings,
                accessCount: share.accessCount,
                lastAccessed: share.lastAccessed,
                expiresAt: share.expiresAt,
                isActive: share.isActive,
                createdAt: share.createdAt,
                shareUrl: share.shareUrl
            };
            logger_1.logger.info('Share created successfully', {
                userId,
                shareId: share.shareId,
                dataTypes: share.dataTypes
            });
            res.status(201).json({
                success: true,
                data: response,
                message: '分享链接创建成功'
            });
        }
        catch (error) {
            logger_1.logger.error('Create share failed', {
                error: error.message,
                userId: req.user?.userId
            });
            if (error instanceof AppError_1.AppError) {
                res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code,
                        message: error.message
                    }
                });
            }
            else {
                res.status(500).json({
                    success: false,
                    error: {
                        code: 'INTERNAL_ERROR',
                        message: '创建分享链接失败'
                    }
                });
            }
        }
    }
    // 获取用户的分享列表
    static async getUserShares(req, res) {
        try {
            const userId = req.user.userId;
            const { page = 1, limit = 10, isActive, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
            // 构建查询条件
            const filter = { userId };
            if (isActive !== undefined) {
                filter.isActive = isActive;
            }
            // 构建排序
            const sort = {};
            sort[sortBy] = sortOrder === 'asc' ? 1 : -1;
            // 分页查询
            const skip = (page - 1) * limit;
            const [shares, total] = await Promise.all([
                Share_model_1.Share.find(filter)
                    .sort(sort)
                    .skip(skip)
                    .limit(limit)
                    .lean(),
                Share_model_1.Share.countDocuments(filter)
            ]);
            // 构建响应数据
            const shareList = shares.map(share => ({
                shareId: share.shareId,
                title: share.title,
                description: share.description,
                dataTypes: share.dataTypes,
                dateRange: share.dateRange,
                settings: share.settings,
                accessCount: share.accessCount,
                lastAccessed: share.lastAccessed,
                expiresAt: share.expiresAt,
                isActive: share.isActive,
                createdAt: share.createdAt,
                shareUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/share/${share.shareId}`
            }));
            res.json({
                success: true,
                data: {
                    shares: shareList,
                    pagination: {
                        page: page,
                        limit: limit,
                        total,
                        totalPages: Math.ceil(total / limit)
                    }
                }
            });
        }
        catch (error) {
            logger_1.logger.error('Get user shares failed', {
                error: error.message,
                userId: req.user?.userId
            });
            res.status(500).json({
                success: false,
                error: {
                    code: 'INTERNAL_ERROR',
                    message: '获取分享列表失败'
                }
            });
        }
    }
    // 获取单个分享详情
    static async getShare(req, res) {
        try {
            const userId = req.user.userId;
            const { shareId } = req.params;
            const share = await Share_model_1.Share.findOne({ shareId, userId });
            if (!share) {
                throw new AppError_1.AppError('分享不存在', 404, 'SHARE_NOT_FOUND');
            }
            const response = {
                shareId: share.shareId,
                title: share.title,
                description: share.description,
                dataTypes: share.dataTypes,
                dateRange: share.dateRange,
                settings: share.settings,
                accessCount: share.accessCount,
                lastAccessed: share.lastAccessed,
                expiresAt: share.expiresAt,
                isActive: share.isActive,
                createdAt: share.createdAt,
                shareUrl: share.shareUrl
            };
            res.json({
                success: true,
                data: response
            });
        }
        catch (error) {
            logger_1.logger.error('Get share failed', {
                error: error.message,
                shareId: req.params.shareId,
                userId: req.user?.userId
            });
            if (error instanceof AppError_1.AppError) {
                res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code,
                        message: error.message
                    }
                });
            }
            else {
                res.status(500).json({
                    success: false,
                    error: {
                        code: 'INTERNAL_ERROR',
                        message: '获取分享详情失败'
                    }
                });
            }
        }
    }
    // 更新分享
    static async updateShare(req, res) {
        try {
            const userId = req.user.userId;
            const { shareId } = req.params;
            const updateData = req.body;
            const share = await Share_model_1.Share.findOne({ shareId, userId });
            if (!share) {
                throw new AppError_1.AppError('分享不存在', 404, 'SHARE_NOT_FOUND');
            }
            // 更新字段
            Object.assign(share, updateData);
            await share.save();
            const response = {
                shareId: share.shareId,
                title: share.title,
                description: share.description,
                dataTypes: share.dataTypes,
                dateRange: share.dateRange,
                settings: share.settings,
                accessCount: share.accessCount,
                lastAccessed: share.lastAccessed,
                expiresAt: share.expiresAt,
                isActive: share.isActive,
                createdAt: share.createdAt,
                shareUrl: share.shareUrl
            };
            logger_1.logger.info('Share updated successfully', {
                userId,
                shareId: share.shareId,
                updatedFields: Object.keys(updateData)
            });
            res.json({
                success: true,
                data: response,
                message: '分享更新成功'
            });
        }
        catch (error) {
            logger_1.logger.error('Update share failed', {
                error: error.message,
                shareId: req.params.shareId,
                userId: req.user?.userId
            });
            if (error instanceof AppError_1.AppError) {
                res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code,
                        message: error.message
                    }
                });
            }
            else {
                res.status(500).json({
                    success: false,
                    error: {
                        code: 'INTERNAL_ERROR',
                        message: '更新分享失败'
                    }
                });
            }
        }
    }
    // 删除分享
    static async deleteShare(req, res) {
        try {
            const userId = req.user.userId;
            const { shareId } = req.params;
            const share = await Share_model_1.Share.findOne({ shareId, userId });
            if (!share) {
                throw new AppError_1.AppError('分享不存在', 404, 'SHARE_NOT_FOUND');
            }
            await Share_model_1.Share.deleteOne({ _id: share._id });
            logger_1.logger.info('Share deleted successfully', {
                userId,
                shareId: share.shareId
            });
            res.json({
                success: true,
                message: '分享删除成功'
            });
        }
        catch (error) {
            logger_1.logger.error('Delete share failed', {
                error: error.message,
                shareId: req.params.shareId,
                userId: req.user?.userId
            });
            if (error instanceof AppError_1.AppError) {
                res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code,
                        message: error.message
                    }
                });
            }
            else {
                res.status(500).json({
                    success: false,
                    error: {
                        code: 'INTERNAL_ERROR',
                        message: '删除分享失败'
                    }
                });
            }
        }
    }
    // 获取公开分享的数据（无需认证）
    static async getSharedData(req, res) {
        try {
            const { shareId } = req.params;
            const { format = 'json', includeStats = false } = req.query;
            // 查找活跃的分享
            const share = await Share_model_1.Share.findActiveShare(shareId);
            if (!share) {
                throw new AppError_1.AppError('分享不存在或已过期', 404, 'SHARE_NOT_FOUND');
            }
            if (!share.settings.isPublic) {
                throw new AppError_1.AppError('此分享为私有，无法访问', 403, 'SHARE_PRIVATE');
            }
            // 增加访问次数
            await share.incrementAccess();
            // 获取分享的数据
            const { start, end } = share.dateRange;
            const data = {};
            // 并行获取各类型数据
            const dataPromises = [];
            if (share.dataTypes.includes('weight')) {
                dataPromises.push(Weight_model_1.Weight.find({
                    userId: share.userId,
                    date: { $gte: start, $lte: end }
                })
                    .sort({ date: 1 })
                    .select('-userId -__v')
                    .lean()
                    .then(weights => ({ type: 'weight', data: weights })));
            }
            if (share.dataTypes.includes('measurements')) {
                dataPromises.push(Measurement_model_1.Measurement.find({
                    userId: share.userId,
                    date: { $gte: start, $lte: end }
                })
                    .sort({ date: 1 })
                    .select('-userId -__v')
                    .lean()
                    .then(measurements => ({ type: 'measurements', data: measurements })));
            }
            if (share.dataTypes.includes('training')) {
                dataPromises.push(Training_model_1.Training.find({
                    userId: share.userId,
                    date: { $gte: start, $lte: end }
                })
                    .sort({ date: 1 })
                    .select('-userId -__v')
                    .lean()
                    .then(trainings => ({ type: 'training', data: trainings })));
            }
            if (share.dataTypes.includes('sleep')) {
                dataPromises.push(Sleep_model_1.Sleep.find({
                    userId: share.userId,
                    date: { $gte: start, $lte: end }
                })
                    .sort({ date: 1 })
                    .select('-userId -__v')
                    .lean()
                    .then(sleeps => ({ type: 'sleep', data: sleeps })));
            }
            const dataResults = await Promise.all(dataPromises);
            // 组织数据
            dataResults.forEach(result => {
                data[result.type] = result.data;
            });
            // 构建响应
            const response = {
                share: {
                    title: share.title,
                    description: share.description,
                    dataTypes: share.dataTypes,
                    dateRange: share.dateRange,
                    settings: {
                        allowDownload: share.settings.allowDownload,
                        showPersonalInfo: share.settings.showPersonalInfo
                    },
                    createdAt: share.createdAt
                },
                data
            };
            // 添加用户信息（如果允许）
            if (share.settings.showPersonalInfo && share.userId) {
                response.user = {
                    name: share.userId.profile?.name,
                    avatar: share.userId.profile?.avatar
                };
            }
            // 添加统计信息（如果请求）
            if (includeStats) {
                const totalRecords = Object.values(data).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);
                response.stats = {
                    totalRecords,
                    dateRange: share.dateRange
                };
            }
            // 根据格式返回数据
            if (format === 'csv') {
                // TODO: 实现CSV格式导出
                res.setHeader('Content-Type', 'text/csv');
                res.setHeader('Content-Disposition', `attachment; filename="${share.title}.csv"`);
                res.send('CSV export not implemented yet');
            }
            else {
                res.json({
                    success: true,
                    data: response
                });
            }
            logger_1.logger.info('Shared data accessed', {
                shareId: share.shareId,
                accessCount: share.accessCount,
                dataTypes: share.dataTypes
            });
        }
        catch (error) {
            logger_1.logger.error('Get shared data failed', {
                error: error.message,
                shareId: req.params.shareId
            });
            if (error instanceof AppError_1.AppError) {
                res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code,
                        message: error.message
                    }
                });
            }
            else {
                res.status(500).json({
                    success: false,
                    error: {
                        code: 'INTERNAL_ERROR',
                        message: '获取分享数据失败'
                    }
                });
            }
        }
    }
    // 获取分享统计
    static async getShareStats(req, res) {
        try {
            const userId = req.user.userId;
            const { shareId } = req.params;
            const share = await Share_model_1.Share.findOne({ shareId, userId });
            if (!share) {
                throw new AppError_1.AppError('分享不存在', 404, 'SHARE_NOT_FOUND');
            }
            const stats = share.getStats();
            res.json({
                success: true,
                data: stats
            });
        }
        catch (error) {
            logger_1.logger.error('Get share stats failed', {
                error: error.message,
                shareId: req.params.shareId,
                userId: req.user?.userId
            });
            if (error instanceof AppError_1.AppError) {
                res.status(error.statusCode).json({
                    success: false,
                    error: {
                        code: error.code,
                        message: error.message
                    }
                });
            }
            else {
                res.status(500).json({
                    success: false,
                    error: {
                        code: 'INTERNAL_ERROR',
                        message: '获取分享统计失败'
                    }
                });
            }
        }
    }
}
exports.ShareController = ShareController;
