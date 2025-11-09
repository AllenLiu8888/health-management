import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll, jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../../app';
import { Weight } from '../../models/Weight.model';
import { User } from '../../models/User.model';
import jwt from 'jsonwebtoken';
import { env } from '../../config/environment';

describe('Weight Controller', () => {
  let mongoServer: MongoMemoryServer;
  let testUser: any;
  let authToken: string;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    // 创建测试用户
    testUser = await User.create({
      username: 'testuser',
      email: 'test@example.com',
      password: 'Test123!@#',
      profile: {
        gender: 'male',
        birthDate: new Date('1990-01-01'),
        height: 175,
        targetWeight: 70
      }
    });

    // 生成认证令牌
    authToken = jwt.sign(
      { userId: testUser._id.toString() },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );
  });

  afterEach(async () => {
    // 清理测试数据
    await Weight.deleteMany({});
    await User.deleteMany({});
  });

  describe('POST /api/v1/health/weight', () => {
    it('应该创建新的体重记录', async () => {
      const weightData = {
        weight: 70.5,
        bodyFatPercentage: 15,
        muscleMass: 55,
        notes: '测试体重记录'
      };

      const response = await request(app)
        .post('/api/v1/health/weight')
        .set('Authorization', `Bearer ${authToken}`)
        .send(weightData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.weight).toBe(70.5);
      expect(response.body.data.bmi).toBeDefined();
      expect(response.body.message).toBe('体重记录保存成功');
    });

    it('应该验证体重范围', async () => {
      const invalidWeightData = {
        weight: 25, // 超出最小范围
      };

      const response = await request(app)
        .post('/api/v1/health/weight')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidWeightData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('应该需要认证', async () => {
      const weightData = { weight: 70.5 };

      await request(app)
        .post('/api/v1/health/weight')
        .send(weightData)
        .expect(401);
    });
  });

  describe('GET /api/v1/health/weight', () => {
    beforeEach(async () => {
      // 创建测试数据
      const today = new Date();
      const yesterday = new Date(Date.now() - 86400000);

      await Weight.create([
        {
          userId: testUser._id,
          weight: 70,
          date: yesterday,
          notes: '昨天的记录'
        },
        {
          userId: testUser._id,
          weight: 71,
          date: today,
          notes: '今天的记录'
        }
      ]);
    });

    it('应该获取用户体重记录列表', async () => {
      const response = await request(app)
        .get('/api/v1/health/weight')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.pagination.total).toBe(2);
    });

    it('应该支持分页查询', async () => {
      const response = await request(app)
        .get('/api/v1/health/weight?limit=1&sort=desc')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].weight).toBe(71); // 最新的记录
    });

    it('应该支持日期范围查询', async () => {
      const yesterday = new Date(Date.now() - 86400000);
      const today = new Date();

      const response = await request(app)
        .get(`/api/v1/health/weight?startDate=${yesterday.toISOString()}&endDate=${today.toISOString()}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/v1/health/weight/latest', () => {
    it('应该获取最新体重记录', async () => {
      await Weight.create({
        userId: testUser._id,
        weight: 72.5,
        date: new Date(),
        notes: '最新记录'
      });

      const response = await request(app)
        .get('/api/v1/health/weight/latest')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.weight).toBe(72.5);
      expect(response.body.data.notes).toBe('最新记录');
    });

    it('应该处理无记录情况', async () => {
      const response = await request(app)
        .get('/api/v1/health/weight/latest')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('WEIGHT_NOT_FOUND');
    });
  });

  describe('PUT /api/v1/health/weight/:id', () => {
    let weightId: string;

    beforeEach(async () => {
      const weight = await Weight.create({
        userId: testUser._id,
        weight: 70,
        date: new Date(),
        notes: '原始记录'
      });
      weightId = weight._id.toString();
    });

    it('应该更新体重记录', async () => {
      const updateData = {
        weight: 72,
        notes: '更新后的记录'
      };

      const response = await request(app)
        .put(`/api/v1/health/weight/${weightId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.weight).toBe(72);
      expect(response.body.data.notes).toBe('更新后的记录');
    });

    it('应该验证记录所有权', async () => {
      // 创建另一个用户
      const otherUser = await User.create({
        username: 'other',
        email: 'other@example.com',
        password: 'Test123!@#',
        profile: { gender: 'female', birthDate: new Date('1995-01-01'), height: 165 }
      });

      const otherToken = jwt.sign(
        { userId: otherUser._id.toString() },
        env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .put(`/api/v1/health/weight/${weightId}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ weight: 75 })
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('DELETE /api/v1/health/weight/:id', () => {
    let weightId: string;

    beforeEach(async () => {
      const weight = await Weight.create({
        userId: testUser._id,
        weight: 70,
        date: new Date(),
        notes: '待删除记录'
      });
      weightId = weight._id.toString();
    });

    it('应该删除体重记录', async () => {
      const response = await request(app)
        .delete(`/api/v1/health/weight/${weightId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);

      // 验证记录已被删除
      const deletedWeight = await Weight.findById(weightId);
      expect(deletedWeight).toBeNull();
    });

    it('应该处理不存在的记录', async () => {
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      const response = await request(app)
        .delete(`/api/v1/health/weight/${nonExistentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/health/weight/stats', () => {
    beforeEach(async () => {
      // 创建统计测试数据
      const dates = [
        new Date(Date.now() - 7 * 86400000), // 7天前
        new Date(Date.now() - 3 * 86400000), // 3天前
        new Date(Date.now() - 1 * 86400000), // 1天前
        new Date() // 今天
      ];

      const weights = [68, 69, 70, 71];

      for (let i = 0; i < dates.length; i++) {
        await Weight.create({
          userId: testUser._id,
          weight: weights[i],
          date: dates[i]
        });
      }
    });

    it('应该获取体重统计信息', async () => {
      const response = await request(app)
        .get('/api/v1/health/weight/stats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.overview).toBeDefined();
      expect(response.body.data.trend).toBeDefined();
      expect(response.body.data.distribution).toBeDefined();
    });

    it('应该支持自定义时间范围', async () => {
      const response = await request(app)
        .get('/api/v1/health/weight/stats?days=7')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.overview.count).toBeGreaterThan(0);
    });
  });

  describe('缓存测试', () => {
    it('应该缓存最新体重记录', async () => {
      await Weight.create({
        userId: testUser._id,
        weight: 75,
        date: new Date()
      });

      // 第一次请求
      const response1 = await request(app)
        .get('/api/v1/health/weight/latest')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // 第二次请求（应该从缓存获取）
      const response2 = await request(app)
        .get('/api/v1/health/weight/latest')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response1.body.data.weight).toBe(response2.body.data.weight);
    });
  });

  describe('性能测试', () => {
    it('应该在合理时间内响应大量数据查询', async () => {
      // 创建大量测试数据
      const weights = [];
      for (let i = 0; i < 100; i++) {
        weights.push({
          userId: testUser._id,
          weight: 70 + Math.random() * 10,
          date: new Date(Date.now() - i * 86400000)
        });
      }
      await Weight.insertMany(weights);

      const startTime = Date.now();
      const response = await request(app)
        .get('/api/v1/health/weight?limit=50')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const responseTime = Date.now() - startTime;

      expect(response.body.success).toBe(true);
      expect(responseTime).toBeLessThan(1000); // 应该在1秒内完成
    });
  });
});