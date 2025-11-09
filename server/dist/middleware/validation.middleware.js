"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateRequest = void 0;
const zod_1 = require("zod");
const logger_1 = require("../utils/logger");
const validateRequest = (schema) => {
    return (req, res, next) => {
        try {
            const validationData = {
                body: req.body,
                query: req.query,
                params: req.params
            };
            const validatedData = schema.parse(validationData);
            req.body = validatedData.body || req.body;
            req.query = validatedData.query || req.query;
            req.params = validatedData.params || req.params;
            next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                const errorMessages = error.issues.map((err) => ({
                    field: err.path.join('.'),
                    message: err.message
                }));
                logger_1.logger.warn('Validation error', { errors: errorMessages, path: req.path });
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
            logger_1.logger.error('Validation middleware error', { error: error.message });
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
exports.validateRequest = validateRequest;
