# [A02] 认证路由和控制器

## 🎯 任务概述

实现用户认证系统的核心路由和控制器，包括用户注册、登录、登出、密码重置和用户信息获取功能，建立完整的认证 API 端点。

## 📋 执行背景

**前置任务**: A01 用户数据模型已完成  
**技术栈**: Express + JWT + bcrypt + Zod  
**目标**: 建立安全可靠的认证 API 系统  

## 🎯 具体任务

### 1. 安装认证相关依赖

```bash
# JWT 和加密库
npm install jsonwebtoken bcryptjs
npm install --save-dev @types/jsonwebtoken @types/bcryptjs

# 验证和工具库
npm install zod validator
npm install --save-dev @types/validator

# 邮件发送 (用于密码重置)
npm install nodemailer
npm install --save-dev @types/nodemailer

# 时间处理库
npm install dayjs
```

### 2. JWT 配置和工具

#### 2.1 创建 JWT 配置
```typescript
// server/src/config/jwt.ts
import jwt, { SignOptions, VerifyOptions } from 'jsonwebtoken';
import { env } from './environment';

export interface JwtPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

class JWTService {
  private readonly accessTokenSecret: string;
  private readonly refreshTokenSecret: string;
  private readonly accessTokenExpiry: string = '15m';
  private readonly refreshTokenExpiry: string = '7d';

  constructor() {
    this.accessTokenSecret = env.JWT_SECRET;
    this.refreshTokenSecret = env.JWT_SECRET + '_refresh'; // 简化版本，生产环境应使用不同密钥
  }

  // 生成访问令牌
  generateAccessToken(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
    const signOptions: SignOptions = {
      expiresIn: this.accessTokenExpiry,
      issuer: 'health-management-api',
      audience: 'health-management-client',
    };

    return jwt.sign(payload, this.accessTokenSecret, signOptions);
  }

  // 生成刷新令牌
  generateRefreshToken(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
    const signOptions: SignOptions = {
      expiresIn: this.refreshTokenExpiry,
      issuer: 'health-management-api',
      audience: 'health-management-client',
    };

    return jwt.sign(payload, this.refreshTokenSecret, signOptions);
  }

  // 生成令牌对
  generateTokenPair(payload: Omit<JwtPayload, 'iat' | 'exp'>): TokenPair {
    return {
      accessToken: this.generateAccessToken(payload),
      refreshToken: this.generateRefreshToken(payload),
    };
  }

  // 验证访问令牌
  verifyAccessToken(token: string): JwtPayload {
    const verifyOptions: VerifyOptions = {
      issuer: 'health-management-api',
      audience: 'health-management-client',
    };

    return jwt.verify(token, this.accessTokenSecret, verifyOptions) as JwtPayload;
  }

  // 验证刷新令牌
  verifyRefreshToken(token: string): JwtPayload {
    const verifyOptions: VerifyOptions = {
      issuer: 'health-management-api',
      audience: 'health-management-client',
    };

    return jwt.verify(token, this.refreshTokenSecret, verifyOptions) as JwtPayload;
  }

  // 从令牌中提取载荷（不验证有效性）
  decodeToken(token: string): JwtPayload | null {
    try {
      return jwt.decode(token) as JwtPayload;
    } catch (error) {
      return null;
    }
  }

  // 获取令牌过期时间
  getTokenExpiration(token: string): Date | null {
    const decoded = this.decodeToken(token);
    if (decoded && decoded.exp) {
      return new Date(decoded.exp * 1000);
    }
    return null;
  }
}

export const jwtService = new JWTService();
```

### 3. 密码加密服务

