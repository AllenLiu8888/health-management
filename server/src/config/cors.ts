import cors, { CorsOptions } from 'cors';
import { env } from './environment';

const allowedOrigins = [
  env.CLIENT_URL,
  'http://localhost:5173', // Vite dev server
  'http://localhost:3000', // 备用开发端口
];

if (env.NODE_ENV === 'development') {
  allowedOrigins.push('http://localhost:*'); // 开发环境允许所有本地端口
}

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // 允许没有 origin 的请求 (例如移动端应用)
    if (!origin) return callback(null, true);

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
  // 反射请求头最稳妥，这里统一放开，避免大小写差异引发的预检失败
  allowedHeaders: '*',
  exposedHeaders: ['X-RateLimit-*'], // 暴露速率限制头
  maxAge: 86400, // 24小时预检缓存
};