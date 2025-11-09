"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Training = void 0;
const mongoose_1 = require("mongoose");
// Exercise sub-schema
const exerciseSchema = new mongoose_1.Schema({
    name: {
        type: String,
        required: [true, '运动名称是必填项'],
        trim: true,
        maxlength: [100, '运动名称不能超过100字符']
    },
    sets: {
        type: Number,
        min: [1, '组数至少为1'],
        max: [50, '组数不能超过50'],
        validate: {
            validator: function (value) {
                if (value === undefined || value === null)
                    return true;
                return Number.isInteger(value) && value > 0;
            },
            message: '组数必须是正整数'
        }
    },
    reps: {
        type: Number,
        min: [1, '次数至少为1'],
        max: [1000, '次数不能超过1000'],
        validate: {
            validator: function (value) {
                if (value === undefined || value === null)
                    return true;
                return Number.isInteger(value) && value > 0;
            },
            message: '次数必须是正整数'
        }
    },
    weight: {
        type: Number,
        min: [0.5, '重量至少为0.5kg'],
        max: [500, '重量不能超过500kg'],
        validate: {
            validator: function (value) {
                if (value === undefined || value === null)
                    return true;
                return Number.isFinite(value) && value > 0;
            },
            message: '重量必须是有效的正数'
        }
    },
    distance: {
        type: Number,
        min: [0.1, '距离至少为0.1km'],
        max: [1000, '距离不能超过1000km'],
        validate: {
            validator: function (value) {
                if (value === undefined || value === null)
                    return true;
                return Number.isFinite(value) && value > 0;
            },
            message: '距离必须是有效的正数'
        }
    },
    time: {
        type: Number,
        min: [1, '时间至少为1秒'],
        max: [86400, '时间不能超过24小时'],
        validate: {
            validator: function (value) {
                if (value === undefined || value === null)
                    return true;
                return Number.isInteger(value) && value > 0;
            },
            message: '时间必须是正整数（秒）'
        }
    }
}, { _id: false });
// Training Schema Definition
const trainingSchema = new mongoose_1.Schema({
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, '用户ID是必填项'],
        index: true
    },
    date: {
        type: Date,
        required: [true, '训练日期是必填项'],
        default: Date.now,
        validate: {
            validator: function (value) {
                return value <= new Date();
            },
            message: '训练日期不能是未来日期'
        }
    },
    type: {
        type: String,
        required: [true, '训练类型是必填项'],
        enum: {
            values: ['cardio', 'strength', 'flexibility', 'sports', 'other'],
            message: '训练类型必须是: cardio, strength, flexibility, sports, other 之一'
        },
        index: true
    },
    name: {
        type: String,
        required: [true, '训练名称是必填项'],
        trim: true,
        minlength: [2, '训练名称至少需要2个字符'],
        maxlength: [100, '训练名称不能超过100字符']
    },
    duration: {
        type: Number,
        required: [true, '训练时长是必填项'],
        min: [1, '训练时长至少为1分钟'],
        max: [480, '训练时长不能超过8小时'],
        validate: {
            validator: function (value) {
                return Number.isInteger(value) && value > 0;
            },
            message: '训练时长必须是正整数（分钟）'
        }
    },
    calories: {
        type: Number,
        min: [1, '消耗卡路里至少为1'],
        max: [2000, '消耗卡路里不能超过2000'],
        validate: {
            validator: function (value) {
                if (value === undefined || value === null)
                    return true;
                return Number.isInteger(value) && value > 0;
            },
            message: '消耗卡路里必须是正整数'
        }
    },
    intensity: {
        type: String,
        required: [true, '训练强度是必填项'],
        enum: {
            values: ['low', 'medium', 'high'],
            message: '训练强度必须是: low, medium, high 之一'
        },
        index: true
    },
    exercises: {
        type: [exerciseSchema],
        validate: {
            validator: function (exercises) {
                return exercises.length <= 20;
            },
            message: '单次训练的运动项目不能超过20个'
        }
    },
    notes: {
        type: String,
        maxlength: [500, '备注不能超过500字符'],
        trim: true
    }
}, {
    timestamps: true,
    versionKey: false,
    toJSON: {
        virtuals: true,
        transform: function (doc, ret) {
            const { _id, ...cleanRet } = ret;
            return {
                ...cleanRet,
                id: doc._id
            };
        }
    }
});
// 索引定义
trainingSchema.index({ userId: 1, date: -1 });
trainingSchema.index({ userId: 1, type: 1, date: -1 });
trainingSchema.index({ createdAt: -1 });
// 中间件：日期标准化
trainingSchema.pre('save', function (next) {
    if (this.date) {
        const dateOnly = new Date(this.date);
        dateOnly.setHours(0, 0, 0, 0);
        this.date = dateOnly;
    }
    next();
});
// 中间件：自动计算卡路里（如果未提供）
trainingSchema.pre('save', function (next) {
    if (!this.calories) {
        // 基于训练类型和强度的卡路里估算
        const baseCaloriesPerMinute = {
            cardio: 8,
            strength: 6,
            flexibility: 3,
            sports: 10,
            other: 5
        };
        const intensityMultiplier = {
            low: 0.7,
            medium: 1.0,
            high: 1.3
        };
        const baseCalories = baseCaloriesPerMinute[this.type] || 5;
        const multiplier = intensityMultiplier[this.intensity] || 1.0;
        this.calories = Math.round(baseCalories * this.duration * multiplier);
    }
    next();
});
// 静态方法：获取用户训练记录
trainingSchema.statics.findByUserId = function (userId, options = {}) {
    const query = { userId };
    if (options.startDate || options.endDate) {
        query.date = {};
        if (options.startDate)
            query.date.$gte = options.startDate;
        if (options.endDate)
            query.date.$lte = options.endDate;
    }
    if (options.type) {
        query.type = options.type;
    }
    if (options.intensity) {
        query.intensity = options.intensity;
    }
    let mongoQuery = this.find(query);
    // 排序
    const sortOrder = options.sort === 'asc' ? 1 : -1;
    mongoQuery = mongoQuery.sort({ date: sortOrder, createdAt: sortOrder });
    // 限制数量
    if (options.limit) {
        mongoQuery = mongoQuery.limit(options.limit);
    }
    return mongoQuery;
};
// 静态方法：获取今日训练
trainingSchema.statics.getTodayTrainings = function (userId) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return this.find({
        userId,
        date: { $gte: today, $lt: tomorrow }
    }).sort({ createdAt: -1 });
};
// 静态方法：获取训练统计
trainingSchema.statics.getStats = async function (userId, days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const stats = await this.aggregate([
        {
            $match: {
                userId,
                date: { $gte: startDate }
            }
        },
        {
            $group: {
                _id: null,
                totalSessions: { $sum: 1 },
                totalDuration: { $sum: '$duration' },
                totalCalories: { $sum: '$calories' },
                avgDuration: { $avg: '$duration' },
                avgCalories: { $avg: '$calories' },
                typeStats: {
                    $push: {
                        type: '$type',
                        duration: '$duration',
                        calories: '$calories'
                    }
                }
            }
        }
    ]);
    if (stats.length === 0) {
        return {
            totalSessions: 0,
            totalDuration: 0,
            totalCalories: 0,
            avgDuration: 0,
            avgCalories: 0,
            typeBreakdown: {}
        };
    }
    const result = stats[0];
    // 计算各类型训练统计
    const typeBreakdown = {};
    result.typeStats.forEach((session) => {
        if (!typeBreakdown[session.type]) {
            typeBreakdown[session.type] = {
                count: 0,
                totalDuration: 0,
                totalCalories: 0
            };
        }
        typeBreakdown[session.type].count++;
        typeBreakdown[session.type].totalDuration += session.duration;
        typeBreakdown[session.type].totalCalories += session.calories;
    });
    return {
        totalSessions: result.totalSessions,
        totalDuration: result.totalDuration,
        totalCalories: result.totalCalories,
        avgDuration: Math.round(result.avgDuration),
        avgCalories: Math.round(result.avgCalories),
        typeBreakdown
    };
};
// 静态方法：获取训练频率
trainingSchema.statics.getFrequency = async function (userId, days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const frequency = await this.aggregate([
        {
            $match: {
                userId,
                date: { $gte: startDate }
            }
        },
        {
            $group: {
                _id: {
                    year: { $year: '$date' },
                    month: { $month: '$date' },
                    day: { $dayOfMonth: '$date' }
                },
                sessions: { $sum: 1 },
                duration: { $sum: '$duration' }
            }
        },
        {
            $group: {
                _id: null,
                totalDays: { $sum: 1 },
                avgSessionsPerDay: { $avg: '$sessions' },
                daysWithMultipleSessions: {
                    $sum: { $cond: [{ $gt: ['$sessions', 1] }, 1, 0] }
                }
            }
        }
    ]);
    if (frequency.length === 0) {
        return {
            trainingDays: 0,
            frequency: 0,
            avgSessionsPerDay: 0,
            restDays: days
        };
    }
    const result = frequency[0];
    return {
        trainingDays: result.totalDays,
        frequency: Number((result.totalDays / days * 100).toFixed(1)),
        avgSessionsPerDay: Number(result.avgSessionsPerDay.toFixed(1)),
        restDays: days - result.totalDays
    };
};
// 实例方法：计算训练强度评分
trainingSchema.methods.getIntensityScore = function () {
    const durationScore = Math.min(this.duration / 60, 1) * 40; // 最大40分
    const intensityScore = { low: 20, medium: 30, high: 40 }[this.intensity] || 20;
    const exerciseScore = this.exercises ? Math.min(this.exercises.length * 2, 20) : 0;
    return Math.round(durationScore + intensityScore + exerciseScore);
};
// 实例方法：获取训练效果等级
trainingSchema.methods.getEffectivenessLevel = function () {
    const score = this.getIntensityScore();
    if (score >= 80)
        return 'excellent';
    if (score >= 60)
        return 'good';
    if (score >= 40)
        return 'moderate';
    return 'light';
};
// 虚拟字段：训练强度评分
trainingSchema.virtual('intensityScore').get(function () {
    return this.getIntensityScore();
});
// 虚拟字段：训练效果等级
trainingSchema.virtual('effectivenessLevel').get(function () {
    return this.getEffectivenessLevel();
});
// 虚拟字段：运动项目数量
trainingSchema.virtual('exerciseCount').get(function () {
    return this.exercises ? this.exercises.length : 0;
});
exports.Training = (0, mongoose_1.model)('Training', trainingSchema);