#### 3.1 创建密码服务
```typescript
// server/src/services/password.service.ts
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

export class PasswordService {
  private readonly saltRounds = 12;

  // 哈希密码
  async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(this.saltRounds);
    return bcrypt.hash(password, salt);
  }

  // 验证密码
  async comparePassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  // 生成安全的随机密码
  generateSecurePassword(length: number = 12): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    
    for (let i = 0; i < length; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    return password;
  }

  // 生成密码重置令牌
  generateResetToken(): { token: string; hashedToken: string; expiresAt: Date } {
    const token = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15分钟后过期

    return { token, hashedToken, expiresAt };
  }

  // 哈希密码重置令牌
  hashResetToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  // 验证密码强度
  validatePasswordStrength(password: string): {
    isValid: boolean;
    issues: string[];
    score: number;
  } {
    const issues: string[] = [];
    let score = 0;

    // 长度检查
    if (password.length < 8) {
      issues.push('Password must be at least 8 characters long');
    } else {
      score += 1;
    }

    // 包含小写字母
    if (!/[a-z]/.test(password)) {
      issues.push('Password must contain at least one lowercase letter');
    } else {
      score += 1;
    }

    // 包含大写字母
    if (!/[A-Z]/.test(password)) {
      issues.push('Password must contain at least one uppercase letter');
    } else {
      score += 1;
    }

    // 包含数字
    if (!/\d/.test(password)) {
      issues.push('Password must contain at least one number');
    } else {
      score += 1;
    }

    // 包含特殊字符
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      issues.push('Password must contain at least one special character');
    } else {
      score += 1;
    }

    return {
      isValid: issues.length === 0,
      issues,
      score,
    };
  }
}

export const passwordService = new PasswordService();
```

### 4. 认证验证模式

#### 4.1 创建验证模式
```typescript
// server/src/validators/auth.validator.ts
import { z } from 'zod';
import validator from 'validator';

// 注册验证模式
export const registerSchema = z.object({
  body: z.object({
    username: z
      .string()
      .min(3, 'Username must be at least 3 characters')
      .max(20, 'Username cannot exceed 20 characters')
      .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
    
    email: z
      .string()
      .email('Please provide a valid email')
      .refine((email) => validator.isEmail(email), 'Please provide a valid email format'),
    
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 
        'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
    
    confirmPassword: z.string(),
    
    firstName: z
      .string()
      .min(1, 'First name is required')
      .max(50, 'First name cannot exceed 50 characters'),
    
    lastName: z
      .string()
      .min(1, 'Last name is required')
      .max(50, 'Last name cannot exceed 50 characters'),
    
    dateOfBirth: z
      .string()
      .refine((date) => {
        const parsedDate = new Date(date);
        const now = new Date();
        const age = now.getFullYear() - parsedDate.getFullYear();
        return !isNaN(parsedDate.getTime()) && age >= 13 && age <= 120;
      }, 'Please provide a valid date of birth (age must be between 13 and 120)'),
    
    gender: z.enum(['male', 'female', 'other']).optional(),
    
    acceptTerms: z
      .boolean()
      .refine((val) => val === true, 'You must accept the terms and conditions'),
  }).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  }),
});

// 登录验证模式
export const loginSchema = z.object({
  body: z.object({
    email: z
      .string()
      .email('Please provide a valid email'),
    
    password: z
      .string()
      .min(1, 'Password is required'),
    
    rememberMe: z.boolean().optional(),
  }),
});

// 密码重置请求验证模式
export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z
      .string()
      .email('Please provide a valid email'),
  }),
});

// 密码重置验证模式
export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(1, 'Reset token is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 
        'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
    confirmPassword: z.string(),
  }).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  }),
});

// 更改密码验证模式
export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 
        'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
    confirmPassword: z.string(),
  }).refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  }),
});

// 刷新令牌验证模式
export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token is required'),
  }),
});
```

### 5. 认证服务

