import morgan from 'morgan';
import { env } from './environment';

// 自定义 token 定义
morgan.token('id', (req: any) => req.id);
morgan.token('user', (req: any) => req.user?.id || 'anonymous');

// 开发环境日志格式
const developmentFormat = ':method :url :status :res[content-length] - :response-time ms';

// 生产环境日志格式
const productionFormat = ':remote-addr - :user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" - :response-time ms';

export const morganOptions = {
  format: env.NODE_ENV === 'production' ? productionFormat : developmentFormat,
  skip: (req: any, res: any) => {
    // 跳过健康检查和静态资源日志
    if (req.url === '/api/v1/health') return true;
    if (req.url.startsWith('/static')) return true;
    return false;
  }
};

// 请求 ID 中间件
export const requestId = (req: any, res: any, next: any) => {
  req.id = Math.random().toString(36).substring(2, 15);
  res.set('X-Request-Id', req.id);
  next();
};