import { beforeAll, afterAll } from '@jest/globals';

// 全局测试设置
beforeAll(() => {
  // 设置测试环境变量
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test_jwt_secret';
  process.env.MONGODB_URI = 'mongodb://localhost:27017/test';
  process.env.PORT = '3000';
  process.env.CORS_ORIGIN = 'http://localhost:5173';
  process.env.BCRYPT_ROUNDS = '10';
  process.env.RATE_LIMIT_MAX = '100';
  process.env.RATE_LIMIT_WINDOW = '15';
});

afterAll(() => {
  // 清理工作
});