#### 5.1 创建认证服务
```typescript
// server/src/services/auth.service.ts
import { User, IUser } from '../models/User.model';
import { passwordService } from './password.service';
import { jwtService, TokenPair } from '../config/jwt';
import { createError } from '../utils/errors/errorFactory';
import { logger } from '../utils/logger';

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender?: 'male' | 'female' | 'other';
}

export interface LoginData {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface AuthResult {
  user: Omit<IUser, 'password' | 'passwordResetToken' | 'passwordResetExpires'>;
  tokens: TokenPair;
}

export class AuthService {
  // 用户注册
  async register(data: RegisterData): Promise<AuthResult> {
    try {
      // 检查用户是否已存在
      const existingUser = await User.findOne({
        $or: [
          { email: data.email.toLowerCase() },
          { username: data.username.toLowerCase() }
        ]
      });

      if (existingUser) {
        if (existingUser.email === data.email.toLowerCase()) {
          throw createError.conflict('Email already registered', 'email');
        }
        if (existingUser.username === data.username.toLowerCase()) {
          throw createError.conflict('Username already taken', 'username');
        }
      }

      // 哈希密码
      const hashedPassword = await passwordService.hashPassword(data.password);

      // 创建用户
      const user = new User({
        username: data.username.toLowerCase(),
        email: data.email.toLowerCase(),
        password: hashedPassword,
        firstName: data.firstName,
        lastName: data.lastName,
        dateOfBirth: new Date(data.dateOfBirth),
        gender: data.gender,
        isEmailVerified: false, // 在生产环境中需要邮件验证
        profile: {
          displayName: `${data.firstName} ${data.lastName}`,
          bio: '',
          avatar: '',
        }
      });

      const savedUser = await user.save();

      // 生成令牌
      const tokens = jwtService.generateTokenPair({
        userId: savedUser._id.toString(),
        email: savedUser.email,
      });

      // 记录注册日志
      logger.info('User registered successfully', {
        userId: savedUser._id,
        email: savedUser.email,
        username: savedUser.username,
      });

      return {
        user: this.sanitizeUser(savedUser),
        tokens,
      };
    } catch (error) {
      logger.error('Registration failed:', error);
      throw error;
    }
  }

  // 用户登录
  async login(data: LoginData): Promise<AuthResult> {
    try {
      // 查找用户
      const user = await User.findOne({ 
        email: data.email.toLowerCase() 
      }).select('+password');

      if (!user) {
        throw createError.unauthorized('Invalid email or password');
      }

      // 验证密码
      const isPasswordValid = await passwordService.comparePassword(
        data.password, 
        user.password
      );

      if (!isPasswordValid) {
        // 记录失败的登录尝试
        await this.recordFailedLogin(user._id.toString(), data.email);
        throw createError.unauthorized('Invalid email or password');
      }

      // 检查账户是否被锁定
      if (user.isAccountLocked) {
        throw createError.forbidden('Account is temporarily locked. Please try again later.');
      }

      // 重置失败登录计数
      await this.resetFailedLoginAttempts(user._id.toString());

      // 更新最后登录时间
      user.lastLoginAt = new Date();
      await user.save();

      // 生成令牌
      const tokens = jwtService.generateTokenPair({
        userId: user._id.toString(),
        email: user.email,
      });

      // 记录登录日志
      logger.info('User logged in successfully', {
        userId: user._id,
        email: user.email,
      });

      return {
        user: this.sanitizeUser(user),
        tokens,
      };
    } catch (error) {
      logger.error('Login failed:', error);
      throw error;
    }
  }

  // 刷新令牌
  async refreshToken(refreshToken: string): Promise<TokenPair> {
    try {
      // 验证刷新令牌
      const payload = jwtService.verifyRefreshToken(refreshToken);

      // 查找用户
      const user = await User.findById(payload.userId);
      if (!user) {
        throw createError.unauthorized('Invalid refresh token');
      }

      // 生成新的令牌对
      const tokens = jwtService.generateTokenPair({
        userId: user._id.toString(),
        email: user.email,
      });

      logger.info('Tokens refreshed successfully', {
        userId: user._id,
      });

      return tokens;
    } catch (error) {
      logger.error('Token refresh failed:', error);
      throw createError.unauthorized('Invalid or expired refresh token');
    }
  }

  // 忘记密码
  async forgotPassword(email: string): Promise<void> {
    try {
      const user = await User.findOne({ email: email.toLowerCase() });
      
      // 即使用户不存在也不要透露这个信息
      if (!user) {
        logger.warn('Password reset requested for non-existent email', { email });
        return; // 静默处理
      }

      // 生成重置令牌
      const { token, hashedToken, expiresAt } = passwordService.generateResetToken();

      // 保存重置令牌
      user.passwordResetToken = hashedToken;
      user.passwordResetExpires = expiresAt;
      await user.save();

      // TODO: 发送重置邮件 (需要邮件服务)
      // await emailService.sendPasswordResetEmail(user.email, token);

      logger.info('Password reset token generated', {
        userId: user._id,
        email: user.email,
      });
    } catch (error) {
      logger.error('Password reset request failed:', error);
      throw error;
    }
  }

  // 重置密码
  async resetPassword(token: string, newPassword: string): Promise<void> {
    try {
      // 哈希令牌进行查找
      const hashedToken = passwordService.hashResetToken(token);

      // 查找用户并检查令牌有效性
      const user = await User.findOne({
        passwordResetToken: hashedToken,
        passwordResetExpires: { $gt: new Date() },
      });

      if (!user) {
        throw createError.unauthorized('Invalid or expired reset token');
      }

      // 哈希新密码
      const hashedPassword = await passwordService.hashPassword(newPassword);

      // 更新密码并清除重置令牌
      user.password = hashedPassword;
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      user.passwordChangedAt = new Date();
      await user.save();

      logger.info('Password reset successfully', {
        userId: user._id,
        email: user.email,
      });
    } catch (error) {
      logger.error('Password reset failed:', error);
      throw error;
    }
  }

  // 更改密码
  async changePassword(
    userId: string, 
    currentPassword: string, 
    newPassword: string
  ): Promise<void> {
    try {
      const user = await User.findById(userId).select('+password');
      if (!user) {
        throw createError.notFound('User');
      }

      // 验证当前密码
      const isCurrentPasswordValid = await passwordService.comparePassword(
        currentPassword, 
        user.password
      );

      if (!isCurrentPasswordValid) {
        throw createError.unauthorized('Current password is incorrect');
      }

      // 哈希新密码
      const hashedPassword = await passwordService.hashPassword(newPassword);

      // 更新密码
      user.password = hashedPassword;
      user.passwordChangedAt = new Date();
      await user.save();

      logger.info('Password changed successfully', {
        userId: user._id,
      });
    } catch (error) {
      logger.error('Password change failed:', error);
      throw error;
    }
  }

  // 记录失败登录尝试
  private async recordFailedLogin(userId: string, email: string): Promise<void> {
    const user = await User.findById(userId);
    if (!user) return;

    user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
    
    // 如果失败次数超过5次，锁定账户1小时
    if (user.failedLoginAttempts >= 5) {
      user.isAccountLocked = true;
      user.lockUntil = new Date(Date.now() + 60 * 60 * 1000); // 1小时
    }

    await user.save();

    logger.warn('Failed login attempt recorded', {
      userId,
      email,
      attempts: user.failedLoginAttempts,
      locked: user.isAccountLocked,
    });
  }

  // 重置失败登录计数
  private async resetFailedLoginAttempts(userId: string): Promise<void> {
    await User.findByIdAndUpdate(userId, {
      $unset: { 
        failedLoginAttempts: 1, 
        isAccountLocked: 1, 
        lockUntil: 1 
      }
    });
  }

  // 清理用户敏感信息
  private sanitizeUser(user: IUser): Omit<IUser, 'password' | 'passwordResetToken' | 'passwordResetExpires'> {
    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.passwordResetToken;
    delete userObj.passwordResetExpires;
    return userObj;
  }
}

export const authService = new AuthService();
```

