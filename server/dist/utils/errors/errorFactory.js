"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseError = exports.ConflictError = exports.ForbiddenError = exports.UnauthorizedError = exports.NotFoundError = exports.ValidationError = exports.AppError = exports.createError = void 0;
const AppError_1 = require("./AppError");
Object.defineProperty(exports, "AppError", { enumerable: true, get: function () { return AppError_1.AppError; } });
const ValidationError_1 = require("./ValidationError");
Object.defineProperty(exports, "ValidationError", { enumerable: true, get: function () { return ValidationError_1.ValidationError; } });
const NotFoundError_1 = require("./NotFoundError");
Object.defineProperty(exports, "NotFoundError", { enumerable: true, get: function () { return NotFoundError_1.NotFoundError; } });
const UnauthorizedError_1 = require("./UnauthorizedError");
Object.defineProperty(exports, "UnauthorizedError", { enumerable: true, get: function () { return UnauthorizedError_1.UnauthorizedError; } });
const ForbiddenError_1 = require("./ForbiddenError");
Object.defineProperty(exports, "ForbiddenError", { enumerable: true, get: function () { return ForbiddenError_1.ForbiddenError; } });
const ConflictError_1 = require("./ConflictError");
Object.defineProperty(exports, "ConflictError", { enumerable: true, get: function () { return ConflictError_1.ConflictError; } });
const DatabaseError_1 = require("./DatabaseError");
Object.defineProperty(exports, "DatabaseError", { enumerable: true, get: function () { return DatabaseError_1.DatabaseError; } });
exports.createError = {
    validation: (message, details) => new ValidationError_1.ValidationError(message, details),
    notFound: (resource, identifier) => new NotFoundError_1.NotFoundError(resource, identifier),
    unauthorized: (message) => new UnauthorizedError_1.UnauthorizedError(message),
    forbidden: (message) => new ForbiddenError_1.ForbiddenError(message),
    conflict: (message, field) => new ConflictError_1.ConflictError(message, field),
    database: (message, originalError) => new DatabaseError_1.DatabaseError(message, originalError),
    general: (message, statusCode = 500, code) => new AppError_1.AppError(message, statusCode, code),
};
