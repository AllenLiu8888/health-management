"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.corsOptions = void 0;
const environment_1 = require("./environment");
const allowedOrigins = [
    environment_1.env.CLIENT_URL,
    'http://localhost:5173', // Vite dev server
    'http://localhost:3000', // 备用开发端口
];
if (environment_1.env.NODE_ENV === 'development') {
    allowedOrigins.push('http://localhost:*'); // 开发环境允许所有本地端口
}
exports.corsOptions = {
    origin: (origin, callback) => {
        // 允许没有 origin 的请求 (例如移动端应用)
        if (!origin)
            return callback(null, true);
        // 检查是否在允许列表中
        if (allowedOrigins.some(allowed => {
            if (allowed.includes('*')) {
                return origin.startsWith('http://localhost:');
            }
            return allowed === origin;
        })) {
            return callback(null, true);
        }
        console.warn(`CORS blocked request from origin: ${origin}`);
        callback(new Error('CORS policy violation'));
    },
    credentials: true, // 允许携带认证信息
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
        'Origin',
        'X-Requested-With',
        'Content-Type',
        'Accept',
        'Authorization',
        'Cache-Control',
    ],
    exposedHeaders: ['X-RateLimit-*'], // 暴露速率限制头
    maxAge: 86400, // 24小时预检缓存
};