### 6. 认证控制器

#### 6.1 创建认证控制器
```typescript
// server/src/controllers/auth.controller.ts
import { Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { catchAsync } from '../utils/catchAsync';
import { sendSuccess } from '../utils/response';
import { logger } from '../utils/logger';

// 用户注册
export const register = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.register(req.body);

  // 设置 HTTP-only cookies
  const cookieOptions = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7天
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
  };

  res.cookie('accessToken', result.tokens.accessToken, {
    ...cookieOptions,
    expires: new Date(Date.now() + 15 * 60 * 1000), // 15分钟
  });

  res.cookie('refreshToken', result.tokens.refreshToken, cookieOptions);

  sendSuccess(res, {
    user: result.user,
    tokens: result.tokens,
    message: 'Registration successful',
  }, 201);
});

// 用户登录
export const login = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.login(req.body);

  // 设置 cookie 过期时间
  const rememberMe = req.body.rememberMe;
  const cookieExpiry = rememberMe 
    ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30天
    : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);   // 7天

  const cookieOptions = {
    expires: cookieExpiry,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
  };

  res.cookie('accessToken', result.tokens.accessToken, {
    ...cookieOptions,
    expires: new Date(Date.now() + 15 * 60 * 1000), // 访问令牌15分钟
  });

  res.cookie('refreshToken', result.tokens.refreshToken, cookieOptions);

  sendSuccess(res, {
    user: result.user,
    tokens: result.tokens,
    message: 'Login successful',
  });
});

// 用户登出
export const logout = catchAsync(async (req: Request, res: Response) => {
  // 清除 cookies
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');

  // 记录登出日志
  const userId = (req as any).user?.id;
  if (userId) {
    logger.info('User logged out', { userId });
  }

  sendSuccess(res, {
    message: 'Logout successful',
  });
});

// 刷新令牌
export const refreshToken = catchAsync(async (req: Request, res: Response) => {
  const { refreshToken: tokenFromBody } = req.body;
  const tokenFromCookie = req.cookies?.refreshToken;
  
  const refreshToken = tokenFromBody || tokenFromCookie;
  
  if (!refreshToken) {
    return res.status(401).json({
      success: false,
      error: {
        message: 'Refresh token not provided',
        code: 'REFRESH_TOKEN_MISSING',
      },
    });
  }

  const tokens = await authService.refreshToken(refreshToken);

  // 更新 cookies
  const cookieOptions = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7天
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
  };

  res.cookie('accessToken', tokens.accessToken, {
    ...cookieOptions,
    expires: new Date(Date.now() + 15 * 60 * 1000), // 15分钟
  });

  res.cookie('refreshToken', tokens.refreshToken, cookieOptions);

  sendSuccess(res, {
    tokens,
    message: 'Tokens refreshed successfully',
  });
});

// 忘记密码
export const forgotPassword = catchAsync(async (req: Request, res: Response) => {
  await authService.forgotPassword(req.body.email);

  sendSuccess(res, {
    message: 'If the email exists, a password reset link has been sent',
  });
});

// 重置密码
export const resetPassword = catchAsync(async (req: Request, res: Response) => {
  const { token, password } = req.body;
  
  await authService.resetPassword(token, password);

  sendSuccess(res, {
    message: 'Password reset successful',
  });
});

// 更改密码
export const changePassword = catchAsync(async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  const { currentPassword, newPassword } = req.body;

  await authService.changePassword(userId, currentPassword, newPassword);

  sendSuccess(res, {
    message: 'Password changed successfully',
  });
});

// 获取当前用户信息
export const getCurrentUser = catchAsync(async (req: Request, res: Response) => {
  const user = (req as any).user; // 从认证中间件获取

  sendSuccess(res, {
    user,
  });
});
```

