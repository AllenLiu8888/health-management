"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendError = exports.sendSuccess = void 0;
const sendSuccess = (res, data, statusCode = 200, meta) => {
    const response = {
        success: true,
        data,
        meta: {
            timestamp: new Date().toISOString(),
            ...(meta && meta),
        },
    };
    return res.status(statusCode).json(response);
};
exports.sendSuccess = sendSuccess;
const sendError = (res, message, statusCode = 500, code = 'INTERNAL_ERROR', details) => {
    const response = {
        success: false,
        error: {
            message,
            code,
            ...(details && { details }),
        },
        meta: {
            timestamp: new Date().toISOString(),
        },
    };
    return res.status(statusCode).json(response);
};
exports.sendError = sendError;
