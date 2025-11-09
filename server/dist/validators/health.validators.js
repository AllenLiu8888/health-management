"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shareParamSchema = exports.shareGenerateSchema = exports.idParamSchema = exports.statsQuerySchema = exports.healthDataQuerySchema = exports.updateSleepSchema = exports.createSleepSchema = exports.updateTrainingSchema = exports.createTrainingSchema = exports.updateMeasurementSchema = exports.createMeasurementSchema = exports.updateWeightSchema = exports.createWeightSchema = void 0;
const zod_1 = require("zod");
// 通用验证规则
const dateSchema = zod_1.z.coerce.date().refine((date) => date <= new Date(), { message: '日期不能是未来日期' });
const positiveNumberSchema = zod_1.z.number().positive('必须是正数');
const nonNegativeNumberSchema = zod_1.z.number().nonnegative('不能是负数');
// 体重数据验证器
exports.createWeightSchema = zod_1.z.object({
    body: zod_1.z.object({
        weight: zod_1.z.number()
            .min(30, '体重不能小于30kg')
            .max(300, '体重不能大于300kg')
            .refine((val) => Number.isFinite(val), '体重必须是有效数字'),
        date: dateSchema.optional(),
        bodyFatPercentage: zod_1.z.number()
            .min(5, '体脂率不能小于5%')
            .max(50, '体脂率不能大于50%')
            .refine((val) => Number.isFinite(val), '体脂率必须是有效数字')
            .optional(),
        muscleMass: zod_1.z.number()
            .min(10, '肌肉量不能小于10kg')
            .max(100, '肌肉量不能大于100kg')
            .refine((val) => Number.isFinite(val), '肌肉量必须是有效数字')
            .optional(),
        notes: zod_1.z.string()
            .max(500, '备注不能超过500字符')
            .trim()
            .optional()
    })
});
exports.updateWeightSchema = zod_1.z.object({
    body: zod_1.z.object({
        weight: zod_1.z.number()
            .min(30, '体重不能小于30kg')
            .max(300, '体重不能大于300kg')
            .refine((val) => Number.isFinite(val), '体重必须是有效数字')
            .optional(),
        bodyFatPercentage: zod_1.z.number()
            .min(5, '体脂率不能小于5%')
            .max(50, '体脂率不能大于50%')
            .refine((val) => Number.isFinite(val), '体脂率必须是有效数字')
            .optional(),
        muscleMass: zod_1.z.number()
            .min(10, '肌肉量不能小于10kg')
            .max(100, '肌肉量不能大于100kg')
            .refine((val) => Number.isFinite(val), '肌肉量必须是有效数字')
            .optional(),
        notes: zod_1.z.string()
            .max(500, '备注不能超过500字符')
            .trim()
            .optional()
    }).refine((data) => Object.keys(data).length > 0, { message: '至少需要提供一个更新字段' })
});
// 围度数据验证器
const measurementSchema = zod_1.z.object({
    chest: zod_1.z.number()
        .min(10, '胸围不能小于10cm')
        .max(200, '胸围不能大于200cm')
        .refine((val) => Number.isFinite(val), '胸围必须是有效数字')
        .optional(),
    waist: zod_1.z.number()
        .min(10, '腰围不能小于10cm')
        .max(200, '腰围不能大于200cm')
        .refine((val) => Number.isFinite(val), '腰围必须是有效数字')
        .optional(),
    hip: zod_1.z.number()
        .min(10, '臀围不能小于10cm')
        .max(200, '臀围不能大于200cm')
        .refine((val) => Number.isFinite(val), '臀围必须是有效数字')
        .optional(),
    thigh: zod_1.z.number()
        .min(10, '大腿围不能小于10cm')
        .max(100, '大腿围不能大于100cm')
        .refine((val) => Number.isFinite(val), '大腿围必须是有效数字')
        .optional(),
    arm: zod_1.z.number()
        .min(10, '臂围不能小于10cm')
        .max(60, '臂围不能大于60cm')
        .refine((val) => Number.isFinite(val), '臂围必须是有效数字')
        .optional(),
    neck: zod_1.z.number()
        .min(10, '颈围不能小于10cm')
        .max(60, '颈围不能大于60cm')
        .refine((val) => Number.isFinite(val), '颈围必须是有效数字')
        .optional()
}).refine((data) => Object.values(data).some(val => val !== undefined), { message: '至少需要输入一个围度数据' });
exports.createMeasurementSchema = zod_1.z.object({
    body: zod_1.z.object({
        date: dateSchema.optional(),
        measurements: measurementSchema,
        notes: zod_1.z.string()
            .max(500, '备注不能超过500字符')
            .trim()
            .optional()
    })
});
exports.updateMeasurementSchema = zod_1.z.object({
    body: zod_1.z.object({
        measurements: measurementSchema.optional(),
        notes: zod_1.z.string()
            .max(500, '备注不能超过500字符')
            .trim()
            .optional()
    }).refine((data) => data.measurements !== undefined || data.notes !== undefined, { message: '至少需要提供一个更新字段' })
});
// 训练数据验证器
const exerciseSchema = zod_1.z.object({
    name: zod_1.z.string()
        .min(1, '运动名称不能为空')
        .max(100, '运动名称不能超过100字符')
        .trim(),
    sets: zod_1.z.number()
        .int('组数必须是整数')
        .min(1, '组数至少为1')
        .max(50, '组数不能超过50')
        .optional(),
    reps: zod_1.z.number()
        .int('次数必须是整数')
        .min(1, '次数至少为1')
        .max(1000, '次数不能超过1000')
        .optional(),
    weight: zod_1.z.number()
        .min(0.5, '重量至少为0.5kg')
        .max(500, '重量不能超过500kg')
        .refine((val) => Number.isFinite(val), '重量必须是有效数字')
        .optional(),
    distance: zod_1.z.number()
        .min(0.1, '距离至少为0.1km')
        .max(1000, '距离不能超过1000km')
        .refine((val) => Number.isFinite(val), '距离必须是有效数字')
        .optional(),
    time: zod_1.z.number()
        .int('时间必须是整数')
        .min(1, '时间至少为1秒')
        .max(86400, '时间不能超过24小时')
        .optional()
});
exports.createTrainingSchema = zod_1.z.object({
    body: zod_1.z.object({
        date: dateSchema.optional(),
        type: zod_1.z.enum(['cardio', 'strength', 'flexibility', 'sports', 'other'], {
            message: '训练类型必须是: cardio, strength, flexibility, sports, other 之一'
        }),
        name: zod_1.z.string()
            .min(2, '训练名称至少需要2个字符')
            .max(100, '训练名称不能超过100字符')
            .trim(),
        duration: zod_1.z.number()
            .int('训练时长必须是整数')
            .min(1, '训练时长至少为1分钟')
            .max(480, '训练时长不能超过8小时'),
        calories: zod_1.z.number()
            .int('消耗卡路里必须是整数')
            .min(1, '消耗卡路里至少为1')
            .max(2000, '消耗卡路里不能超过2000')
            .optional(),
        intensity: zod_1.z.enum(['low', 'medium', 'high'], {
            message: '训练强度必须是: low, medium, high 之一'
        }),
        exercises: zod_1.z.array(exerciseSchema)
            .max(20, '单次训练的运动项目不能超过20个')
            .optional(),
        notes: zod_1.z.string()
            .max(500, '备注不能超过500字符')
            .trim()
            .optional()
    })
});
exports.updateTrainingSchema = zod_1.z.object({
    body: zod_1.z.object({
        type: zod_1.z.enum(['cardio', 'strength', 'flexibility', 'sports', 'other'], {
            message: '训练类型必须是: cardio, strength, flexibility, sports, other 之一'
        }).optional(),
        name: zod_1.z.string()
            .min(2, '训练名称至少需要2个字符')
            .max(100, '训练名称不能超过100字符')
            .trim()
            .optional(),
        duration: zod_1.z.number()
            .int('训练时长必须是整数')
            .min(1, '训练时长至少为1分钟')
            .max(480, '训练时长不能超过8小时')
            .optional(),
        calories: zod_1.z.number()
            .int('消耗卡路里必须是整数')
            .min(1, '消耗卡路里至少为1')
            .max(2000, '消耗卡路里不能超过2000')
            .optional(),
        intensity: zod_1.z.enum(['low', 'medium', 'high'], {
            message: '训练强度必须是: low, medium, high 之一'
        }).optional(),
        exercises: zod_1.z.array(exerciseSchema)
            .max(20, '单次训练的运动项目不能超过20个')
            .optional(),
        notes: zod_1.z.string()
            .max(500, '备注不能超过500字符')
            .trim()
            .optional()
    }).refine((data) => Object.keys(data).length > 0, { message: '至少需要提供一个更新字段' })
});
// 睡眠数据验证器
exports.createSleepSchema = zod_1.z.object({
    body: zod_1.z.object({
        date: dateSchema.optional(),
        bedTime: zod_1.z.coerce.date().refine((date) => date <= new Date(), { message: '上床时间不能是未来时间' }),
        sleepTime: zod_1.z.coerce.date().refine((date) => date <= new Date(), { message: '入睡时间不能是未来时间' }).optional(),
        wakeTime: zod_1.z.coerce.date().refine((date) => date <= new Date(), { message: '起床时间不能是未来时间' }),
        quality: zod_1.z.enum(['poor', 'fair', 'good', 'excellent'], {
            message: '睡眠质量必须是: poor, fair, good, excellent 之一'
        }),
        mood: zod_1.z.enum(['bad', 'neutral', 'good', 'great'], {
            message: '起床心情必须是: bad, neutral, good, great 之一'
        }),
        notes: zod_1.z.string()
            .max(500, '备注不能超过500字符')
            .trim()
            .optional()
    }).refine((data) => {
        // 验证起床时间必须在上床时间之后
        const bedTime = new Date(data.bedTime);
        const wakeTime = new Date(data.wakeTime);
        // 如果起床时间小于上床时间，说明是第二天起床
        if (wakeTime < bedTime) {
            wakeTime.setDate(wakeTime.getDate() + 1);
        }
        return wakeTime > bedTime;
    }, { message: '起床时间必须在上床时间之后' }).refine((data) => {
        // 验证入睡时间必须在上床时间之后
        if (!data.sleepTime)
            return true;
        const bedTime = new Date(data.bedTime);
        const sleepTime = new Date(data.sleepTime);
        return sleepTime >= bedTime;
    }, { message: '入睡时间必须在上床时间之后' })
});
exports.updateSleepSchema = zod_1.z.object({
    body: zod_1.z.object({
        bedTime: zod_1.z.coerce.date().refine((date) => date <= new Date(), { message: '上床时间不能是未来时间' }).optional(),
        sleepTime: zod_1.z.coerce.date().refine((date) => date <= new Date(), { message: '入睡时间不能是未来时间' }).optional(),
        wakeTime: zod_1.z.coerce.date().refine((date) => date <= new Date(), { message: '起床时间不能是未来时间' }).optional(),
        quality: zod_1.z.enum(['poor', 'fair', 'good', 'excellent'], {
            message: '睡眠质量必须是: poor, fair, good, excellent 之一'
        }).optional(),
        mood: zod_1.z.enum(['bad', 'neutral', 'good', 'great'], {
            message: '起床心情必须是: bad, neutral, good, great 之一'
        }).optional(),
        notes: zod_1.z.string()
            .max(500, '备注不能超过500字符')
            .trim()
            .optional()
    }).refine((data) => Object.keys(data).length > 0, { message: '至少需要提供一个更新字段' })
});
// 查询参数验证器
exports.healthDataQuerySchema = zod_1.z.object({
    query: zod_1.z.object({
        startDate: zod_1.z.coerce.date().optional(),
        endDate: zod_1.z.coerce.date().optional(),
        limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
        sort: zod_1.z.enum(['asc', 'desc']).default('desc'),
        type: zod_1.z.string().optional(), // 用于训练类型筛选
        quality: zod_1.z.enum(['poor', 'fair', 'good', 'excellent']).optional(), // 用于睡眠质量筛选
        intensity: zod_1.z.enum(['low', 'medium', 'high']).optional(), // 用于训练强度筛选
        mood: zod_1.z.enum(['bad', 'neutral', 'good', 'great']).optional() // 用于心情筛选
    }).refine((data) => {
        if (data.startDate && data.endDate) {
            return data.startDate <= data.endDate;
        }
        return true;
    }, { message: '开始日期不能晚于结束日期' })
});
// 统计参数验证器
exports.statsQuerySchema = zod_1.z.object({
    query: zod_1.z.object({
        days: zod_1.z.coerce.number().int().min(1).max(365).default(30)
    })
});
// ID参数验证器
exports.idParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^[0-9a-fA-F]{24}$/, '无效的ID格式')
    })
});
// 分享相关验证器
exports.shareGenerateSchema = zod_1.z.object({
    body: zod_1.z.object({
        dataTypes: zod_1.z.array(zod_1.z.enum(['weight', 'measurements', 'training', 'sleep']))
            .min(1, '至少需要选择一种数据类型'),
        startDate: dateSchema.optional(),
        endDate: dateSchema.optional(),
        expiresAt: zod_1.z.coerce.date()
            .refine((date) => date > new Date(), '过期时间必须是未来时间')
            .optional(),
        isPublic: zod_1.z.boolean().default(false),
        description: zod_1.z.string().max(200, '描述不能超过200字符').optional()
    }).refine((data) => {
        if (data.startDate && data.endDate) {
            return data.startDate <= data.endDate;
        }
        return true;
    }, { message: '开始日期不能晚于结束日期' })
});
exports.shareParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        shareId: zod_1.z.string().min(1, '分享ID不能为空')
    })
});
