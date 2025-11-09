import { Schema, model, Model } from 'mongoose';
import mongoose from 'mongoose';
import { ISleep } from '../types/health.types';

// Sleep Schema Definition
const sleepSchema = new Schema<ISleep>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, '用户ID是必填项'],
      index: true
    },

    date: {
      type: Date,
      required: [true, '记录日期是必填项'],
      default: Date.now,
      validate: {
        validator: function(value: Date) {
          return value <= new Date();
        },
        message: '记录日期不能是未来日期'
      }
    },

    bedTime: {
      type: Date,
      required: [true, '上床时间是必填项'],
      validate: {
        validator: function(value: Date) {
          return value <= new Date();
        },
        message: '上床时间不能是未来时间'
      }
    },

    sleepTime: {
      type: Date,
      validate: {
        validator: function(value: Date) {
          if (value === undefined || value === null) return true;
          return value <= new Date() && value >= this.bedTime;
        },
        message: '入睡时间必须在上床时间之后且不能是未来时间'
      }
    },

    wakeTime: {
      type: Date,
      required: [true, '起床时间是必填项'],
      validate: {
        validator: function(value: Date) {
          return value <= new Date() && value > this.bedTime;
        },
        message: '起床时间必须在上床时间之后且不能是未来时间'
      }
    },

    duration: {
      type: Number,
      min: [60, '睡眠时长至少为1小时'],
      max: [1440, '睡眠时长不能超过24小时'],
      validate: {
        validator: function(value: number) {
          if (value === undefined || value === null) return true;
          return Number.isInteger(value) && value > 0;
        },
        message: '睡眠时长必须是正整数（分钟）'
      }
    },

    quality: {
      type: String,
      required: [true, '睡眠质量是必填项'],
      enum: {
        values: ['poor', 'fair', 'good', 'excellent'],
        message: '睡眠质量必须是: poor, fair, good, excellent 之一'
      },
      index: true
    },

    mood: {
      type: String,
      required: [true, '起床心情是必填项'],
      enum: {
        values: ['bad', 'neutral', 'good', 'great'],
        message: '起床心情必须是: bad, neutral, good, great 之一'
      },
      index: true
    },

    notes: {
      type: String,
      maxlength: [500, '备注不能超过500字符'],
      trim: true
    }
  },
  {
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
  }
);

// 复合索引：每个用户每天只能有一条睡眠记录
sleepSchema.index(
  { userId: 1, date: 1 },
  {
    unique: true,
    name: 'user_date_unique',
    partialFilterExpression: {
      userId: { $exists: true },
      date: { $exists: true }
    }
  }
);

// 其他索引
sleepSchema.index({ createdAt: -1 });
sleepSchema.index({ quality: 1, mood: 1 });

// 中间件：自动计算睡眠时长
sleepSchema.pre('save', function (next) {
  if (this.isModified('bedTime') || this.isModified('wakeTime')) {
    if (this.bedTime && this.wakeTime) {
      const bedTime = new Date(this.bedTime);
      const wakeTime = new Date(this.wakeTime);

      // 如果起床时间小于上床时间，说明是第二天起床
      if (wakeTime < bedTime) {
        wakeTime.setDate(wakeTime.getDate() + 1);
      }

      this.duration = Math.round((wakeTime.getTime() - bedTime.getTime()) / (1000 * 60));
    }
  }
  next();
});

// 中间件：日期标准化
sleepSchema.pre('save', function (next) {
  if (this.date) {
    const dateOnly = new Date(this.date);
    dateOnly.setHours(0, 0, 0, 0);
    this.date = dateOnly;
  }
  next();
});

