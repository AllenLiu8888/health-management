import { Schema, model, Document, Model } from 'mongoose';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { z } from 'zod';

// 用户配置验证 Schema
export const userValidationSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
  password: z.string()
    .min(8, '密码至少需要8位字符')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      '密码必须包含大小写字母、数字和特殊字符'),
  profile: z.object({
    nickname: z.string().min(2).max(50).optional(),
    gender: z.enum(['male', 'female', 'other']).optional(),
    age: z.number().int().min(13).max(120).optional(),
    height: z.number().min(50).max(250).optional(),
    targetWeight: z.number().min(30).max(300).optional(),
  }).optional(),
  settings: z.object({
    weightUnit: z.enum(['kg', 'lb']).default('kg'),
    heightUnit: z.enum(['cm', 'inch']).default('cm'),
    timezone: z.string().default('UTC'),
    language: z.string().default('zh-CN'),
  }).optional(),
});

// TypeScript 接口定义
export interface IUser extends Document {
  email: string;
  password: string;
  profile: {
    nickname?: string;
    gender?: 'male' | 'female' | 'other';
    age?: number;
    height?: number;
    targetWeight?: number;
  };
  settings: {
    weightUnit: 'kg' | 'lb';
    heightUnit: 'cm' | 'inch';
    timezone: string;
    language: string;
  };
  isEmailVerified: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;

  // 实例方法类型定义
  comparePassword(candidatePassword: string): Promise<boolean>;
  generatePasswordResetToken(): string;
  toJSON(): object;
}

// 静态方法接口
export interface IUserModel extends Model<IUser> {
  findByEmail(email: string): Promise<IUser | null>;
  createUser(userData: any): Promise<IUser>;
}

// Mongoose Schema 定义
const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: [true, '邮箱地址是必填项'],
      unique: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: (email: string) => {
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        },
        message: '请输入有效的邮箱地址'
      }
    },

    password: {
      type: String,
      required: [true, '密码是必填项'],
      minlength: [8, '密码至少需要8位字符'],
      select: false, // 查询时默认不返回密码字段
      validate: {
        validator: function (this: IUser, password: string) {
          // 只在新建时验证密码强度（不在更新时验证）
          if (this.isNew) {
            return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/.test(password);
          }
          return true;
        },
        message: '密码必须包含大小写字母、数字和特殊字符'
      }
    },

    profile: {
      nickname: {
        type: String,
        trim: true,
        minlength: [2, '昵称至少需要2个字符'],
        maxlength: [50, '昵称不能超过50个字符'],
      },
      gender: {
        type: String,
        enum: {
          values: ['male', 'female', 'other'],
          message: '性别只能是 male、female 或 other'
        }
      },
      age: {
        type: Number,
        min: [13, '年龄不能小于13岁'],
        max: [120, '年龄不能大于120岁'],
        validate: {
          validator: Number.isInteger,
          message: '年龄必须是整数'
        }
      },
      height: {
        type: Number,
        min: [50, '身高不能小于50cm'],
        max: [250, '身高不能大于250cm']
      },
      targetWeight: {
        type: Number,
        min: [30, '目标体重不能小于30kg'],
        max: [300, '目标体重不能大于300kg']
      }
    },

    settings: {
      weightUnit: {
        type: String,
        enum: ['kg', 'lb'],
        default: 'kg'
      },
      heightUnit: {
        type: String,
        enum: ['cm', 'inch'],
        default: 'cm'
      },
      timezone: {
        type: String,
        default: 'UTC'
      },
      language: {
        type: String,
        default: 'zh-CN'
      }
    },

    isEmailVerified: {
      type: Boolean,
      default: false
    },

    lastLoginAt: {
      type: Date
    }
  },
  {
    timestamps: true, // 自动添加 createdAt 和 updatedAt
    versionKey: false, // 禁用 __v 字段
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        const { password, _id, ...cleanRet } = ret;
        return {
          ...cleanRet,
          id: doc._id
        };
      }
    }
  }
);

// 索引定义
// email index is already created by unique: true in schema
userSchema.index({ createdAt: 1 });
userSchema.index({ lastLoginAt: 1 });
userSchema.index({ isEmailVerified: 1 });

// 中间件：密码加密
userSchema.pre('save', async function (next) {
  // 只在密码被修改时才加密
  if (!this.isModified('password')) return next();

  try {
    const saltRounds = 10;
    const salt = await bcrypt.genSalt(saltRounds);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// 中间件：更新 lastLoginAt
userSchema.pre('save', function (next) {
  if (this.isNew) {
    this.lastLoginAt = new Date();
  }
  next();
});

// 实例方法：密码比较
userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw new Error('密码验证失败');
  }
};

// 实例方法：生成密码重置令牌
userSchema.methods.generatePasswordResetToken = function (): string {
  return crypto.randomBytes(32).toString('hex');
};

// 静态方法：通过邮箱查找用户
userSchema.statics.findByEmail = function (email: string) {
  return this.findOne({ email: email.toLowerCase() });
};

// 静态方法：创建用户
userSchema.statics.createUser = async function (userData: any) {
  // 验证输入数据
  const validatedData = userValidationSchema.parse(userData);

  // 检查邮箱是否已存在
  const existingUser = await (this as any).findByEmail(validatedData.email);
  if (existingUser) {
    throw new Error('该邮箱已被注册');
  }

  // 创建用户
  const user = new this(validatedData);
  return await user.save();
};

// 虚拟字段：用户显示名称
userSchema.virtual('displayName').get(function (this: IUser) {
  return this.profile?.nickname || this.email.split('@')[0];
});

// 虚拟字段：BMI 计算（如果有身高体重数据）
userSchema.virtual('bmi').get(function (this: IUser) {
  if (!this.profile?.height) return null;

  // 这里需要获取最新的体重数据
  // 实际实现中需要查询 Weight 模型
  return null; // 暂时返回 null，后续在体重模型中实现
});

export const User = model<IUser, IUserModel>('User', userSchema);