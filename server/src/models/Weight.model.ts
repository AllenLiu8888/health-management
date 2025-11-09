import { Schema, model, Model } from 'mongoose';
import mongoose from 'mongoose';
import { IWeight } from '../types/health.types';

// Weight Schema Definition
const weightSchema = new Schema<IWeight>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, '用户ID是必填项'],
      index: true
    },

    weight: {
      type: Number,
      required: [true, '体重是必填项'],
      min: [30, '体重不能小于30kg'],
      max: [300, '体重不能大于300kg'],
      validate: {
        validator: function(value: number) {
          return Number.isFinite(value) && value > 0;
        },
        message: '体重必须是有效的正数'
      }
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

    bmi: {
      type: Number,
      min: [10, 'BMI不能小于10'],
      max: [50, 'BMI不能大于50']
    },

    bodyFatPercentage: {
      type: Number,
      min: [5, '体脂率不能小于5%'],
      max: [50, '体脂率不能大于50%'],
      validate: {
        validator: function(value: number) {
          if (value === undefined || value === null) return true;
          return Number.isFinite(value) && value >= 0;
        },
        message: '体脂率必须是有效的非负数'
      }
    },

    muscleMass: {
      type: Number,
      min: [10, '肌肉量不能小于10kg'],
      max: [100, '肌肉量不能大于100kg'],
      validate: {
        validator: function(value: number) {
          if (value === undefined || value === null) return true;
          return Number.isFinite(value) && value > 0;
        },
        message: '肌肉量必须是有效的正数'
      }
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

// 复合索引：每个用户每天只能有一条体重记录
weightSchema.index(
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

// 其他索引优化查询
weightSchema.index({ createdAt: -1 });
weightSchema.index({ weight: 1 });

// 中间件：BMI自动计算
weightSchema.pre('save', async function (next) {
  if (this.isModified('weight') || this.isModified('userId')) {
    try {
      // 获取用户身高信息来计算BMI
      const User = model('User');
      const user = await User.findById(this.userId);

      if (user && user.profile && user.profile.height) {
        const heightInMeters = user.profile.height / 100; // 转换为米
        this.bmi = Number((this.weight / (heightInMeters * heightInMeters)).toFixed(1));
      }
    } catch (error) {
      // BMI计算失败不影响保存，只记录错误
      console.warn('BMI calculation failed:', error);
    }
  }
  next();
});

// 中间件：日期标准化（只保留日期部分，去除时间）
weightSchema.pre('save', function (next) {
  if (this.date) {
    const dateOnly = new Date(this.date);
    dateOnly.setHours(0, 0, 0, 0);
    this.date = dateOnly;
  }
  next();
});

// 静态方法：获取用户体重记录
weightSchema.statics.findByUserId = function(userId: string, options: {
  startDate?: Date;
  endDate?: Date;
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

  let mongoQuery = this.find(query);

  // 排序
  const sortOrder = options.sort === 'asc' ? 1 : -1;
  mongoQuery = mongoQuery.sort({ date: sortOrder });

  // 限制数量
  if (options.limit) {
    mongoQuery = mongoQuery.limit(options.limit);
  }

  return mongoQuery;
};

// 静态方法：获取用户最新体重
weightSchema.statics.getLatest = function(userId: string) {
  const userIdObj = typeof userId === 'string' ? new mongoose.Types.ObjectId(userId) : userId;
  return this.findOne({ userId: userIdObj }).sort({ date: -1 });
};

// 静态方法：创建或更新当日体重记录
weightSchema.statics.createOrUpdateToday = async function(userId: string, weightData: any) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // 尝试更新今天的记录
  const updated = await this.findOneAndUpdate(
    { userId, date: today },
    { $set: { ...weightData, date: today } },
    { new: true, runValidators: true }
  );

  if (updated) {
    return updated;
  }

  // 如果没有今天的记录，创建新记录
  return await this.create({
    ...weightData,
    userId,
    date: today
  });
};

// 静态方法：获取体重统计
weightSchema.statics.getStats = async function(userId: any, days: number = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const stats = await this.aggregate([
    {
      $match: {
        userId: typeof userId === 'string' ? new mongoose.Types.ObjectId(userId) : userId,
        date: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: null,
        avgWeight: { $avg: '$weight' },
        minWeight: { $min: '$weight' },
        maxWeight: { $max: '$weight' },
        count: { $sum: 1 },
        firstWeight: { $first: '$weight' },
        lastWeight: { $last: '$weight' }
      }
    }
  ]);

  if (stats.length === 0) {
    return {
      average: 0,
      min: 0,
      max: 0,
      count: 0,
      trend: 'stable' as const
    };
  }

  const result = stats[0];
  const weightChange = result.lastWeight - result.firstWeight;
  const trend = Math.abs(weightChange) < 0.5 ? 'stable' :
                weightChange > 0 ? 'up' : 'down';

  return {
    average: Number(result.avgWeight.toFixed(1)),
    min: result.minWeight,
    max: result.maxWeight,
    count: result.count,
    trend: trend as 'up' | 'down' | 'stable'
  };
};

// 实例方法：计算BMI (如果用户有身高信息)
weightSchema.methods.calculateBMI = async function() {
  try {
    const User = model('User');
    const user = await User.findById(this.userId);

    if (user && user.profile && user.profile.height) {
      const heightInMeters = user.profile.height / 100;
      this.bmi = Number((this.weight / (heightInMeters * heightInMeters)).toFixed(1));
      return this.bmi;
    }
    return null;
  } catch (error) {
    return null;
  }
};

// 实例方法：获取BMI状态
weightSchema.methods.getBMIStatus = function() {
  if (!this.bmi) return 'unknown';

  if (this.bmi < 18.5) return 'underweight';
  if (this.bmi < 24) return 'normal';
  if (this.bmi < 28) return 'overweight';
  return 'obese';
};

// 虚拟字段：BMI状态
weightSchema.virtual('bmiStatus').get(function() {
  return (this as any).getBMIStatus();
});

// 接口扩展
interface IWeightModel extends Model<IWeight> {
  findByUserId(userId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    sort?: 'asc' | 'desc';
  }): any;
  getLatest(userId: string): Promise<IWeight | null>;
  createOrUpdateToday(userId: string, weightData: any): Promise<IWeight>;
  getStats(userId: string, days?: number): Promise<{
    average: number;
    min: number;
    max: number;
    count: number;
    trend: 'up' | 'down' | 'stable';
  }>;
}

export const Weight = model<IWeight, IWeightModel>('Weight', weightSchema);