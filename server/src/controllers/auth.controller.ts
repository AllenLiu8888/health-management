import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { UserService } from '../services/user.service';
import { AppError } from '../utils/errors/AppError';
import { logger } from '../utils/logger';
import { env } from '../config/environment';
import { CreateUserDTO, LoginCredentials, AuthResponse } from '../types/user.types';

export class AuthController {
  // 刷新令牌：验证 refreshToken，重新签发新 accessToken（当前后端未实现真正的 refresh-token 体系，先与前端保持一致）
  static async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const { refreshToken } = req.body as { refreshToken: string };
      if (!refreshToken) {
        res.status(400).json({
          success: false,
          error: { code: 'BAD_REQUEST', message: '缺少 refreshToken' }
        });
        return;
      }

      const decoded = jwt.verify(refreshToken, env.JWT_SECRET, {
        issuer: 'health-management-api',
        audience: 'health-management-client'
      }) as any;

      const userId = decoded?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { code: 'INVALID_TOKEN', message: '无效的刷新令牌' }
        });
        return;
      }

      const token = AuthController.generateToken(userId);
      res.status(200).json({
        success: true,
        message: '令牌刷新成功',
        data: {
          accessToken: token,
          refreshToken: token
        }
      });
    } catch (error: any) {
      logger.error('Refresh token error', { error: error.message });
      res.status(401).json({
        success: false,
        error: { code: 'INVALID_TOKEN', message: '刷新令牌无效或已过期' }
      });
    }
  }
  static async register(req: Request, res: Response): Promise<void> {
    try {
      logger.info('Registration request received', {
        body: { ...req.body, password: '***' },
        headers: req.headers,
        ip: req.ip,
      });

      const userData: CreateUserDTO = req.body;

      const user = await UserService.createUser(userData);

      const token = AuthController.generateToken(user.id);

      const response: AuthResponse = {
        user,
        token,
        expiresIn: '7d'
      };

      logger.info('User registered successfully', {
        userId: user.id,
        email: user.email
      });

      res.status(201).json({
        success: true,
        message: '用户注册成功',
        data: response
      });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({
          success: false,
          error: {
            code: error.code,
            message: error.message
          }
        });
      } else {
        logger.error('Registration error', { 
          error: error.message,
          stack: error.stack,
          body: { ...req.body, password: '***' }
        });
        res.status(500).json({
          success: false,
          error: {
            code: 'REGISTRATION_ERROR',
            message: error.message || '注册失败，请稍后重试',
            ...(env.NODE_ENV === 'development' && { details: error.stack })
          }
        });
      }
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password }: LoginCredentials = req.body;

      const user = await UserService.validateUserCredentials(email, password);

      if (!user) {
        res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: '邮箱或密码不正确'
          }
        });
        return;
      }

      await UserService.updateLastLogin((user._id as any).toString());

      const userResponse = await UserService.getUserById((user._id as any).toString());

      if (!userResponse) {
        throw new AppError('用户信息获取失败', 500, 'USER_FETCH_ERROR');
      }

      const token = AuthController.generateToken((user._id as any).toString());

      const response: AuthResponse = {
        user: userResponse,
        token,
        expiresIn: '7d'
      };

      logger.info('User logged in successfully', {
        userId: (user._id as any).toString(),
        email: user.email
      });

      res.status(200).json({
        success: true,
        message: '登录成功',
        data: response
      });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({
          success: false,
          error: {
            code: error.code,
            message: error.message
          }
        });
      } else {
        logger.error('Login error', { error: error.message });
        res.status(500).json({
          success: false,
          error: {
            code: 'LOGIN_ERROR',
            message: '登录失败，请稍后重试'
          }
        });
      }
    }
  }

  static async logout(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.id;

      if (userId) {
        logger.info('User logged out', { userId });
      }

      res.status(200).json({
        success: true,
        message: '退出登录成功'
      });
    } catch (error: any) {
      logger.error('Logout error', { error: error.message });
      res.status(500).json({
        success: false,
        error: {
          code: 'LOGOUT_ERROR',
          message: '退出登录失败'
        }
      });
    }
  }

  static async getProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.id;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: '未授权访问'
          }
        });
        return;
      }

      const user = await UserService.getUserById(userId);

      if (!user) {
        res.status(404).json({
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: '用户不存在'
          }
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: user
      });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({
          success: false,
          error: {
            code: error.code,
            message: error.message
          }
        });
      } else {
        logger.error('Get profile error', { error: error.message });
        res.status(500).json({
          success: false,
          error: {
            code: 'PROFILE_ERROR',
            message: '获取用户信息失败'
          }
        });
      }
    }
  }

  static async changePassword(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.id;
      const { currentPassword, newPassword } = req.body;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: '未授权访问'
          }
        });
        return;
      }

      const success = await UserService.changePassword(userId, currentPassword, newPassword);

      if (success) {
        res.status(200).json({
          success: true,
          message: '密码修改成功'
        });
      } else {
        res.status(400).json({
          success: false,
          error: {
            code: 'PASSWORD_CHANGE_FAILED',
            message: '密码修改失败'
          }
        });
      }
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({
          success: false,
          error: {
            code: error.code,
            message: error.message
          }
        });
      } else {
        logger.error('Change password error', { error: error.message });
        res.status(500).json({
          success: false,
          error: {
            code: 'PASSWORD_CHANGE_ERROR',
            message: '密码修改失败，请稍后重试'
          }
        });
      }
    }
  }

  static async verifyEmail(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.id;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: '未授权访问'
          }
        });
        return;
      }

      const user = await UserService.verifyEmail(userId);

      if (!user) {
        res.status(404).json({
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: '用户不存在'
          }
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: '邮箱验证成功',
        data: user
      });
    } catch (error: any) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({
          success: false,
          error: {
            code: error.code,
            message: error.message
          }
        });
      } else {
        logger.error('Email verification error', { error: error.message });
        res.status(500).json({
          success: false,
          error: {
            code: 'EMAIL_VERIFY_ERROR',
            message: '邮箱验证失败，请稍后重试'
          }
        });
      }
    }
  }

  private static generateToken(userId: string): string {
    return jwt.sign(
      { userId },
      env.JWT_SECRET,
      {
        expiresIn: '7d',
        issuer: 'health-management-api',
        audience: 'health-management-client'
      }
    );
  }

  static verifyToken(token: string): { userId: string } | null {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET, {
        issuer: 'health-management-api',
        audience: 'health-management-client'
      }) as any;

      return { userId: decoded.userId };
    } catch (error) {
      logger.warn('Invalid token verification attempt', { error: (error as Error).message });
      return null;
    }
  }
}