// 静态方法：获取用户睡眠记录
sleepSchema.statics.findByUserId = function(userId: string, options: {
  startDate?: Date;
  endDate?: Date;
  quality?: string;
  mood?: string;
  limit?: number;
  sort?: 'asc' | 'desc';
} = {}) {
  // 确保 userId 转换为 ObjectId
  const userIdObj = typeof userId === 'string' ? new mongoose.Types.ObjectId(userId) : userId;
  const query: any = { userId: userIdObj };

  if (options.startDate || options.endDate) {
    query.date = {};
    if (options.startDate) query.date.$gte = options.startDate;
    if (options.endDate) query.date.$lte = options.endDate;
  }

  if (options.quality) {
    query.quality = options.quality;
  }

  if (options.mood) {
    query.mood = options.mood;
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

// 静态方法：获取用户最新睡眠记录
sleepSchema.statics.getLatest = function(userId: string) {
  const userIdObj = typeof userId === 'string' ? new mongoose.Types.ObjectId(userId) : userId;
  return this.findOne({ userId: userIdObj }).sort({ date: -1 });
};

// 静态方法：创建或更新当日睡眠记录
sleepSchema.statics.createOrUpdateToday = async function(userId: string, sleepData: any) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // 尝试更新今天的记录
  const updated = await this.findOneAndUpdate(
    { userId, date: today },
    { $set: { ...sleepData, date: today } },
    { new: true, runValidators: true }
  );

  if (updated) {
    return updated;
  }

  // 如果没有今天的记录，创建新记录
  return await this.create({
    ...sleepData,
    userId,
    date: today
  });
};

// 静态方法：获取睡眠统计
sleepSchema.statics.getStats = async function(userId: string, days: number = 30) {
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
        avgDuration: { $avg: '$duration' },
        minDuration: { $min: '$duration' },
        maxDuration: { $max: '$duration' },
        totalRecords: { $sum: 1 },
        qualityStats: {
          $push: '$quality'
        },
        moodStats: {
          $push: '$mood'
        }
      }
    }
  ]);

  if (stats.length === 0) {
    return {
      avgDuration: 0,
      minDuration: 0,
      maxDuration: 0,
      totalRecords: 0,
      qualityDistribution: {},
      moodDistribution: {},
      sleepEfficiency: 'unknown'
    };
  }

  const result = stats[0];

  // 计算质量分布
  const qualityDistribution: any = {};
  result.qualityStats.forEach((quality: string) => {
    qualityDistribution[quality] = (qualityDistribution[quality] || 0) + 1;
  });

  // 计算心情分布
  const moodDistribution: any = {};
  result.moodStats.forEach((mood: string) => {
    moodDistribution[mood] = (moodDistribution[mood] || 0) + 1;
  });

  // 评估睡眠效率
  const avgDuration = result.avgDuration;
  let sleepEfficiency = 'unknown';
  if (avgDuration >= 420 && avgDuration <= 540) { // 7-9小时
    sleepEfficiency = 'optimal';
  } else if (avgDuration >= 360 && avgDuration <= 600) { // 6-10小时
    sleepEfficiency = 'good';
  } else {
    sleepEfficiency = 'poor';
  }

  return {
    avgDuration: Math.round(result.avgDuration),
    minDuration: result.minDuration,
    maxDuration: result.maxDuration,
    totalRecords: result.totalRecords,
    qualityDistribution,
    moodDistribution,
    sleepEfficiency
  };
};

// 静态方法：获取睡眠趋势
sleepSchema.statics.getSleepTrend = async function(userId: string, days: number = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const records = await this.find({
    userId,
    date: { $gte: startDate }
  }).sort({ date: 1 }).select('date duration quality mood');

  if (records.length < 2) {
    return null;
  }

  // 计算趋势
  const durations = records.map((record: any) => record.duration);
  const avgFirst = durations.slice(0, Math.ceil(durations.length / 2)).reduce((a: number, b: number) => a + b, 0) / Math.ceil(durations.length / 2);
  const avgLast = durations.slice(Math.floor(durations.length / 2)).reduce((a: number, b: number) => a + b, 0) / Math.floor(durations.length / 2);
  const durationTrend = Math.abs(avgLast - avgFirst) < 30 ? 'stable' : (avgLast > avgFirst ? 'improving' : 'declining');

  // 质量趋势
  const qualityScores = records.map((record: any) => {
    const scores = { poor: 1, fair: 2, good: 3, excellent: 4 };
    return (scores as any)[record.quality];
  });
  const qualityFirst = qualityScores.slice(0, Math.ceil(qualityScores.length / 2)).reduce((a: number, b: number) => a + b, 0) / Math.ceil(qualityScores.length / 2);
  const qualityLast = qualityScores.slice(Math.floor(qualityScores.length / 2)).reduce((a: number, b: number) => a + b, 0) / Math.floor(qualityScores.length / 2);
  const qualityTrend = Math.abs(qualityLast - qualityFirst) < 0.5 ? 'stable' : (qualityLast > qualityFirst ? 'improving' : 'declining');

  return {
    period: days,
    totalRecords: records.length,
    durationTrend,
    qualityTrend,
    avgDuration: Math.round(durations.reduce((a: number, b: number) => a + b, 0) / durations.length),
    consistency: durations.length / days // 记录一致性
  };
};

