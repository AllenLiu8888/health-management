"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.optionalAuth = exports.authenticateToken = void 0;
const auth_controller_1 = require("../controllers/auth.controller");
const logger_1 = require("../utils/logger");
const authenticateToken = (req, res, next) => {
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
        const decoded = auth_controller_1.AuthController.verifyToken(token);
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
    }
    catch (error) {
        logger_1.logger.error('Authentication middleware error', { error: error.message });
        res.status(500).json({
            success: false,
            error: {
                code: 'AUTH_ERROR',
                message: '身份验证失败'
            }
        });
    }
};
exports.authenticateToken = authenticateToken;
const optionalAuth = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        const token = authHeader && authHeader.split(' ')[1];
        if (token) {
            const decoded = auth_controller_1.AuthController.verifyToken(token);
            if (decoded) {
                req.user = { userId: decoded.userId };
            }
        }
        next();
    }
    catch (error) {
        logger_1.logger.warn('Optional auth middleware error', { error: error.message });
        next();
    }
};
exports.optionalAuth = optionalAuth;
