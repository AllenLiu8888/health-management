"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TrainingController = void 0;
const Training_model_1 = require("../models/Training.model");
class TrainingController {
    // 获取用户训练记录列表
    static async getTrainings(req, res) {
        try {
            const userId = req.user.userId;
            const { startDate, endDate, type, intensity, limit = 20, sort = 'desc' } = req.query;
            const options = {};
            if (startDate)
                options.startDate = new Date(startDate);
            if (endDate)
                options.endDate = new Date(endDate);
            if (type)
                options.type = type;
            if (intensity)
                options.intensity = intensity;
            if (limit)
                options.limit = parseInt(limit);
            if (sort)
                options.sort = sort;
            const trainings = await Training_model_1.Training.findByUserId(userId, options);
            res.json({
                success: true,
                data: trainings,
                pagination: {
                    total: trainings.length,
                    limit: options.limit,
                    hasMore: trainings.length === options.limit
                }
            });
        }
        catch (error) {
            console.error('Get trainings error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_TRAININGS_ERROR',
                    message: '获取训练记录失败'
                }
            });
        }
    }
    // 获取今日训练记录
    static async getTodayTrainings(req, res) {
        try {
            const userId = req.user.userId;
            const trainings = await Training_model_1.Training.getTodayTrainings(userId);
            res.json({
                success: true,
                data: trainings,
                total: trainings.length
            });
        }
        catch (error) {
            console.error('Get today trainings error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_TODAY_TRAININGS_ERROR',
                    message: '获取今日训练记录失败'
                }
            });
        }
    }
    // 获取单个训练记录
    static async getTraining(req, res) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;
            const training = await Training_model_1.Training.findOne({ _id: id, userId });
            if (!training) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'TRAINING_NOT_FOUND',
                        message: '训练记录不存在'
                    }
                });
                return;
            }
            res.json({
                success: true,
                data: training
            });
        }
        catch (error) {
            console.error('Get training error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_TRAINING_ERROR',
                    message: '获取训练记录失败'
                }
            });
        }
    }
    // 创建新的训练记录
    static async createTraining(req, res) {
        try {
            const userId = req.user.userId;
            const trainingData = req.body;
            const training = await Training_model_1.Training.create({
                ...trainingData,
                userId
            });
            res.status(201).json({
                success: true,
                data: training,
                message: '训练记录创建成功'
            });
        }
        catch (error) {
            console.error('Create training error:', error);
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
                    code: 'CREATE_TRAINING_ERROR',
                    message: '创建训练记录失败'
                }
            });
        }
    }
    // 更新训练记录
    static async updateTraining(req, res) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;
            const updateData = req.body;
            const training = await Training_model_1.Training.findOneAndUpdate({ _id: id, userId }, { $set: updateData }, { new: true, runValidators: true });
            if (!training) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'TRAINING_NOT_FOUND',
                        message: '训练记录不存在'
                    }
                });
                return;
            }
            res.json({
                success: true,
                data: training,
                message: '训练记录更新成功'
            });
        }
        catch (error) {
            console.error('Update training error:', error);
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
                    code: 'UPDATE_TRAINING_ERROR',
                    message: '更新训练记录失败'
                }
            });
        }
    }
    // 删除训练记录
    static async deleteTraining(req, res) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;
            const training = await Training_model_1.Training.findOneAndDelete({ _id: id, userId });
            if (!training) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'TRAINING_NOT_FOUND',
                        message: '训练记录不存在'
                    }
                });
                return;
            }
            res.json({
                success: true,
                message: '训练记录删除成功'
            });
        }
        catch (error) {
            console.error('Delete training error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'DELETE_TRAINING_ERROR',
                    message: '删除训练记录失败'
                }
            });
        }
    }
    // 获取训练统计数据
    static async getTrainingStats(req, res) {
        try {
            const userId = req.user.userId;
            const { days = 30 } = req.query;
            const stats = await Training_model_1.Training.getStats(userId, parseInt(days));
            res.json({
                success: true,
                data: {
                    ...stats,
                    period: parseInt(days)
                }
            });
        }
        catch (error) {
            console.error('Get training stats error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_TRAINING_STATS_ERROR',
                    message: '获取训练统计失败'
                }
            });
        }
    }
    // 获取训练频率统计
    static async getTrainingFrequency(req, res) {
        try {
            const userId = req.user.userId;
            const { days = 30 } = req.query;
            const frequency = await Training_model_1.Training.getFrequency(userId, parseInt(days));
            res.json({
                success: true,
                data: frequency
            });
        }
        catch (error) {
            console.error('Get training frequency error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_TRAINING_FREQUENCY_ERROR',
                    message: '获取训练频率失败'
                }
            });
        }
    }
    // 获取训练类型分布
    static async getTrainingTypeDistribution(req, res) {
        try {
            const userId = req.user.userId;
            const { days = 30 } = req.query;
            const stats = await Training_model_1.Training.getStats(userId, parseInt(days));
            // 计算类型分布百分比
            const typeDistribution = {};
            const total = stats.totalSessions;
            if (total > 0) {
                Object.entries(stats.typeBreakdown).forEach(([type, data]) => {
                    typeDistribution[type] = {
                        count: data.count,
                        percentage: Number(((data.count / total) * 100).toFixed(1)),
                        totalDuration: data.totalDuration,
                        totalCalories: data.totalCalories,
                        avgDuration: Math.round(data.totalDuration / data.count),
                        avgCalories: Math.round(data.totalCalories / data.count)
                    };
                });
            }
            res.json({
                success: true,
                data: {
                    period: parseInt(days),
                    totalSessions: total,
                    distribution: typeDistribution
                }
            });
        }
        catch (error) {
            console.error('Get training type distribution error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_TYPE_DISTRIBUTION_ERROR',
                    message: '获取训练类型分布失败'
                }
            });
        }
    }
    // 获取训练强度分析
    static async getTrainingIntensityAnalysis(req, res) {
        try {
            const userId = req.user.userId;
            const { days = 30 } = req.query;
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - parseInt(days));
            const trainings = await Training_model_1.Training.find({
                userId,
                date: { $gte: startDate }
            }).select('intensity duration calories exercises');
            if (trainings.length === 0) {
                res.json({
                    success: true,
                    data: {
                        period: parseInt(days),
                        totalSessions: 0,
                        intensityDistribution: {},
                        avgScores: {}
                    }
                });
                return;
            }
            // 计算强度分布
            const intensityCount = { low: 0, medium: 0, high: 0 };
            const intensityScores = { low: [], medium: [], high: [] };
            trainings.forEach((training) => {
                intensityCount[training.intensity]++;
                const score = training.intensityScore || 0;
                intensityScores[training.intensity].push(score);
            });
            // 计算平均评分
            const avgScores = {};
            Object.entries(intensityScores).forEach(([intensity, scores]) => {
                if (scores.length > 0) {
                    avgScores[intensity] = Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
                }
            });
            // 计算分布百分比
            const total = trainings.length;
            const intensityDistribution = {};
            Object.entries(intensityCount).forEach(([intensity, count]) => {
                intensityDistribution[intensity] = {
                    count,
                    percentage: Number(((count / total) * 100).toFixed(1))
                };
            });
            res.json({
                success: true,
                data: {
                    period: parseInt(days),
                    totalSessions: total,
                    intensityDistribution,
                    avgScores
                }
            });
        }
        catch (error) {
            console.error('Get training intensity analysis error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_INTENSITY_ANALYSIS_ERROR',
                    message: '获取训练强度分析失败'
                }
            });
        }
    }
    // 获取最常做的运动
    static async getPopularExercises(req, res) {
        try {
            const userId = req.user.userId;
            const { days = 30, limit = 10 } = req.query;
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - parseInt(days));
            const trainings = await Training_model_1.Training.find({
                userId,
                date: { $gte: startDate },
                exercises: { $exists: true, $ne: [] }
            }).select('exercises');
            if (trainings.length === 0) {
                res.json({
                    success: true,
                    data: []
                });
                return;
            }
            // 统计运动频次
            const exerciseStats = {};
            trainings.forEach((training) => {
                training.exercises?.forEach((exercise) => {
                    if (!exerciseStats[exercise.name]) {
                        exerciseStats[exercise.name] = {
                            name: exercise.name,
                            count: 0,
                            totalSets: 0,
                            totalReps: 0,
                            totalWeight: 0,
                            totalDistance: 0,
                            totalTime: 0
                        };
                    }
                    const stats = exerciseStats[exercise.name];
                    stats.count++;
                    if (exercise.sets)
                        stats.totalSets += exercise.sets;
                    if (exercise.reps)
                        stats.totalReps += exercise.reps;
                    if (exercise.weight)
                        stats.totalWeight += exercise.weight;
                    if (exercise.distance)
                        stats.totalDistance += exercise.distance;
                    if (exercise.time)
                        stats.totalTime += exercise.time;
                });
            });
            // 排序并返回前N个
            const popularExercises = Object.values(exerciseStats)
                .sort((a, b) => b.count - a.count)
                .slice(0, parseInt(limit))
                .map((exercise) => ({
                ...exercise,
                avgSets: exercise.totalSets > 0 ? Math.round(exercise.totalSets / exercise.count) : 0,
                avgReps: exercise.totalReps > 0 ? Math.round(exercise.totalReps / exercise.count) : 0,
                avgWeight: exercise.totalWeight > 0 ? Number((exercise.totalWeight / exercise.count).toFixed(1)) : 0,
                avgDistance: exercise.totalDistance > 0 ? Number((exercise.totalDistance / exercise.count).toFixed(1)) : 0,
                avgTime: exercise.totalTime > 0 ? Math.round(exercise.totalTime / exercise.count) : 0
            }));
            res.json({
                success: true,
                data: popularExercises
            });
        }
        catch (error) {
            console.error('Get popular exercises error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_POPULAR_EXERCISES_ERROR',
                    message: '获取热门运动失败'
                }
            });
        }
    }
    // 批量导入训练数据
    static async bulkImportTrainings(req, res) {
        try {
            const userId = req.user.userId;
            const { trainings } = req.body;
            if (!Array.isArray(trainings) || trainings.length === 0) {
                res.status(400).json({
                    success: false,
                    error: {
                        code: 'INVALID_DATA',
                        message: '请提供有效的训练数据数组'
                    }
                });
                return;
            }
            if (trainings.length > 100) {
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
                failed: 0,
                errors: []
            };
            for (const trainingData of trainings) {
                try {
                    await Training_model_1.Training.create({
                        ...trainingData,
                        userId,
                        date: new Date(trainingData.date || Date.now())
                    });
                    results.created++;
                }
                catch (error) {
                    results.failed++;
                    results.errors.push({
                        data: trainingData,
                        error: error.message
                    });
                }
            }
            res.json({
                success: true,
                data: results,
                message: `导入完成：创建${results.created}条，失败${results.failed}条`
            });
        }
        catch (error) {
            console.error('Bulk import trainings error:', error);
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
exports.TrainingController = TrainingController;