### 7. 认证路由

#### 7.1 创建认证路由
```typescript
// server/src/routes/auth.routes.ts
import { Router } from 'express';
import {
  register,
  login,
  logout,
  refreshToken,
  forgotPassword,
  resetPassword,
  changePassword,
  getCurrentUser,
} from '../controllers/auth.controller';
import { validateRequest } from '../middleware/validateRequest';
import { authenticate } from '../middleware/authenticate'; // 将在 A03 中实现
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  refreshTokenSchema,
} from '../validators/auth.validator';
import { authLimiter } from '../config/security'; // 从 F03 导入

const router = Router();

// 公开路由 (无需认证)
router.post('/register', authLimiter, validateRequest(registerSchema), register);
router.post('/login', authLimiter, validateRequest(loginSchema), login);
router.post('/refresh-token', validateRequest(refreshTokenSchema), refreshToken);
router.post('/forgot-password', authLimiter, validateRequest(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', authLimiter, validateRequest(resetPasswordSchema), resetPassword);

// 受保护路由 (需要认证)
router.post('/logout', authenticate, logout);
router.post('/change-password', authenticate, validateRequest(changePasswordSchema), changePassword);
router.get('/me', authenticate, getCurrentUser);

export default router;
```

### 8. 请求验证中间件

#### 8.1 创建验证中间件
```typescript
// server/src/middleware/validateRequest.ts
import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError } from 'zod';
import { createError } from '../utils/errors/errorFactory';

export const validateRequest = (schema: AnyZodObject) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const details = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
          value: err.input,
        }));

        const validationError = createError.validation(
          'Request validation failed',
          details
        );
        
        next(validationError);
      } else {
        next(error);
      }
    }
  };
};
```

