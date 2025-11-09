import { Request, Response, NextFunction } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { logger } from '../utils/logger';

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
  };
}

export const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      res.status(401).json({
        success: false,
        error: {
          code: 'NO_TOKEN',
          message: '访问令牌缺失'
        }
      });
      return;
    }

    const decoded = AuthController.verifyToken(token);

    if (!decoded) {
      res.status(403).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: '无效的访问令牌'
        }
      });
      return;
    }

    req.user = { userId: decoded.userId };
    next();
  } catch (error: any) {
    logger.error('Authentication middleware error', { error: error.message });
    res.status(500).json({
      success: false,
      error: {
        code: 'AUTH_ERROR',
        message: '身份验证失败'
      }
    });
  }
};

export const optionalAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const decoded = AuthController.verifyToken(token);
      if (decoded) {
        req.user = { userId: decoded.userId };
      }
    }

    next();
  } catch (error: any) {
    logger.warn('Optional auth middleware error', { error: error.message });
    next();
  }
};

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
      };
    }
  }
}