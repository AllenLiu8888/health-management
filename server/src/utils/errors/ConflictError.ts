import { AppError } from './AppError';

export class ConflictError extends AppError {
  constructor(message: string, conflictField?: string) {
    super(message, 409, 'CONFLICT');
    if (conflictField) {
      (this as any).path = conflictField;
    }
  }
}