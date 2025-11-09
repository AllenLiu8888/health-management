"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WeightController = void 0;
const Weight_model_1 = require("../models/Weight.model");
const cache_service_1 = require("../services/cache.service");
const performance_1 = require("../config/performance");
class WeightController {
    // 获取用户体重记录列表
    static async getWeights(req, res) {
        try {
            const userId = req.user.userId;
            const { startDate, endDate, limit = 20, sort = 'desc' } = req.query;
            const options = {};
            if (startDate)
                options.startDate = new Date(startDate);
            if (endDate)
                options.endDate = new Date(endDate);
            if (limit)
                options.limit = parseInt(limit);
            if (sort)
                options.sort = sort;
            const weights = await Weight_model_1.Weight.findByUserId(userId, options);
            res.json({
                success: true,
                data: weights,
                pagination: {
                    total: weights.length,
                    limit: options.limit,
                    hasMore: weights.length === options.limit
                }
            });
        }
        catch (error) {
            console.error('Get weights error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_WEIGHTS_ERROR',
                    message: '获取体重记录失败'
                }
            });
        }
    }
    // 获取最新体重记录
    static async getLatestWeight(req, res) {
        try {
            const userId = req.user.userId;
            const cacheKey = cache_service_1.cacheService.generateHealthDataKey(userId, 'weight', { type: 'latest' });
            const weight = await cache_service_1.cacheService.getOrSet(cacheKey, () => Weight_model_1.Weight.getLatest(userId), performance_1.performanceConfig.cache.ttl.healthStats);
            if (!weight) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'WEIGHT_NOT_FOUND',
                        message: '暂无体重记录'
                    }
                });
                return;
            }
            res.json({
                success: true,
                data: weight
            });
        }
        catch (error) {
            console.error('Get latest weight error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_LATEST_WEIGHT_ERROR',
                    message: '获取最新体重记录失败'
                }
            });
        }
    }
    // 获取单个体重记录
    static async getWeight(req, res) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;
            const weight = await Weight_model_1.Weight.findOne({ _id: id, userId });
            if (!weight) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'WEIGHT_NOT_FOUND',
                        message: '体重记录不存在'
                    }
                });
                return;
            }
            res.json({
                success: true,
                data: weight
            });
        }
        catch (error) {
            console.error('Get weight error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_WEIGHT_ERROR',
                    message: '获取体重记录失败'
                }
            });
        }
    }
    // 创建或更新今日体重记录
    static async createOrUpdateTodayWeight(req, res) {
        try {
            const userId = req.user.userId;
            const weightData = req.body;
            const weight = await Weight_model_1.Weight.createOrUpdateToday(userId, weightData);
            // 清除相关缓存
            cache_service_1.cacheService.clearHealthDataCache(userId, 'weight');
            cache_service_1.cacheService.clearStatsCache(userId, 'weight');
            res.status(201).json({
                success: true,
                data: weight,
                message: '体重记录保存成功'
            });
        }
        catch (error) {
            console.error('Create/update today weight error:', error);
            // 处理验证错误
            if (error.name === 'ValidationError') {
                const validationErrors = Object.values(error.errors).map((err) => err.message);
                res.status(400).json({
                    success: false,
                    error: {
                        code: 'VALIDATION_ERROR',
                        message: '数据验证失败',
                        details: validationErrors
                    }
                });
                return;
            }
            res.status(500).json({
                success: false,
                error: {
                    code: 'CREATE_UPDATE_WEIGHT_ERROR',
                    message: '保存体重记录失败'
                }
            });
        }
    }
    // 创建新的体重记录
    static async createWeight(req, res) {
        try {
            const userId = req.user.userId;
            const weightData = req.body;
            const weight = await Weight_model_1.Weight.create({
                ...weightData,
                userId
            });
            res.status(201).json({
                success: true,
                data: weight,
                message: '体重记录创建成功'
            });
        }
        catch (error) {
            console.error('Create weight error:', error);
            // 处理验证错误
            if (error.name === 'ValidationError') {
                const validationErrors = Object.values(error.errors).map((err) => err.message);
                res.status(400).json({
                    success: false,
                    error: {
                        code: 'VALIDATION_ERROR',
                        message: '数据验证失败',
                        details: validationErrors
                    }
                });
                return;
            }
            // 处理重复记录错误
            if (error.code === 11000) {
                res.status(409).json({
                    success: false,
                    error: {
                        code: 'DUPLICATE_RECORD',
                        message: '该日期已有体重记录，请使用更新接口'
                    }
                });
                return;
            }
            res.status(500).json({
                success: false,
                error: {
                    code: 'CREATE_WEIGHT_ERROR',
                    message: '创建体重记录失败'
                }
            });
        }
    }
    // 更新体重记录
    static async updateWeight(req, res) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;
            const updateData = req.body;
            const weight = await Weight_model_1.Weight.findOneAndUpdate({ _id: id, userId }, { $set: updateData }, { new: true, runValidators: true });
            if (!weight) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'WEIGHT_NOT_FOUND',
                        message: '体重记录不存在'
                    }
                });
                return;
            }
            // 清除相关缓存
            cache_service_1.cacheService.clearHealthDataCache(userId, 'weight');
            cache_service_1.cacheService.clearStatsCache(userId, 'weight');
            res.json({
                success: true,
                data: weight,
                message: '体重记录更新成功'
            });
        }
        catch (error) {
            console.error('Update weight error:', error);
            // 处理验证错误
            if (error.name === 'ValidationError') {
                const validationErrors = Object.values(error.errors).map((err) => err.message);
                res.status(400).json({
                    success: false,
                    error: {
                        code: 'VALIDATION_ERROR',
                        message: '数据验证失败',
                        details: validationErrors
                    }
                });
                return;
            }
            res.status(500).json({
                success: false,
                error: {
                    code: 'UPDATE_WEIGHT_ERROR',
                    message: '更新体重记录失败'
                }
            });
        }
    }
    // 删除体重记录
    static async deleteWeight(req, res) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;
            const weight = await Weight_model_1.Weight.findOneAndDelete({ _id: id, userId });
            if (!weight) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'WEIGHT_NOT_FOUND',
                        message: '体重记录不存在'
                    }
                });
                return;
            }
            res.json({
                success: true,
                message: '体重记录删除成功'
            });
        }
        catch (error) {
            console.error('Delete weight error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'DELETE_WEIGHT_ERROR',
                    message: '删除体重记录失败'
                }
            });
        }
    }
    // 获取体重统计数据
    static async getWeightStats(req, res) {
        try {
            const userId = req.user.userId;
            const { days = 30 } = req.query;
            const stats = await Weight_model_1.Weight.getStats(userId, parseInt(days));
            res.json({
                success: true,
                data: {
                    ...stats,
                    period: parseInt(days)
                }
            });
        }
        catch (error) {
            console.error('Get weight stats error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_WEIGHT_STATS_ERROR',
                    message: '获取体重统计失败'
                }
            });
        }
    }
    // 批量导入体重数据
    static async bulkImportWeights(req, res) {
        try {
            const userId = req.user.userId;
            const { weights } = req.body;
            if (!Array.isArray(weights) || weights.length === 0) {
                res.status(400).json({
                    success: false,
                    error: {
                        code: 'INVALID_DATA',
                        message: '请提供有效的体重数据数组'
                    }
                });
                return;
            }
            if (weights.length > 100) {
                res.status(400).json({
                    success: false,
                    error: {
                        code: 'TOO_MANY_RECORDS',
                        message: '单次最多只能导入100条记录'
                    }
                });
                return;
            }
            const results = {
                created: 0,
                updated: 0,
                failed: 0,
                errors: []
            };
            for (const weightData of weights) {
                try {
                    const weight = await Weight_model_1.Weight.createOrUpdateToday(userId, {
                        ...weightData,
                        date: new Date(weightData.date || Date.now())
                    });
                    if (weight.createdAt === weight.updatedAt) {
                        results.created++;
                    }
                    else {
                        results.updated++;
                    }
                }
                catch (error) {
                    results.failed++;
                    results.errors.push({
                        data: weightData,
                        error: error.message
                    });
                }
            }
            res.json({
                success: true,
                data: results,
                message: `导入完成：创建${results.created}条，更新${results.updated}条，失败${results.failed}条`
            });
        }
        catch (error) {
            console.error('Bulk import weights error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'BULK_IMPORT_ERROR',
                    message: '批量导入失败'
                }
            });
        }
    }
}
exports.WeightController = WeightController;
