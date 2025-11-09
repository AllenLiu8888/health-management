import { AppError } from './AppError';
import { ValidationError } from './ValidationError';
import { NotFoundError } from './NotFoundError';
import { UnauthorizedError } from './UnauthorizedError';
import { ForbiddenError } from './ForbiddenError';
import { ConflictError } from './ConflictError';
import { DatabaseError } from './DatabaseError';

export const createError = {
  validation: (message: string, details?: any[]) =>
    new ValidationError(message, details),

  notFound: (resource: string, identifier?: string) =>
    new NotFoundError(resource, identifier),

  unauthorized: (message?: string) =>
    new UnauthorizedError(message),

  forbidden: (message?: string) =>
    new ForbiddenError(message),

  conflict: (message: string, field?: string) =>
    new ConflictError(message, field),

  database: (message: string, originalError?: Error) =>
    new DatabaseError(message, originalError),

  general: (message: string, statusCode: number = 500, code?: string) =>
    new AppError(message, statusCode, code),
};

// 导出所有错误类
export {
  AppError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  DatabaseError,
};