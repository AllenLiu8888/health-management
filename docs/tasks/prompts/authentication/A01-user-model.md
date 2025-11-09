# [A01] 用户数据模型

## 🎯 任务概述

创建用户数据模型，包括 Mongoose Schema 定义、数据验证、密码加密、实例方法和静态方法，为用户认证系统提供数据基础。

## 📋 执行背景

**前置任务**: F01-F05 基础架构已完成  
**数据库**: MongoDB + Mongoose  
**密码加密**: bcrypt  
**目标**: 建立完整的用户数据模型和相关工具  

## 🎯 具体任务

### 1. 用户 Schema 设计

#### 1.1 创建用户模型
```typescript
// server/src/models/User.model.ts
import { Schema, model, Document } from 'mongoose';
import bcrypt from 'bcrypt';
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
        validator: function(password: string) {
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
      transform: function(doc, ret) {
        delete ret.password;
        return ret;
      }
    }
  }
);

// 索引定义
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ createdAt: 1 });
userSchema.index({ lastLoginAt: 1 });
userSchema.index({ isEmailVerified: 1 });

// 中间件：密码加密
userSchema.pre('save', async function(next) {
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
userSchema.pre('save', function(next) {
  if (this.isNew) {
    this.lastLoginAt = new Date();
  }
  next();
});

// 实例方法：密码比较
userSchema.methods.comparePassword = async function(
  candidatePassword: string
): Promise<boolean> {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw new Error('密码验证失败');
  }
};

// 实例方法：生成密码重置令牌
userSchema.methods.generatePasswordResetToken = function(): string {
  const crypto = require('crypto');
  return crypto.randomBytes(32).toString('hex');
};

// 静态方法：通过邮箱查找用户
userSchema.statics.findByEmail = function(email: string) {
  return this.findOne({ email: email.toLowerCase() });
};

// 静态方法：创建用户
userSchema.statics.createUser = async function(userData: any) {
  // 验证输入数据
  const validatedData = userValidationSchema.parse(userData);
  
  // 检查邮箱是否已存在
  const existingUser = await this.findByEmail(validatedData.email);
  if (existingUser) {
    throw new Error('该邮箱已被注册');
  }
  
  // 创建用户
  const user = new this(validatedData);
  return await user.save();
};

// 虚拟字段：用户显示名称
userSchema.virtual('displayName').get(function() {
  return this.profile.nickname || this.email.split('@')[0];
});

// 虚拟字段：BMI 计算（如果有身高体重数据）
userSchema.virtual('bmi').get(async function() {
  if (!this.profile.height) return null;
  
  // 这里需要获取最新的体重数据
  // 实际实现中需要查询 Weight 模型
  return null; // 暂时返回 null，后续在体重模型中实现
});

export const User = model<IUser>('User', userSchema);
```

### 2. 用户数据传输对象 (DTO)

#### 2.1 创建用户 DTO
```typescript
// server/src/types/user.types.ts
export interface CreateUserDTO {
  email: string;
  password: string;
  profile?: {
    nickname?: string;
    gender?: 'male' | 'female' | 'other';
    age?: number;
    height?: number;
    targetWeight?: number;
  };
  settings?: {
    weightUnit?: 'kg' | 'lb';
    heightUnit?: 'cm' | 'inch';
    timezone?: string;
    language?: string;
  };
}

export interface UpdateUserDTO {
  profile?: {
    nickname?: string;
    gender?: 'male' | 'female' | 'other';
    age?: number;
    height?: number;
    targetWeight?: number;
  };
  settings?: {
    weightUnit?: 'kg' | 'lb';
    heightUnit?: 'cm' | 'inch';
    timezone?: string;
    language?: string;
  };
}

export interface UserResponseDTO {
  id: string;
  email: string;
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
  displayName: string;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: UserResponseDTO;
  token: string;
  expiresIn: string;
}
```

### 3. 用户服务层

