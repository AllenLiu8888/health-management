"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConflictError = void 0;
const AppError_1 = require("./AppError");
class ConflictError extends AppError_1.AppError {
    constructor(message, conflictField) {
        super(message, 409, 'CONFLICT');
        if (conflictField) {
            this.path = conflictField;
        }
    }
}
exports.ConflictError = ConflictError;
