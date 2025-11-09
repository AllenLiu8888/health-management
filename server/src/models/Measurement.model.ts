import { Schema, model, Model } from 'mongoose';
import mongoose from 'mongoose';
import { IMeasurement } from '../types/health.types';

// Measurement Schema Definition
const measurementSchema = new Schema<IMeasurement>(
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

    measurements: {
      chest: {
        type: Number,
        min: [10, '胸围不能小于10cm'],
        max: [200, '胸围不能大于200cm'],
        validate: {
          validator: function(value: number) {
            if (value === undefined || value === null) return true;
            return Number.isFinite(value) && value > 0;
          },
          message: '胸围必须是有效的正数'
        }
      },

      waist: {
        type: Number,
        min: [10, '腰围不能小于10cm'],
        max: [200, '腰围不能大于200cm'],
        validate: {
          validator: function(value: number) {
            if (value === undefined || value === null) return true;
            return Number.isFinite(value) && value > 0;
          },
          message: '腰围必须是有效的正数'
        }
      },

      hip: {
        type: Number,
        min: [10, '臀围不能小于10cm'],
        max: [200, '臀围不能大于200cm'],
        validate: {
          validator: function(value: number) {
            if (value === undefined || value === null) return true;
            return Number.isFinite(value) && value > 0;
          },
          message: '臀围必须是有效的正数'
        }
      },

      thigh: {
        type: Number,
        min: [10, '大腿围不能小于10cm'],
        max: [100, '大腿围不能大于100cm'],
        validate: {
          validator: function(value: number) {
            if (value === undefined || value === null) return true;
            return Number.isFinite(value) && value > 0;
          },
          message: '大腿围必须是有效的正数'
        }
      },

      arm: {
        type: Number,
        min: [10, '臂围不能小于10cm'],
        max: [60, '臂围不能大于60cm'],
        validate: {
          validator: function(value: number) {
            if (value === undefined || value === null) return true;
            return Number.isFinite(value) && value > 0;
          },
          message: '臂围必须是有效的正数'
        }
      },

      neck: {
        type: Number,
        min: [10, '颈围不能小于10cm'],
        max: [60, '颈围不能大于60cm'],
        validate: {
          validator: function(value: number) {
            if (value === undefined || value === null) return true;
            return Number.isFinite(value) && value > 0;
          },
          message: '颈围必须是有效的正数'
        }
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

// 复合索引：每个用户每天只能有一条围度记录
measurementSchema.index(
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
measurementSchema.index({ createdAt: -1 });

// 验证：至少需要一个围度数据
measurementSchema.pre('save', function (next) {
  const measurements = this.measurements;
  const hasAnyMeasurement = Object.values(measurements).some(value =>
    value !== undefined && value !== null && !isNaN(value as number)
  );

  if (!hasAnyMeasurement) {
    return next(new Error('至少需要输入一个围度数据'));
  }

  next();
});

// 中间件：日期标准化
measurementSchema.pre('save', function (next) {
  if (this.date) {
    const dateOnly = new Date(this.date);
    dateOnly.setHours(0, 0, 0, 0);
    this.date = dateOnly;
  }
  next();
});

// 静态方法：获取用户围度记录
measurementSchema.statics.findByUserId = function(userId: string, options: {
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

// 静态方法：获取用户最新围度记录
measurementSchema.statics.getLatest = function(userId: string) {
  const userIdObj = typeof userId === 'string' ? new mongoose.Types.ObjectId(userId) : userId;
  return this.findOne({ userId: userIdObj }).sort({ date: -1 });
};

// 静态方法：创建或更新当日围度记录
measurementSchema.statics.createOrUpdateToday = async function(userId: string, measurementData: any) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // 尝试更新今天的记录
  const updated = await this.findOneAndUpdate(
    { userId, date: today },
    { $set: { ...measurementData, date: today } },
    { new: true, runValidators: true }
  );

  if (updated) {
    return updated;
  }

  // 如果没有今天的记录，创建新记录
  return await this.create({
    ...measurementData,
    userId,
    date: today
  });
};

// 静态方法：获取围度变化统计
measurementSchema.statics.getChangeStats = async function(userId: string, days: number = 30) {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const records = await this.find({
    userId,
    date: { $gte: startDate, $lte: endDate }
  }).sort({ date: 1 }).limit(2);

  if (records.length < 2) {
    return null;
  }

  const first = records[0];
  const last = records[records.length - 1];

  const changes: any = {};
  const measurements = ['chest', 'waist', 'hip', 'thigh', 'arm', 'neck'];

  measurements.forEach(measure => {
    const firstValue = first.measurements[measure];
    const lastValue = last.measurements[measure];

    if (firstValue && lastValue) {
      const change = lastValue - firstValue;
      changes[measure] = {
        change: Number(change.toFixed(1)),
        percentage: Number(((change / firstValue) * 100).toFixed(1)),
        trend: Math.abs(change) < 0.5 ? 'stable' : (change > 0 ? 'increase' : 'decrease')
      };
    }
  });

  return {
    period: days,
    startDate: first.date,
    endDate: last.date,
    changes
  };
};

// 静态方法：获取特定围度的趋势
measurementSchema.statics.getTrend = async function(userId: string, measurementType: string, days: number = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const records = await this.find({
    userId,
    date: { $gte: startDate },
    [`measurements.${measurementType}`]: { $exists: true, $ne: null }
  }).sort({ date: 1 }).select(`measurements.${measurementType} date`);

  if (records.length < 2) {
    return null;
  }

  const values = records.map((record: any) => ({
    date: record.date,
    value: record.measurements[measurementType]
  }));

  // 计算趋势
  const firstValue = values[0].value;
  const lastValue = values[values.length - 1].value;
  const change = lastValue - firstValue;
  const trend = Math.abs(change) < 0.5 ? 'stable' : (change > 0 ? 'increase' : 'decrease');

  return {
    measurementType,
    values,
    trend,
    change: Number(change.toFixed(1)),
    percentage: Number(((change / firstValue) * 100).toFixed(1))
  };
};

// 实例方法：获取所有有效围度
measurementSchema.methods.getValidMeasurements = function() {
  const valid: any = {};
  Object.entries(this.measurements).forEach(([key, value]) => {
    if (value !== undefined && value !== null && !isNaN(value as number)) {
      valid[key] = value;
    }
  });
  return valid;
};

// 实例方法：计算腰臀比
measurementSchema.methods.getWaistHipRatio = function() {
  const waist = this.measurements.waist;
  const hip = this.measurements.hip;

  if (waist && hip && waist > 0 && hip > 0) {
    return Number((waist / hip).toFixed(3));
  }
  return null;
};

// 虚拟字段：腰臀比
measurementSchema.virtual('waistHipRatio').get(function() {
  return (this as any).getWaistHipRatio();
});

// 虚拟字段：有效围度数量
measurementSchema.virtual('validMeasurementCount').get(function() {
  return Object.keys((this as any).getValidMeasurements()).length;
});

// 接口扩展
interface IMeasurementModel extends Model<IMeasurement> {
  findByUserId(userId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    sort?: 'asc' | 'desc';
  }): any;
  getLatest(userId: string): Promise<IMeasurement | null>;
  createOrUpdateToday(userId: string, measurementData: any): Promise<IMeasurement>;
  getChangeStats(userId: string, days?: number): Promise<any>;
  getTrend(userId: string, measurementType: string, days?: number): Promise<any>;
}

export const Measurement = model<IMeasurement, IMeasurementModel>('Measurement', measurementSchema);