#### 3.1 创建用户服务
```typescript
// server/src/services/user.service.ts
import { User, IUser } from '../models/User.model';
import { CreateUserDTO, UpdateUserDTO, UserResponseDTO } from '../types/user.types';
import { AppError } from '../utils/errors';

export class UserService {
  static async createUser(userData: CreateUserDTO): Promise<UserResponseDTO> {
    try {
      const user = await User.createUser(userData);
      return this.toResponseDTO(user);
    } catch (error) {
      if (error.code === 11000) {
        throw new AppError('该邮箱已被注册', 400, 'EMAIL_EXISTS');
      }
      throw error;
    }
  }
  
  static async getUserById(id: string): Promise<UserResponseDTO | null> {
    const user = await User.findById(id);
    if (!user) return null;
    
    return this.toResponseDTO(user);
  }
  
  static async getUserByEmail(email: string): Promise<IUser | null> {
    return await User.findByEmail(email).select('+password');
  }
  
  static async updateUser(id: string, updateData: UpdateUserDTO): Promise<UserResponseDTO | null> {
    const user = await User.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );
    
    if (!user) return null;
    
    return this.toResponseDTO(user);
  }
  
  static async deleteUser(id: string): Promise<boolean> {
    const result = await User.findByIdAndDelete(id);
    return !!result;
  }
  
  static async verifyEmail(id: string): Promise<UserResponseDTO | null> {
    const user = await User.findByIdAndUpdate(
      id,
      { isEmailVerified: true },
      { new: true }
    );
    
    if (!user) return null;
    
    return this.toResponseDTO(user);
  }
  
  static async updateLastLogin(id: string): Promise<void> {
    await User.findByIdAndUpdate(id, { lastLoginAt: new Date() });
  }
  
  // 私有方法：转换为响应 DTO
  private static toResponseDTO(user: IUser): UserResponseDTO {
    return {
      id: user._id.toString(),
      email: user.email,
      profile: user.profile,
      settings: user.settings,
      isEmailVerified: user.isEmailVerified,
      displayName: user.displayName,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
```

### 4. 用户验证器

#### 4.1 创建 Zod 验证 Schema
```typescript
// server/src/validators/user.validator.ts
import { z } from 'zod';

export const createUserSchema = z.object({
  body: z.object({
    email: z.string()
      .email('请输入有效的邮箱地址')
      .toLowerCase(),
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
      weightUnit: z.enum(['kg', 'lb']).optional(),
      heightUnit: z.enum(['cm', 'inch']).optional(),
      timezone: z.string().optional(),
      language: z.string().optional(),
    }).optional(),
  })
});

export const updateUserSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, '无效的用户ID格式'),
  }),
  body: z.object({
    profile: z.object({
      nickname: z.string().min(2).max(50).optional(),
      gender: z.enum(['male', 'female', 'other']).optional(),
      age: z.number().int().min(13).max(120).optional(),
      height: z.number().min(50).max(250).optional(),
      targetWeight: z.number().min(30).max(300).optional(),
    }).optional(),
    settings: z.object({
      weightUnit: z.enum(['kg', 'lb']).optional(),
      heightUnit: z.enum(['cm', 'inch']).optional(),
      timezone: z.string().optional(),
      language: z.string().optional(),
    }).optional(),
  })
});

export const getUserSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, '无效的用户ID格式'),
  })
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type GetUserInput = z.infer<typeof getUserSchema>;
```

## ✅ 验收标准

### 基础功能验证
- [ ] 用户模型能够正确创建和保存
- [ ] 密码自动加密功能正常
- [ ] 邮箱唯一性约束生效
- [ ] 数据验证规则正确执行

### 方法验证
- [ ] `comparePassword` 方法正确比较密码
- [ ] `createUser` 静态方法正确创建用户
- [ ] `findByEmail` 方法能找到用户
- [ ] DTO 转换功能正确

### 数据完整性验证
- [ ] 必填字段验证正常
- [ ] 邮箱格式验证正确
- [ ] 密码强度验证生效
- [ ] 数值范围验证正确

## 🧪 测试方法

### 1. 基础测试
```typescript
// 测试用户创建
const userData = {
  email: 'test@example.com',
  password: 'Test123!@#',
  profile: {
    nickname: 'Test User',
    age: 25
  }
};

const user = await UserService.createUser(userData);
console.log('创建用户:', user);

// 测试密码比较
const isValid = await user.comparePassword('Test123!@#');
console.log('密码验证:', isValid);
```

### 2. 验证测试
```typescript
// 测试邮箱重复
try {
  await UserService.createUser(userData); // 第二次创建相同邮箱
} catch (error) {
  console.log('邮箱重复错误:', error.message);
}

// 测试密码强度
try {
  await UserService.createUser({
    email: 'weak@example.com',
    password: '123456' // 弱密码
  });
} catch (error) {
  console.log('密码强度错误:', error.message);
}
```

## 🔧 故障排除

### 常见问题
1. **密码加密失败**: 检查 bcrypt 版本和 Node.js 版本兼容性
2. **唯一索引冲突**: 确保数据库中没有重复邮箱
3. **验证错误**: 检查 Zod schema 定义是否正确

## 📚 参考资料

- [Mongoose Schema 文档](https://mongoosejs.com/docs/guide.html)
- [bcrypt 文档](https://www.npmjs.com/package/bcrypt)
- [Zod 验证文档](https://zod.dev/)

---

**💡 提示**: 用户模型是整个认证系统的基础，确保密码安全、数据验证和方法完整性。

**📅 预估时间**: 2-3 小时  
**🔄 下一个任务**: [A02] 认证路由和控制器