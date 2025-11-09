import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { logger } from '../utils/logger';

export const validateRequest = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const validationData = {
        body: req.body,
        query: req.query,
        params: req.params
      };

      // 安全记录日志：req.body 可能为 undefined（如 GET 请求）
      const maskedBody =
        req.body && typeof req.body === 'object'
          ? { ...(req.body as any), password: (req.body as any)?.password ? '***' : undefined }
          : undefined;

      logger.debug('Validation input', { path: req.path, body: maskedBody });

      const validatedData = schema.parse(validationData) as any;

      // Only update body, don't try to set query/params (they are read-only)
      req.body = validatedData.body || req.body;

      logger.debug('Validation passed', { path: req.path });

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errorMessages = error.issues.map((err: any) => ({
          field: err.path.join('.'),
          message: err.message
        }));

        logger.warn('Validation error', { errors: errorMessages, path: req.path });

        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: '请求数据验证失败',
            details: errorMessages
          }
        });
        return;
      }

      logger.error('Validation middleware error', { error: (error as Error).message });
      res.status(500).json({
        success: false,
        error: {
          code: 'VALIDATION_MIDDLEWARE_ERROR',
          message: '验证中间件错误'
        }
      });
    }
  };
};