// 实例方法：计算睡眠效率评分
sleepSchema.methods.getSleepEfficiencyScore = function() {
  const duration = this.duration || 0;
  const qualityScores = { poor: 1, fair: 2, good: 3, excellent: 4 };
  const moodScores = { bad: 1, neutral: 2, good: 3, great: 4 };

  // 时长评分 (0-40分)
  let durationScore = 0;
  if (duration >= 420 && duration <= 540) { // 7-9小时最佳
    durationScore = 40;
  } else if (duration >= 360 && duration <= 600) { // 6-10小时良好
    durationScore = 30;
  } else if (duration >= 300 && duration <= 660) { // 5-11小时一般
    durationScore = 20;
  } else {
    durationScore = 10;
  }

  // 质量评分 (0-30分)
  const qualityScore = ((qualityScores as any)[this.quality] || 1) * 7.5;

  // 心情评分 (0-30分)
  const moodScore = ((moodScores as any)[this.mood] || 1) * 7.5;

  return Math.round(durationScore + qualityScore + moodScore);
};

// 实例方法：获取睡眠等级
sleepSchema.methods.getSleepGrade = function() {
  const score = this.getSleepEfficiencyScore();
  if (score >= 85) return 'excellent';
  if (score >= 70) return 'good';
  if (score >= 55) return 'fair';
  return 'poor';
};

// 实例方法：检查睡眠规律性
sleepSchema.methods.checkSleepRegularity = function() {
  const bedHour = new Date(this.bedTime).getHours();
  const wakeHour = new Date(this.wakeTime).getHours();

  // 理想睡眠时间：22:00-24:00上床，6:00-8:00起床
  const bedTimeRegular = bedHour >= 22 || bedHour <= 1;
  const wakeTimeRegular = wakeHour >= 6 && wakeHour <= 8;

  return {
    bedTimeRegular,
    wakeTimeRegular,
    overall: bedTimeRegular && wakeTimeRegular
  };
};

// 虚拟字段：睡眠效率评分
sleepSchema.virtual('sleepEfficiencyScore').get(function() {
  return (this as any).getSleepEfficiencyScore();
});

// 虚拟字段：睡眠等级
sleepSchema.virtual('sleepGrade').get(function() {
  return (this as any).getSleepGrade();
});

// 虚拟字段：睡眠规律性
sleepSchema.virtual('sleepRegularity').get(function() {
  return (this as any).checkSleepRegularity();
});

// 虚拟字段：睡眠时长（小时）
sleepSchema.virtual('durationHours').get(function() {
  return this.duration ? Number((this.duration / 60).toFixed(1)) : 0;
});

// 接口扩展
interface ISleepModel extends Model<ISleep> {
  findByUserId(userId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    quality?: string;
    mood?: string;
    limit?: number;
    sort?: 'asc' | 'desc';
  }): any;
  getLatest(userId: string): Promise<ISleep | null>;
  createOrUpdateToday(userId: string, sleepData: any): Promise<ISleep>;
  getStats(userId: string, days?: number): Promise<any>;
  getSleepTrend(userId: string, days?: number): Promise<any>;
}

export const Sleep = model<ISleep, ISleepModel>('Sleep', sleepSchema);