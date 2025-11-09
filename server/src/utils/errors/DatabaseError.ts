import { AppError } from './AppError';

export class DatabaseError extends AppError {
  constructor(message: string, originalError?: Error) {
    super(`Database operation failed: ${message}`, 500, 'DATABASE_ERROR');

    if (originalError) {
      this.stack = originalError.stack;
    }
  }
}