### 9. 更新应用路由

#### 9.1 更新 app.ts
```typescript
// server/src/app.ts - 添加认证路由
import authRoutes from './routes/auth.routes';

// ... 现有配置 ...

// API 路由
const API_PREFIX = '/api/v1';
app.use(`${API_PREFIX}`, healthRoutes);
app.use(`${API_PREFIX}/auth`, authRoutes);

// ... 其他配置 ...
```

### 10. 环境变量更新

#### 10.1 更新 .env.example
```bash
# 现有环境变量...

# JWT 配置
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# 邮件配置 (用于密码重置)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
FROM_EMAIL=noreply@health-management.com
```

## ✅ 验收标准

### 基础认证功能验证
- [ ] 用户注册 API 正常工作
- [ ] 用户登录 API 正常工作
- [ ] 密码正确加密存储
- [ ] JWT 令牌正确生成和验证
- [ ] Cookie 设置正确

### 安全功能验证
- [ ] 输入验证正确工作
- [ ] 重复用户检查正常
- [ ] 失败登录限制生效
- [ ] 密码强度验证正确
- [ ] 速率限制正常工作

### 令牌管理验证
- [ ] 访问令牌和刷新令牌正确生成
- [ ] 令牌刷新机制正常
- [ ] 令牌过期处理正确
- [ ] 登出清除令牌正常

## 🧪 测试方法

### 1. 注册测试
```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "TestPass123!",
    "confirmPassword": "TestPass123!",
    "firstName": "Test",
    "lastName": "User",
    "dateOfBirth": "1990-01-01",
    "acceptTerms": true
  }'
```

### 2. 登录测试
```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123!"
  }'
```

### 3. 令牌刷新测试
```bash
curl -X POST http://localhost:3000/api/v1/auth/refresh-token \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "your-refresh-token-here"
  }'
```

## 🔧 故障排除

### 常见问题
1. **JWT 密钥错误**: 确保 JWT_SECRET 足够长且安全
2. **验证失败**: 检查输入数据格式和验证规则
3. **Cookie 设置失败**: 确认 HTTPS 和 SameSite 配置
4. **数据库连接**: 确保 MongoDB 正常连接

### 安全建议
- 使用强随机 JWT 密钥
- 实施速率限制
- 记录安全相关事件
- 定期轮换密钥

## 📚 参考资料

- [JWT 最佳实践](https://auth0.com/blog/a-look-at-the-latest-draft-for-jwt-bcp/)
- [Node.js 密码安全](https://nodejs.org/en/knowledge/cryptography/how-to-use-crypto-module/)
- [Express 安全中间件](https://expressjs.com/en/advanced/best-practice-security.html)

---

**💡 提示**: 认证是应用安全的基础，确保所有密码都经过适当加密，令牌具有适当的过期时间，并实施适当的安全措施。

**📅 预估时间**: 3-4 小时  
**🔄 下一个任务**: [A03] JWT 中间件