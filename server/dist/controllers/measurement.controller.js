"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MeasurementController = void 0;
const Measurement_model_1 = require("../models/Measurement.model");
class MeasurementController {
    // 获取用户围度记录列表
    static async getMeasurements(req, res) {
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
            const measurements = await Measurement_model_1.Measurement.findByUserId(userId, options);
            res.json({
                success: true,
                data: measurements,
                pagination: {
                    total: measurements.length,
                    limit: options.limit,
                    hasMore: measurements.length === options.limit
                }
            });
        }
        catch (error) {
            console.error('Get measurements error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_MEASUREMENTS_ERROR',
                    message: '获取围度记录失败'
                }
            });
        }
    }
    // 获取最新围度记录
    static async getLatestMeasurement(req, res) {
        try {
            const userId = req.user.userId;
            const measurement = await Measurement_model_1.Measurement.getLatest(userId);
            if (!measurement) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'MEASUREMENT_NOT_FOUND',
                        message: '暂无围度记录'
                    }
                });
                return;
            }
            res.json({
                success: true,
                data: measurement
            });
        }
        catch (error) {
            console.error('Get latest measurement error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_LATEST_MEASUREMENT_ERROR',
                    message: '获取最新围度记录失败'
                }
            });
        }
    }
    // 获取单个围度记录
    static async getMeasurement(req, res) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;
            const measurement = await Measurement_model_1.Measurement.findOne({ _id: id, userId });
            if (!measurement) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'MEASUREMENT_NOT_FOUND',
                        message: '围度记录不存在'
                    }
                });
                return;
            }
            res.json({
                success: true,
                data: measurement
            });
        }
        catch (error) {
            console.error('Get measurement error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_MEASUREMENT_ERROR',
                    message: '获取围度记录失败'
                }
            });
        }
    }
    // 创建或更新今日围度记录
    static async createOrUpdateTodayMeasurement(req, res) {
        try {
            const userId = req.user.userId;
            const measurementData = req.body;
            const measurement = await Measurement_model_1.Measurement.createOrUpdateToday(userId, measurementData);
            res.status(201).json({
                success: true,
                data: measurement,
                message: '围度记录保存成功'
            });
        }
        catch (error) {
            console.error('Create/update today measurement error:', error);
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
                    code: 'CREATE_UPDATE_MEASUREMENT_ERROR',
                    message: '保存围度记录失败'
                }
            });
        }
    }
    // 创建新的围度记录
    static async createMeasurement(req, res) {
        try {
            const userId = req.user.userId;
            const measurementData = req.body;
            const measurement = await Measurement_model_1.Measurement.create({
                ...measurementData,
                userId
            });
            res.status(201).json({
                success: true,
                data: measurement,
                message: '围度记录创建成功'
            });
        }
        catch (error) {
            console.error('Create measurement error:', error);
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
                        message: '该日期已有围度记录，请使用更新接口'
                    }
                });
                return;
            }
            res.status(500).json({
                success: false,
                error: {
                    code: 'CREATE_MEASUREMENT_ERROR',
                    message: '创建围度记录失败'
                }
            });
        }
    }
    // 更新围度记录
    static async updateMeasurement(req, res) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;
            const updateData = req.body;
            const measurement = await Measurement_model_1.Measurement.findOneAndUpdate({ _id: id, userId }, { $set: updateData }, { new: true, runValidators: true });
            if (!measurement) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'MEASUREMENT_NOT_FOUND',
                        message: '围度记录不存在'
                    }
                });
                return;
            }
            res.json({
                success: true,
                data: measurement,
                message: '围度记录更新成功'
            });
        }
        catch (error) {
            console.error('Update measurement error:', error);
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
                    code: 'UPDATE_MEASUREMENT_ERROR',
                    message: '更新围度记录失败'
                }
            });
        }
    }
    // 删除围度记录
    static async deleteMeasurement(req, res) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;
            const measurement = await Measurement_model_1.Measurement.findOneAndDelete({ _id: id, userId });
            if (!measurement) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'MEASUREMENT_NOT_FOUND',
                        message: '围度记录不存在'
                    }
                });
                return;
            }
            res.json({
                success: true,
                message: '围度记录删除成功'
            });
        }
        catch (error) {
            console.error('Delete measurement error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'DELETE_MEASUREMENT_ERROR',
                    message: '删除围度记录失败'
                }
            });
        }
    }
    // 获取围度变化统计
    static async getMeasurementChangeStats(req, res) {
        try {
            const userId = req.user.userId;
            const { days = 30 } = req.query;
            const changeStats = await Measurement_model_1.Measurement.getChangeStats(userId, parseInt(days));
            if (!changeStats) {
                res.json({
                    success: true,
                    data: null,
                    message: '数据不足，无法计算变化统计'
                });
                return;
            }
            res.json({
                success: true,
                data: changeStats
            });
        }
        catch (error) {
            console.error('Get measurement change stats error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_CHANGE_STATS_ERROR',
                    message: '获取围度变化统计失败'
                }
            });
        }
    }
    // 获取特定围度趋势
    static async getMeasurementTrend(req, res) {
        try {
            const userId = req.user.userId;
            const { measurementType } = req.params;
            const { days = 30 } = req.query;
            // 验证围度类型
            const validTypes = ['chest', 'waist', 'hip', 'thigh', 'arm', 'neck'];
            if (!validTypes.includes(measurementType)) {
                res.status(400).json({
                    success: false,
                    error: {
                        code: 'INVALID_MEASUREMENT_TYPE',
                        message: '无效的围度类型'
                    }
                });
                return;
            }
            const trend = await Measurement_model_1.Measurement.getTrend(userId, measurementType, parseInt(days));
            if (!trend) {
                res.json({
                    success: true,
                    data: null,
                    message: '数据不足，无法计算趋势'
                });
                return;
            }
            res.json({
                success: true,
                data: trend
            });
        }
        catch (error) {
            console.error('Get measurement trend error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_MEASUREMENT_TREND_ERROR',
                    message: '获取围度趋势失败'
                }
            });
        }
    }
    // 获取围度比例计算（如腰臀比）
    static async getMeasurementRatios(req, res) {
        try {
            const userId = req.user.userId;
            const latestMeasurement = await Measurement_model_1.Measurement.getLatest(userId);
            if (!latestMeasurement) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'MEASUREMENT_NOT_FOUND',
                        message: '暂无围度记录'
                    }
                });
                return;
            }
            const ratios = {};
            // 计算腰臀比
            if (latestMeasurement.measurements.waist && latestMeasurement.measurements.hip) {
                ratios.waistHipRatio = {
                    value: latestMeasurement.waistHipRatio,
                    status: latestMeasurement.waistHipRatio <= 0.9 ? 'healthy' : 'attention_needed',
                    description: '腰臀比'
                };
            }
            // 计算胸腰比
            if (latestMeasurement.measurements.chest && latestMeasurement.measurements.waist) {
                const chestWaistRatio = Number((latestMeasurement.measurements.chest / latestMeasurement.measurements.waist).toFixed(3));
                ratios.chestWaistRatio = {
                    value: chestWaistRatio,
                    status: chestWaistRatio >= 1.1 ? 'healthy' : 'attention_needed',
                    description: '胸腰比'
                };
            }
            res.json({
                success: true,
                data: {
                    date: latestMeasurement.date,
                    ratios,
                    measurements: latestMeasurement.measurements
                }
            });
        }
        catch (error) {
            console.error('Get measurement ratios error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_MEASUREMENT_RATIOS_ERROR',
                    message: '获取围度比例失败'
                }
            });
        }
    }
    // 批量导入围度数据
    static async bulkImportMeasurements(req, res) {
        try {
            const userId = req.user.userId;
            const { measurements } = req.body;
            if (!Array.isArray(measurements) || measurements.length === 0) {
                res.status(400).json({
                    success: false,
                    error: {
                        code: 'INVALID_DATA',
                        message: '请提供有效的围度数据数组'
                    }
                });
                return;
            }
            if (measurements.length > 100) {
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
            for (const measurementData of measurements) {
                try {
                    const measurement = await Measurement_model_1.Measurement.createOrUpdateToday(userId, {
                        ...measurementData,
                        date: new Date(measurementData.date || Date.now())
                    });
                    if (measurement.createdAt === measurement.updatedAt) {
                        results.created++;
                    }
                    else {
                        results.updated++;
                    }
                }
                catch (error) {
                    results.failed++;
                    results.errors.push({
                        data: measurementData,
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
            console.error('Bulk import measurements error:', error);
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
exports.MeasurementController = MeasurementController;
