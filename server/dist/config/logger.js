"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestId = exports.morganOptions = void 0;
const morgan_1 = __importDefault(require("morgan"));
const environment_1 = require("./environment");
// 自定义 token 定义
morgan_1.default.token('id', (req) => req.id);
morgan_1.default.token('user', (req) => req.user?.id || 'anonymous');
// 开发环境日志格式
const developmentFormat = ':method :url :status :res[content-length] - :response-time ms';
// 生产环境日志格式
const productionFormat = ':remote-addr - :user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" - :response-time ms';
exports.morganOptions = {
    format: environment_1.env.NODE_ENV === 'production' ? productionFormat : developmentFormat,
    skip: (req, res) => {
        // 跳过健康检查和静态资源日志
        if (req.url === '/api/v1/health')
            return true;
        if (req.url.startsWith('/static'))
            return true;
        return false;
    }
};
// 请求 ID 中间件
const requestId = (req, res, next) => {
    req.id = Math.random().toString(36).substring(2, 15);
    res.set('X-Request-Id', req.id);
    next();
};
exports.requestId = requestId;
