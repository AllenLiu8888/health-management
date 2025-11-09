"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseError = void 0;
const AppError_1 = require("./AppError");
class DatabaseError extends AppError_1.AppError {
    constructor(message, originalError) {
        super(`Database operation failed: ${message}`, 500, 'DATABASE_ERROR');
        if (originalError) {
            this.stack = originalError.stack;
        }
    }
}
exports.DatabaseError = DatabaseError;
