import helmet, { HelmetOptions } from 'helmet';
import rateLimit from 'express-rate-limit';
import slowDown from 'express-slow-down';
import hpp from 'hpp';
import { env } from './environment';

// Helmet 安全头配置
export const helmetOptions: HelmetOptions = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", env.CLIENT_URL],
    },
  },
  crossOriginEmbedderPolicy: false, // 为了兼容性暂时禁用
};

// 通用速率限制
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: env.NODE_ENV === 'production' ? 100 : 1000, // 生产环境更严格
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
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: env.NODE_ENV === 'production' ? 5 : 50,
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
export const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000, // 15分钟
  delayAfter: 10, // 10个请求后开始延迟
  delayMs: () => 500, // 每次增加500ms延迟
  maxDelayMs: 2000, // 最大延迟2秒
});

// HPP 防护配置
export const hppOptions = {
  whitelist: ['sort', 'fields'] // 允许的重复参数
};