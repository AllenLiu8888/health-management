"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SleepController = void 0;
const Sleep_model_1 = require("../models/Sleep.model");
class SleepController {
    // 获取用户睡眠记录列表
    static async getSleeps(req, res) {
        try {
            const userId = req.user.userId;
            const { startDate, endDate, quality, mood, limit = 20, sort = 'desc' } = req.query;
            const options = {};
            if (startDate)
                options.startDate = new Date(startDate);
            if (endDate)
                options.endDate = new Date(endDate);
            if (quality)
                options.quality = quality;
            if (mood)
                options.mood = mood;
            if (limit)
                options.limit = parseInt(limit);
            if (sort)
                options.sort = sort;
            const sleeps = await Sleep_model_1.Sleep.findByUserId(userId, options);
            res.json({
                success: true,
                data: sleeps,
                pagination: {
                    total: sleeps.length,
                    limit: options.limit,
                    hasMore: sleeps.length === options.limit
                }
            });
        }
        catch (error) {
            console.error('Get sleeps error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_SLEEPS_ERROR',
                    message: '获取睡眠记录失败'
                }
            });
        }
    }
    // 获取最新睡眠记录
    static async getLatestSleep(req, res) {
        try {
            const userId = req.user.userId;
            const sleep = await Sleep_model_1.Sleep.getLatest(userId);
            if (!sleep) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'SLEEP_NOT_FOUND',
                        message: '暂无睡眠记录'
                    }
                });
                return;
            }
            res.json({
                success: true,
                data: sleep
            });
        }
        catch (error) {
            console.error('Get latest sleep error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_LATEST_SLEEP_ERROR',
                    message: '获取最新睡眠记录失败'
                }
            });
        }
    }
    // 获取单个睡眠记录
    static async getSleep(req, res) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;
            const sleep = await Sleep_model_1.Sleep.findOne({ _id: id, userId });
            if (!sleep) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'SLEEP_NOT_FOUND',
                        message: '睡眠记录不存在'
                    }
                });
                return;
            }
            res.json({
                success: true,
                data: sleep
            });
        }
        catch (error) {
            console.error('Get sleep error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_SLEEP_ERROR',
                    message: '获取睡眠记录失败'
                }
            });
        }
    }
    // 创建或更新今日睡眠记录
    static async createOrUpdateTodaySleep(req, res) {
        try {
            const userId = req.user.userId;
            const sleepData = req.body;
            const sleep = await Sleep_model_1.Sleep.createOrUpdateToday(userId, sleepData);
            res.status(201).json({
                success: true,
                data: sleep,
                message: '睡眠记录保存成功'
            });
        }
        catch (error) {
            console.error('Create/update today sleep error:', error);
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
                    code: 'CREATE_UPDATE_SLEEP_ERROR',
                    message: '保存睡眠记录失败'
                }
            });
        }
    }
    // 创建新的睡眠记录
    static async createSleep(req, res) {
        try {
            const userId = req.user.userId;
            const sleepData = req.body;
            const sleep = await Sleep_model_1.Sleep.create({
                ...sleepData,
                userId
            });
            res.status(201).json({
                success: true,
                data: sleep,
                message: '睡眠记录创建成功'
            });
        }
        catch (error) {
            console.error('Create sleep error:', error);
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
                        message: '该日期已有睡眠记录，请使用更新接口'
                    }
                });
                return;
            }
            res.status(500).json({
                success: false,
                error: {
                    code: 'CREATE_SLEEP_ERROR',
                    message: '创建睡眠记录失败'
                }
            });
        }
    }
    // 更新睡眠记录
    static async updateSleep(req, res) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;
            const updateData = req.body;
            const sleep = await Sleep_model_1.Sleep.findOneAndUpdate({ _id: id, userId }, { $set: updateData }, { new: true, runValidators: true });
            if (!sleep) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'SLEEP_NOT_FOUND',
                        message: '睡眠记录不存在'
                    }
                });
                return;
            }
            res.json({
                success: true,
                data: sleep,
                message: '睡眠记录更新成功'
            });
        }
        catch (error) {
            console.error('Update sleep error:', error);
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
                    code: 'UPDATE_SLEEP_ERROR',
                    message: '更新睡眠记录失败'
                }
            });
        }
    }
    // 删除睡眠记录
    static async deleteSleep(req, res) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;
            const sleep = await Sleep_model_1.Sleep.findOneAndDelete({ _id: id, userId });
            if (!sleep) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'SLEEP_NOT_FOUND',
                        message: '睡眠记录不存在'
                    }
                });
                return;
            }
            res.json({
                success: true,
                message: '睡眠记录删除成功'
            });
        }
        catch (error) {
            console.error('Delete sleep error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'DELETE_SLEEP_ERROR',
                    message: '删除睡眠记录失败'
                }
            });
        }
    }
    // 获取睡眠统计数据
    static async getSleepStats(req, res) {
        try {
            const userId = req.user.userId;
            const { days = 30 } = req.query;
            const stats = await Sleep_model_1.Sleep.getStats(userId, parseInt(days));
            res.json({
                success: true,
                data: {
                    ...stats,
                    period: parseInt(days)
                }
            });
        }
        catch (error) {
            console.error('Get sleep stats error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_SLEEP_STATS_ERROR',
                    message: '获取睡眠统计失败'
                }
            });
        }
    }
    // 获取睡眠趋势
    static async getSleepTrend(req, res) {
        try {
            const userId = req.user.userId;
            const { days = 30 } = req.query;
            const trend = await Sleep_model_1.Sleep.getSleepTrend(userId, parseInt(days));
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
            console.error('Get sleep trend error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_SLEEP_TREND_ERROR',
                    message: '获取睡眠趋势失败'
                }
            });
        }
    }
    // 获取睡眠质量分析
    static async getSleepQualityAnalysis(req, res) {
        try {
            const userId = req.user.userId;
            const { days = 30 } = req.query;
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - parseInt(days));
            const sleeps = await Sleep_model_1.Sleep.find({
                userId,
                date: { $gte: startDate }
            }).select('quality mood duration');
            if (sleeps.length === 0) {
                res.json({
                    success: true,
                    data: {
                        period: parseInt(days),
                        totalRecords: 0,
                        qualityDistribution: {},
                        moodDistribution: {},
                        qualityTrend: 'unknown'
                    }
                });
                return;
            }
            // 计算质量分布
            const qualityCount = { poor: 0, fair: 0, good: 0, excellent: 0 };
            const moodCount = { bad: 0, neutral: 0, good: 0, great: 0 };
            sleeps.forEach((sleep) => {
                qualityCount[sleep.quality]++;
                moodCount[sleep.mood]++;
            });
            const total = sleeps.length;
            // 转换为百分比
            const qualityDistribution = {};
            const moodDistribution = {};
            Object.entries(qualityCount).forEach(([quality, count]) => {
                qualityDistribution[quality] = {
                    count,
                    percentage: Number(((count / total) * 100).toFixed(1))
                };
            });
            Object.entries(moodCount).forEach(([mood, count]) => {
                moodDistribution[mood] = {
                    count,
                    percentage: Number(((count / total) * 100).toFixed(1))
                };
            });
            // 计算质量趋势
            const mid = Math.floor(sleeps.length / 2);
            const firstHalf = sleeps.slice(0, mid);
            const secondHalf = sleeps.slice(mid);
            const qualityScores = { poor: 1, fair: 2, good: 3, excellent: 4 };
            const firstHalfAvg = firstHalf.reduce((sum, sleep) => sum + qualityScores[sleep.quality], 0) / firstHalf.length;
            const secondHalfAvg = secondHalf.reduce((sum, sleep) => sum + qualityScores[sleep.quality], 0) / secondHalf.length;
            const qualityTrend = Math.abs(secondHalfAvg - firstHalfAvg) < 0.2 ? 'stable' :
                secondHalfAvg > firstHalfAvg ? 'improving' : 'declining';
            res.json({
                success: true,
                data: {
                    period: parseInt(days),
                    totalRecords: total,
                    qualityDistribution,
                    moodDistribution,
                    qualityTrend
                }
            });
        }
        catch (error) {
            console.error('Get sleep quality analysis error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_QUALITY_ANALYSIS_ERROR',
                    message: '获取睡眠质量分析失败'
                }
            });
        }
    }
    // 获取睡眠建议
    static async getSleepRecommendations(req, res) {
        try {
            const userId = req.user.userId;
            // 获取最近的睡眠记录
            const recentSleeps = await Sleep_model_1.Sleep.find({ userId })
                .sort({ date: -1 })
                .limit(7)
                .select('duration quality mood bedTime wakeTime');
            if (recentSleeps.length === 0) {
                res.json({
                    success: true,
                    data: {
                        recommendations: ['开始记录你的睡眠数据，以获得个性化建议'],
                        sleepScore: 0,
                        analysis: '需要更多数据'
                    }
                });
                return;
            }
            const recommendations = [];
            let totalScore = 0;
            // 分析平均睡眠时长
            const avgDuration = recentSleeps.reduce((sum, sleep) => sum + sleep.duration, 0) / recentSleeps.length;
            const avgHours = avgDuration / 60;
            if (avgHours < 7) {
                recommendations.push('建议增加睡眠时间，成年人建议每晚睡眠7-9小时');
                totalScore += 30;
            }
            else if (avgHours > 9) {
                recommendations.push('睡眠时间可能过多，建议适当减少至7-9小时');
                totalScore += 70;
            }
            else {
                totalScore += 90;
            }
            // 分析睡眠质量
            const goodQualityCount = recentSleeps.filter(sleep => sleep.quality === 'good' || sleep.quality === 'excellent').length;
            const qualityRate = goodQualityCount / recentSleeps.length;
            if (qualityRate < 0.5) {
                recommendations.push('睡眠质量需要改善，建议调整睡眠环境和作息习惯');
                totalScore += 40;
            }
            else if (qualityRate < 0.8) {
                recommendations.push('睡眠质量良好，继续保持规律作息');
                totalScore += 75;
            }
            else {
                totalScore += 90;
            }
            // 分析作息规律性
            const bedTimes = recentSleeps.map(sleep => {
                const bedTime = new Date(sleep.bedTime);
                return bedTime.getHours() + bedTime.getMinutes() / 60;
            });
            const bedTimeVariance = Math.max(...bedTimes) - Math.min(...bedTimes);
            if (bedTimeVariance > 2) {
                recommendations.push('建议保持固定的上床时间，有助于建立良好的睡眠节律');
                totalScore += 50;
            }
            else {
                totalScore += 85;
            }
            // 分析心情
            const goodMoodCount = recentSleeps.filter(sleep => sleep.mood === 'good' || sleep.mood === 'great').length;
            const moodRate = goodMoodCount / recentSleeps.length;
            if (moodRate < 0.5) {
                recommendations.push('起床心情不佳可能与睡眠质量有关，建议关注睡眠环境');
            }
            // 根据最新记录给出具体建议
            const latestSleep = recentSleeps[0];
            const latestRegularity = latestSleep.sleepRegularity;
            if (latestRegularity && !latestRegularity.overall) {
                if (!latestRegularity.bedTimeRegular) {
                    recommendations.push('建议在22:00-24:00之间上床睡觉');
                }
                if (!latestRegularity.wakeTimeRegular) {
                    recommendations.push('建议在6:00-8:00之间起床');
                }
            }
            const finalScore = Math.round(totalScore / 3); // 平均分
            res.json({
                success: true,
                data: {
                    recommendations: recommendations.length > 0 ? recommendations : ['你的睡眠习惯很好，继续保持！'],
                    sleepScore: finalScore,
                    analysis: `基于最近${recentSleeps.length}天的睡眠数据分析`,
                    recentAvgDuration: Math.round(avgDuration),
                    qualityRate: Number((qualityRate * 100).toFixed(1))
                }
            });
        }
        catch (error) {
            console.error('Get sleep recommendations error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_SLEEP_RECOMMENDATIONS_ERROR',
                    message: '获取睡眠建议失败'
                }
            });
        }
    }
    // 批量导入睡眠数据
    static async bulkImportSleeps(req, res) {
        try {
            const userId = req.user.userId;
            const { sleeps } = req.body;
            if (!Array.isArray(sleeps) || sleeps.length === 0) {
                res.status(400).json({
                    success: false,
                    error: {
                        code: 'INVALID_DATA',
                        message: '请提供有效的睡眠数据数组'
                    }
                });
                return;
            }
            if (sleeps.length > 100) {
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
            for (const sleepData of sleeps) {
                try {
                    const sleep = await Sleep_model_1.Sleep.createOrUpdateToday(userId, {
                        ...sleepData,
                        date: new Date(sleepData.date || Date.now())
                    });
                    if (sleep.createdAt === sleep.updatedAt) {
                        results.created++;
                    }
                    else {
                        results.updated++;
                    }
                }
                catch (error) {
                    results.failed++;
                    results.errors.push({
                        data: sleepData,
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
            console.error('Bulk import sleeps error:', error);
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
exports.SleepController = SleepController;
