"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hppOptions = exports.speedLimiter = exports.authLimiter = exports.generalLimiter = exports.helmetOptions = void 0;
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const express_slow_down_1 = __importDefault(require("express-slow-down"));
const environment_1 = require("./environment");
// Helmet 安全头配置
exports.helmetOptions = {
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:", "https:"],
            scriptSrc: ["'self'"],
            connectSrc: ["'self'", environment_1.env.CLIENT_URL],
        },
    },
    crossOriginEmbedderPolicy: false, // 为了兼容性暂时禁用
};
// 通用速率限制
exports.generalLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15分钟
    max: environment_1.env.NODE_ENV === 'production' ? 100 : 1000, // 生产环境更严格
    message: {
        error: {
            message: 'Too many requests from this IP, please try again later',
            code: 'RATE_LIMIT_EXCEEDED'
        }
    },
    standardHeaders: true,
    legacyHeaders: false,
    // 跳过成功的请求计数
    skipSuccessfulRequests: true,
});
// 认证相关API的严格限制
exports.authLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15分钟
    max: environment_1.env.NODE_ENV === 'production' ? 5 : 50,
    message: {
        error: {
            message: 'Too many authentication attempts, please try again later',
            code: 'AUTH_RATE_LIMIT_EXCEEDED'
        }
    },
    standardHeaders: true,
    legacyHeaders: false,
});
// 慢速化攻击防护
exports.speedLimiter = (0, express_slow_down_1.default)({
    windowMs: 15 * 60 * 1000, // 15分钟
    delayAfter: 10, // 10个请求后开始延迟
    delayMs: () => 500, // 每次增加500ms延迟
    maxDelayMs: 2000, // 最大延迟2秒
});
// HPP 防护配置
exports.hppOptions = {
    whitelist: ['sort', 'fields'] // 允许的重复参数
};
