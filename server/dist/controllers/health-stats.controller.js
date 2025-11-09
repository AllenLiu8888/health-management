"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HealthStatsController = void 0;
const Weight_model_1 = require("../models/Weight.model");
const Measurement_model_1 = require("../models/Measurement.model");
const Training_model_1 = require("../models/Training.model");
const Sleep_model_1 = require("../models/Sleep.model");
class HealthStatsController {
    // 获取健康数据仪表板概览
    static async getDashboardOverview(req, res) {
        try {
            const userId = req.user.userId;
            const { days = 30 } = req.query;
            const period = parseInt(days);
            // 并发获取各种数据
            const [latestWeight, latestMeasurement, latestSleep, todayTrainings, weightStats, trainingStats, sleepStats] = await Promise.all([
                Weight_model_1.Weight.getLatest(userId),
                Measurement_model_1.Measurement.getLatest(userId),
                Sleep_model_1.Sleep.getLatest(userId),
                Training_model_1.Training.getTodayTrainings(userId),
                Weight_model_1.Weight.getStats(userId, period).catch(() => null),
                Training_model_1.Training.getStats(userId, period).catch(() => null),
                Sleep_model_1.Sleep.getStats(userId, period).catch(() => null)
            ]);
            // 计算总体健康评分
            let healthScore = 0;
            let scoreComponents = {
                weight: 0,
                activity: 0,
                sleep: 0
            };
            // 体重评分（基于BMI）
            if (latestWeight?.bmi) {
                const bmi = latestWeight.bmi;
                if (bmi >= 18.5 && bmi < 24) {
                    scoreComponents.weight = 100;
                }
                else if (bmi >= 24 && bmi < 28) {
                    scoreComponents.weight = 80;
                }
                else if (bmi >= 17 && bmi < 18.5) {
                    scoreComponents.weight = 70;
                }
                else {
                    scoreComponents.weight = 50;
                }
            }
            else {
                scoreComponents.weight = 60; // 默认分数
            }
            // 运动评分（基于频率和强度）
            if (trainingStats && trainingStats.totalSessions > 0) {
                const frequency = trainingStats.totalSessions / period * 7; // 每周频率
                const avgDuration = trainingStats.avgDuration;
                let activityScore = 0;
                if (frequency >= 3 && avgDuration >= 30) {
                    activityScore = 100;
                }
                else if (frequency >= 2 && avgDuration >= 20) {
                    activityScore = 80;
                }
                else if (frequency >= 1) {
                    activityScore = 60;
                }
                else {
                    activityScore = 30;
                }
                scoreComponents.activity = activityScore;
            }
            else {
                scoreComponents.activity = 30;
            }
            // 睡眠评分（基于时长和质量）
            if (sleepStats && sleepStats.totalRecords > 0) {
                const avgDuration = sleepStats.avgDuration;
                const avgHours = avgDuration / 60;
                let sleepScore = 0;
                if (avgHours >= 7 && avgHours <= 9) {
                    sleepScore = 100;
                }
                else if (avgHours >= 6 && avgHours <= 10) {
                    sleepScore = 80;
                }
                else {
                    sleepScore = 50;
                }
                // 根据睡眠效率调整评分
                if (sleepStats.sleepEfficiency === 'optimal') {
                    sleepScore = Math.min(100, sleepScore + 10);
                }
                else if (sleepStats.sleepEfficiency === 'poor') {
                    sleepScore = Math.max(30, sleepScore - 20);
                }
                scoreComponents.sleep = sleepScore;
            }
            else {
                scoreComponents.sleep = 50;
            }
            // 计算加权总分
            healthScore = Math.round((scoreComponents.weight * 0.3) +
                (scoreComponents.activity * 0.4) +
                (scoreComponents.sleep * 0.3));
            // 构建响应数据
            const overview = {
                healthScore,
                scoreComponents,
                period,
                summary: {
                    weight: latestWeight ? {
                        current: latestWeight.weight,
                        bmi: latestWeight.bmi,
                        status: latestWeight.bmiStatus,
                        date: latestWeight.date
                    } : null,
                    measurements: latestMeasurement ? {
                        waistHipRatio: latestMeasurement.waistHipRatio,
                        validCount: latestMeasurement.validMeasurementCount,
                        date: latestMeasurement.date
                    } : null,
                    training: {
                        todayCount: todayTrainings?.length || 0,
                        totalSessions: trainingStats?.totalSessions || 0,
                        totalCalories: trainingStats?.totalCalories || 0,
                        avgDuration: trainingStats?.avgDuration || 0
                    },
                    sleep: latestSleep ? {
                        lastDuration: latestSleep.duration,
                        lastQuality: latestSleep.quality,
                        lastMood: latestSleep.mood,
                        date: latestSleep.date,
                        avgDuration: sleepStats?.avgDuration || 0,
                        efficiency: sleepStats?.sleepEfficiency || 'unknown'
                    } : null
                },
                trends: {
                    weight: weightStats?.trend || 'stable',
                    activity: trainingStats?.totalSessions > 0 ? 'active' : 'inactive',
                    sleep: sleepStats?.sleepEfficiency || 'unknown'
                }
            };
            res.json({
                success: true,
                data: overview
            });
        }
        catch (error) {
            console.error('Get dashboard overview error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_DASHBOARD_ERROR',
                    message: '获取健康概览失败'
                }
            });
        }
    }
    // 获取健康数据对比分析
    static async getHealthComparison(req, res) {
        try {
            const userId = req.user.userId;
            const { period1 = 30, period2 = 60 } = req.query;
            const period1Days = parseInt(period1);
            const period2Days = parseInt(period2);
            // 获取两个时间段的数据
            const [stats1, stats2] = await Promise.all([
                Promise.all([
                    Weight_model_1.Weight.getStats(userId, period1Days).catch(() => null),
                    Training_model_1.Training.getStats(userId, period1Days).catch(() => null),
                    Sleep_model_1.Sleep.getStats(userId, period1Days).catch(() => null)
                ]),
                Promise.all([
                    Weight_model_1.Weight.getStats(userId, period2Days).catch(() => null),
                    Training_model_1.Training.getStats(userId, period2Days).catch(() => null),
                    Sleep_model_1.Sleep.getStats(userId, period2Days).catch(() => null)
                ])
            ]);
            const [weightStats1, trainingStats1, sleepStats1] = stats1;
            const [weightStats2, trainingStats2, sleepStats2] = stats2;
            const comparison = {
                period1: period1Days,
                period2: period2Days,
                weight: {
                    current: {
                        average: weightStats1?.average || 0,
                        trend: weightStats1?.trend || 'stable',
                        count: weightStats1?.count || 0
                    },
                    previous: {
                        average: weightStats2?.average || 0,
                        trend: weightStats2?.trend || 'stable',
                        count: weightStats2?.count || 0
                    },
                    change: weightStats1 && weightStats2 ?
                        Number((weightStats1.average - weightStats2.average).toFixed(1)) : 0
                },
                training: {
                    current: {
                        sessions: trainingStats1?.totalSessions || 0,
                        duration: trainingStats1?.totalDuration || 0,
                        calories: trainingStats1?.totalCalories || 0
                    },
                    previous: {
                        sessions: trainingStats2?.totalSessions || 0,
                        duration: trainingStats2?.totalDuration || 0,
                        calories: trainingStats2?.totalCalories || 0
                    },
                    changes: {
                        sessions: (trainingStats1?.totalSessions || 0) - (trainingStats2?.totalSessions || 0),
                        duration: (trainingStats1?.totalDuration || 0) - (trainingStats2?.totalDuration || 0),
                        calories: (trainingStats1?.totalCalories || 0) - (trainingStats2?.totalCalories || 0)
                    }
                },
                sleep: {
                    current: {
                        avgDuration: sleepStats1?.avgDuration || 0,
                        totalRecords: sleepStats1?.totalRecords || 0,
                        efficiency: sleepStats1?.sleepEfficiency || 'unknown'
                    },
                    previous: {
                        avgDuration: sleepStats2?.avgDuration || 0,
                        totalRecords: sleepStats2?.totalRecords || 0,
                        efficiency: sleepStats2?.sleepEfficiency || 'unknown'
                    },
                    change: sleepStats1 && sleepStats2 ?
                        sleepStats1.avgDuration - sleepStats2.avgDuration : 0
                }
            };
            res.json({
                success: true,
                data: comparison
            });
        }
        catch (error) {
            console.error('Get health comparison error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_COMPARISON_ERROR',
                    message: '获取健康对比分析失败'
                }
            });
        }
    }
    // 获取健康目标进度
    static async getHealthGoalProgress(req, res) {
        try {
            const userId = req.user.userId;
            // 获取用户目标设置（从用户profile中）
            const User = require('../models/User.model').User;
            const user = await User.findById(userId).select('profile');
            if (!user?.profile) {
                res.status(404).json({
                    success: false,
                    error: {
                        code: 'USER_PROFILE_NOT_FOUND',
                        message: '用户资料未设置'
                    }
                });
                return;
            }
            const targetWeight = user.profile.targetWeight;
            const currentDate = new Date();
            const startOfWeek = new Date(currentDate);
            startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
            // 获取本周数据
            const [latestWeight, weeklyTrainings, weeklySleep] = await Promise.all([
                Weight_model_1.Weight.getLatest(userId),
                Training_model_1.Training.find({
                    userId,
                    date: { $gte: startOfWeek }
                }),
                Sleep_model_1.Sleep.find({
                    userId,
                    date: { $gte: startOfWeek }
                })
            ]);
            const goalProgress = {
                weight: {
                    target: targetWeight,
                    current: latestWeight?.weight || 0,
                    difference: latestWeight && targetWeight ?
                        Number((latestWeight.weight - targetWeight).toFixed(1)) : 0,
                    progress: latestWeight && targetWeight ?
                        Math.max(0, Math.min(100, 100 - Math.abs(latestWeight.weight - targetWeight) * 10)) : 0
                },
                training: {
                    weeklyTarget: 3, // 建议每周3次
                    currentWeek: weeklyTrainings.length,
                    progress: Math.min(100, (weeklyTrainings.length / 3) * 100),
                    totalDuration: weeklyTrainings.reduce((sum, t) => sum + t.duration, 0),
                    targetDuration: 150 // 建议每周150分钟
                },
                sleep: {
                    weeklyTarget: 7, // 每周7天
                    currentWeek: weeklySleep.length,
                    progress: Math.min(100, (weeklySleep.length / 7) * 100),
                    avgDuration: weeklySleep.length > 0 ?
                        weeklySleep.reduce((sum, s) => sum + s.duration, 0) / weeklySleep.length : 0,
                    targetDuration: 480 // 8小时 = 480分钟
                },
                overall: 0
            };
            // 计算总体进度
            goalProgress.overall = Math.round((goalProgress.weight.progress * 0.3) +
                (goalProgress.training.progress * 0.4) +
                (goalProgress.sleep.progress * 0.3));
            res.json({
                success: true,
                data: goalProgress
            });
        }
        catch (error) {
            console.error('Get health goal progress error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_GOAL_PROGRESS_ERROR',
                    message: '获取健康目标进度失败'
                }
            });
        }
    }
    // 获取健康报告
    static async getHealthReport(req, res) {
        try {
            const userId = req.user.userId;
            const { startDate, endDate } = req.query;
            const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
            const end = endDate ? new Date(endDate) : new Date();
            // 获取期间内的所有数据
            const [weights, measurements, trainings, sleeps] = await Promise.all([
                Weight_model_1.Weight.find({ userId, date: { $gte: start, $lte: end } }).sort({ date: 1 }),
                Measurement_model_1.Measurement.find({ userId, date: { $gte: start, $lte: end } }).sort({ date: 1 }),
                Training_model_1.Training.find({ userId, date: { $gte: start, $lte: end } }).sort({ date: 1 }),
                Sleep_model_1.Sleep.find({ userId, date: { $gte: start, $lte: end } }).sort({ date: 1 })
            ]);
            // 生成报告摘要
            const report = {
                period: {
                    startDate: start,
                    endDate: end,
                    days: Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
                },
                summary: {
                    dataPoints: weights.length + measurements.length + trainings.length + sleeps.length,
                    recordingDays: new Set([
                        ...weights.map(w => w.date.toDateString()),
                        ...measurements.map(m => m.date.toDateString()),
                        ...trainings.map(t => t.date.toDateString()),
                        ...sleeps.map(s => s.date.toDateString())
                    ]).size
                },
                weight: {
                    records: weights.length,
                    trend: weights.length >= 2 ?
                        weights[weights.length - 1].weight - weights[0].weight : 0,
                    avgBMI: weights.length > 0 ?
                        Number((weights.reduce((sum, w) => sum + (w.bmi || 0), 0) / weights.length).toFixed(1)) : 0
                },
                measurements: {
                    records: measurements.length,
                    mostRecordedPart: this.getMostRecordedMeasurement(measurements)
                },
                training: {
                    sessions: trainings.length,
                    totalDuration: trainings.reduce((sum, t) => sum + t.duration, 0),
                    totalCalories: trainings.reduce((sum, t) => sum + (t.calories || 0), 0),
                    mostPopularType: this.getMostPopularTrainingType(trainings),
                    avgIntensityScore: trainings.length > 0 ?
                        Math.round(trainings.reduce((sum, t) => sum + (t.intensityScore || 0), 0) / trainings.length) : 0
                },
                sleep: {
                    records: sleeps.length,
                    avgDuration: sleeps.length > 0 ?
                        Math.round(sleeps.reduce((sum, s) => sum + s.duration, 0) / sleeps.length) : 0,
                    avgQuality: this.getAvgSleepQuality(sleeps),
                    consistency: this.calculateSleepConsistency(sleeps)
                },
                recommendations: this.generateHealthRecommendations({
                    weights,
                    measurements,
                    trainings,
                    sleeps
                })
            };
            res.json({
                success: true,
                data: report
            });
        }
        catch (error) {
            console.error('Get health report error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_HEALTH_REPORT_ERROR',
                    message: '获取健康报告失败'
                }
            });
        }
    }
    // 获取数据记录统计
    static async getRecordingStats(req, res) {
        try {
            const userId = req.user.userId;
            const { days = 30 } = req.query;
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - parseInt(days));
            // 获取各类型数据的记录情况
            const [weightCount, measurementCount, trainingCount, sleepCount] = await Promise.all([
                Weight_model_1.Weight.countDocuments({ userId, date: { $gte: startDate } }),
                Measurement_model_1.Measurement.countDocuments({ userId, date: { $gte: startDate } }),
                Training_model_1.Training.countDocuments({ userId, date: { $gte: startDate } }),
                Sleep_model_1.Sleep.countDocuments({ userId, date: { $gte: startDate } })
            ]);
            const totalDays = parseInt(days);
            const stats = {
                period: totalDays,
                summary: {
                    totalRecords: weightCount + measurementCount + trainingCount + sleepCount,
                    avgRecordsPerDay: Number(((weightCount + measurementCount + trainingCount + sleepCount) / totalDays).toFixed(1))
                },
                byType: {
                    weight: {
                        count: weightCount,
                        frequency: Number((weightCount / totalDays * 100).toFixed(1)),
                        consistency: this.getConsistencyLevel(weightCount / totalDays)
                    },
                    measurements: {
                        count: measurementCount,
                        frequency: Number((measurementCount / totalDays * 100).toFixed(1)),
                        consistency: this.getConsistencyLevel(measurementCount / totalDays)
                    },
                    training: {
                        count: trainingCount,
                        frequency: Number((trainingCount / totalDays * 100).toFixed(1)),
                        consistency: this.getConsistencyLevel(trainingCount / totalDays)
                    },
                    sleep: {
                        count: sleepCount,
                        frequency: Number((sleepCount / totalDays * 100).toFixed(1)),
                        consistency: this.getConsistencyLevel(sleepCount / totalDays)
                    }
                },
                recommendations: this.generateRecordingRecommendations({
                    weightCount,
                    measurementCount,
                    trainingCount,
                    sleepCount,
                    totalDays
                })
            };
            res.json({
                success: true,
                data: stats
            });
        }
        catch (error) {
            console.error('Get recording stats error:', error);
            res.status(500).json({
                success: false,
                error: {
                    code: 'GET_RECORDING_STATS_ERROR',
                    message: '获取记录统计失败'
                }
            });
        }
    }
    // 辅助方法
    static getMostRecordedMeasurement(measurements) {
        if (measurements.length === 0)
            return 'none';
        const counts = {};
        measurements.forEach(m => {
            Object.keys(m.measurements).forEach(key => {
                if (m.measurements[key] !== undefined && m.measurements[key] !== null) {
                    counts[key] = (counts[key] || 0) + 1;
                }
            });
        });
        return Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b, 'none');
    }
    static getMostPopularTrainingType(trainings) {
        if (trainings.length === 0)
            return 'none';
        const counts = {};
        trainings.forEach(t => {
            counts[t.type] = (counts[t.type] || 0) + 1;
        });
        return Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b, 'none');
    }
    static getAvgSleepQuality(sleeps) {
        if (sleeps.length === 0)
            return 'unknown';
        const qualityScores = { poor: 1, fair: 2, good: 3, excellent: 4 };
        const avgScore = sleeps.reduce((sum, s) => sum + qualityScores[s.quality], 0) / sleeps.length;
        if (avgScore >= 3.5)
            return 'excellent';
        if (avgScore >= 2.5)
            return 'good';
        if (avgScore >= 1.5)
            return 'fair';
        return 'poor';
    }
    static calculateSleepConsistency(sleeps) {
        if (sleeps.length < 2)
            return 0;
        const durations = sleeps.map(s => s.duration);
        const avg = durations.reduce((sum, d) => sum + d, 0) / durations.length;
        const variance = durations.reduce((sum, d) => sum + Math.pow(d - avg, 2), 0) / durations.length;
        const stdDev = Math.sqrt(variance);
        // 标准差越小，一致性越高
        return Math.max(0, Math.min(100, 100 - (stdDev / avg) * 100));
    }
    static generateHealthRecommendations(data) {
        const recommendations = [];
        const { weights, trainings, sleeps } = data;
        // 体重建议
        if (weights.length >= 2) {
            const trend = weights[weights.length - 1].weight - weights[0].weight;
            if (Math.abs(trend) > 2) {
                recommendations.push(trend > 0 ? '体重有上升趋势，建议调整饮食和增加运动' : '体重下降较快，注意营养均衡');
            }
        }
        // 运动建议
        if (trainings.length < 3) {
            recommendations.push('建议增加运动频率，每周至少3次');
        }
        // 睡眠建议
        if (sleeps.length > 0) {
            const avgDuration = sleeps.reduce((sum, s) => sum + s.duration, 0) / sleeps.length;
            if (avgDuration < 420) { // 7小时
                recommendations.push('建议增加睡眠时间，成年人需要7-9小时睡眠');
            }
        }
        return recommendations.length > 0 ? recommendations : ['保持良好的健康习惯！'];
    }
    static generateRecordingRecommendations(data) {
        const recommendations = [];
        const { weightCount, trainingCount, sleepCount, totalDays } = data;
        if (weightCount / totalDays < 0.5) {
            recommendations.push('建议更规律地记录体重数据');
        }
        if (trainingCount / totalDays < 0.3) {
            recommendations.push('建议记录更多运动数据');
        }
        if (sleepCount / totalDays < 0.7) {
            recommendations.push('建议坚持记录睡眠数据');
        }
        return recommendations.length > 0 ? recommendations : ['数据记录很完整，继续保持！'];
    }
    static getConsistencyLevel(frequency) {
        if (frequency >= 0.8)
            return 'excellent';
        if (frequency >= 0.6)
            return 'good';
        if (frequency >= 0.4)
            return 'fair';
        return 'poor';
    }
}
exports.HealthStatsController = HealthStatsController;
