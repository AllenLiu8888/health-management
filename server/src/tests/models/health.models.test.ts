import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from '@jest/globals';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Weight } from '../../models/Weight.model';
import { Measurement } from '../../models/Measurement.model';
import { Training } from '../../models/Training.model';
import { Sleep } from '../../models/Sleep.model';
import { User } from '../../models/User.model';

describe('Health Models', () => {
  let mongoServer: MongoMemoryServer;
  let testUser: any;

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
  });

  afterEach(async () => {
    // 清理所有测试数据
    await Weight.deleteMany({});
    await Measurement.deleteMany({});
    await Training.deleteMany({});
    await Sleep.deleteMany({});
    await User.deleteMany({});
  });

  describe('Weight Model', () => {
    it('应该创建有效的体重记录', async () => {
      const weightData = {
        userId: testUser._id,
        weight: 70.5,
        bodyFatPercentage: 15.2,
        muscleMass: 55.8,
        notes: '早晨空腹体重'
      };

      const weight = await Weight.create(weightData);

      expect(weight.weight).toBe(70.5);
      expect(weight.bodyFatPercentage).toBe(15.2);
      expect(weight.muscleMass).toBe(55.8);
      expect(weight.notes).toBe('早晨空腹体重');
      expect(weight.bmi).toBeCloseTo(23.0, 1); // 70.5 / (1.75^2)
      expect(weight.userId.toString()).toBe(testUser._id.toString());
    });

    it('应该验证体重范围', async () => {
      const invalidWeight = {
        userId: testUser._id,
        weight: 20 // 低于最小值30
      };

      await expect(Weight.create(invalidWeight)).rejects.toThrow();
    });

    it('应该自动计算BMI', async () => {
      const weight = await Weight.create({
        userId: testUser._id,
        weight: 70
      });

      expect(weight.bmi).toBeCloseTo(22.9, 1);
    });

    it('应该获取用户体重记录', async () => {
      await Weight.create([
        { userId: testUser._id, weight: 70, date: new Date('2023-01-01') },
        { userId: testUser._id, weight: 72, date: new Date('2023-01-02') }
      ]);

      const records = await Weight.findByUserId(testUser._id.toString());
      expect(records).toHaveLength(2);
    });

    it('应该获取体重统计', async () => {
      const today = new Date();
      const yesterday = new Date(Date.now() - 86400000);

      await Weight.create([
        { userId: testUser._id, weight: 72, date: yesterday },
        { userId: testUser._id, weight: 70, date: today }
      ]);

      const stats = await Weight.getStats(testUser._id);
      expect(stats.average).toBe(71);
      expect(stats.min).toBe(70);
      expect(stats.max).toBe(72);
      expect(stats.count).toBe(2);
    });

    it('应该强制执行每日一条记录的约束', async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      await Weight.create({
        userId: testUser._id,
        weight: 70,
        date: today
      });

      // 尝试创建同一天的另一条记录
      await expect(Weight.create({
        userId: testUser._id,
        weight: 72,
        date: today
      })).rejects.toThrow();
    });
  });

  describe('Measurement Model', () => {
    it('应该创建有效的围度记录', async () => {
      const measurementData = {
        userId: testUser._id,
        measurements: {
          chest: 100,
          waist: 85,
          hip: 95,
          thigh: 60,
          arm: 35,
          neck: 38
        },
        notes: '训练后测量'
      };

      const measurement = await Measurement.create(measurementData);

      expect(measurement.measurements.chest).toBe(100);
      expect(measurement.measurements.waist).toBe(85);
      expect(measurement.measurements.hip).toBe(95);
      expect((measurement as any).waistHipRatio).toBeCloseTo(0.895, 3);
    });

    it('应该要求至少一个围度数据', async () => {
      const invalidMeasurement = {
        userId: testUser._id,
        measurements: {}
      };

      await expect(Measurement.create(invalidMeasurement)).rejects.toThrow();
    });

    it('应该计算腰臀比', async () => {
      const measurement = await Measurement.create({
        userId: testUser._id,
        measurements: {
          waist: 80,
          hip: 100
        }
      });

      expect((measurement as any).getWaistHipRatio()).toBeCloseTo(0.8, 3);
    });

    it('应该获取围度变化统计', async () => {
      await Measurement.create([
        {
          userId: testUser._id,
          measurements: { waist: 90 },
          date: new Date(Date.now() - 30 * 86400000)
        },
        {
          userId: testUser._id,
          measurements: { waist: 85 },
          date: new Date()
        }
      ]);

      const changeStats = await Measurement.getChangeStats(testUser._id.toString());
      expect(changeStats).toBeTruthy();
      expect(changeStats.changes.waist.change).toBe(-5);
      expect(changeStats.changes.waist.trend).toBe('decrease');
    });
  });

  describe('Training Model', () => {
    it('应该创建有效的训练记录', async () => {
      const trainingData = {
        userId: testUser._id,
        type: 'strength' as const,
        name: '上肢力量训练',
        duration: 60,
        intensity: 'high' as const,
        exercises: [
          {
            name: '卧推',
            sets: 3,
            reps: 10,
            weight: 60
          },
          {
            name: '引体向上',
            sets: 3,
            reps: 8
          }
        ],
        notes: '状态良好'
      };

      const training = await Training.create(trainingData);

      expect(training.type).toBe('strength');
      expect(training.name).toBe('上肢力量训练');
      expect(training.duration).toBe(60);
      expect(training.intensity).toBe('high');
      expect(training.exercises).toHaveLength(2);
      expect(training.calories).toBeGreaterThan(0); // 自动计算
    });

    it('应该自动计算卡路里', async () => {
      const training = await Training.create({
        userId: testUser._id,
        type: 'cardio',
        name: '跑步',
        duration: 30,
        intensity: 'medium'
      });

      // 基于公式：cardio (8) * duration (30) * medium (1.0)
      expect(training.calories).toBe(240);
    });

    it('应该计算强度评分', async () => {
      const training = await Training.create({
        userId: testUser._id,
        type: 'strength',
        name: '力量训练',
        duration: 60,
        intensity: 'high',
        exercises: [
          { name: '深蹲', sets: 3, reps: 10 },
          { name: '硬拉', sets: 3, reps: 8 }
        ]
      });

      const score = (training as any).getIntensityScore();
      expect(score).toBeGreaterThan(70);
    });

    it('应该获取训练统计', async () => {
      await Training.create([
        {
          userId: testUser._id,
          type: 'cardio',
          name: '跑步',
          duration: 30,
          intensity: 'medium',
          calories: 240
        },
        {
          userId: testUser._id,
          type: 'strength',
          name: '力量训练',
          duration: 45,
          intensity: 'high',
          calories: 200
        }
      ]);

      const stats = await Training.getStats(testUser._id.toString());
      expect(stats.totalSessions).toBe(2);
      expect(stats.totalDuration).toBe(75);
      expect(stats.totalCalories).toBe(440);
      expect(stats.typeBreakdown).toHaveProperty('cardio');
      expect(stats.typeBreakdown).toHaveProperty('strength');
    });

    it('应该验证训练类型枚举', async () => {
      const invalidTraining = {
        userId: testUser._id,
        type: 'invalid' as any,
        name: '无效训练',
        duration: 30,
        intensity: 'medium'
      };

      await expect(Training.create(invalidTraining)).rejects.toThrow();
    });
  });

  describe('Sleep Model', () => {
    it('应该创建有效的睡眠记录', async () => {
      const yesterday = new Date(Date.now() - 86400000);
      const bedTime = new Date(yesterday);
      bedTime.setHours(22, 30, 0, 0);

      const wakeTime = new Date(yesterday);
      wakeTime.setHours(23, 30, 0, 0);
      wakeTime.setDate(wakeTime.getDate() + 1);

      const sleepData = {
        userId: testUser._id,
        bedTime,
        wakeTime,
        quality: 'good' as const,
        mood: 'good' as const,
        notes: '睡眠质量不错'
      };

      const sleep = await Sleep.create(sleepData);

      expect(sleep.bedTime).toEqual(bedTime);
      expect(sleep.wakeTime).toEqual(wakeTime);
      expect(sleep.quality).toBe('good');
      expect(sleep.mood).toBe('good');
      expect(sleep.duration).toBe(510); // 8.5小时 = 510分钟
    });

    it('应该自动计算睡眠时长', async () => {
      const yesterday = new Date(Date.now() - 86400000);
      const bedTime = new Date(yesterday);
      bedTime.setHours(23, 0, 0, 0);

      const wakeTime = new Date(yesterday);
      wakeTime.setHours(7, 0, 0, 0);
      wakeTime.setDate(wakeTime.getDate() + 1);

      const sleep = await Sleep.create({
        userId: testUser._id,
        bedTime,
        wakeTime,
        quality: 'good',
        mood: 'good'
      });

      expect(sleep.duration).toBe(480); // 8小时 = 480分钟
    });

    it('应该计算睡眠效率评分', async () => {
      const sleep = await Sleep.create({
        userId: testUser._id,
        bedTime: new Date('2023-01-01T22:00:00Z'),
        wakeTime: new Date('2023-01-02T07:00:00Z'),
        quality: 'excellent',
        mood: 'great'
      });

      const score = (sleep as any).getSleepEfficiencyScore();
      expect(score).toBeGreaterThan(80);
    });

    it('应该获取睡眠统计', async () => {
      const day1 = new Date(Date.now() - 2 * 86400000);
      const day2 = new Date(Date.now() - 86400000);

      const bed1 = new Date(day1);
      bed1.setHours(22, 0, 0, 0);
      const wake1 = new Date(day1);
      wake1.setDate(wake1.getDate() + 1);
      wake1.setHours(7, 0, 0, 0);

      const bed2 = new Date(day2);
      bed2.setHours(23, 0, 0, 0);
      const wake2 = new Date(day2);
      wake2.setDate(wake2.getDate() + 1);
      wake2.setHours(7, 30, 0, 0);

      await Sleep.create([
        {
          userId: testUser._id,
          bedTime: bed1,
          wakeTime: wake1,
          quality: 'good',
          mood: 'good',
          date: day1
        },
        {
          userId: testUser._id,
          bedTime: bed2,
          wakeTime: wake2,
          quality: 'excellent',
          mood: 'great',
          date: day2
        }
      ]);

      const stats = await Sleep.getStats(testUser._id.toString());
      expect(stats.totalRecords).toBe(2);
      expect(stats.avgDuration).toBe(525);
      expect(stats.qualityDistribution).toHaveProperty('good');
      expect(stats.qualityDistribution).toHaveProperty('excellent');
    });

    it('应该验证起床时间在上床时间之后', async () => {
      const bedTime = new Date();
      bedTime.setHours(23, 0, 0, 0);

      const invalidWakeTime = new Date();
      invalidWakeTime.setHours(22, 0, 0, 0); // 早于上床时间

      const invalidSleep = {
        userId: testUser._id,
        bedTime,
        wakeTime: invalidWakeTime,
        quality: 'good' as const,
        mood: 'good' as const
      };

      await expect(Sleep.create(invalidSleep)).rejects.toThrow();
    });

    it('应该强制执行每日一条记录的约束', async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      await Sleep.create({
        userId: testUser._id,
        bedTime: new Date('2023-01-01T22:00:00Z'),
        wakeTime: new Date('2023-01-02T07:00:00Z'),
        quality: 'good',
        mood: 'good',
        date: today
      });

      // 尝试创建同一天的另一条记录
      await expect(Sleep.create({
        userId: testUser._id,
        bedTime: new Date('2023-01-01T23:00:00Z'),
        wakeTime: new Date('2023-01-02T08:00:00Z'),
        quality: 'excellent',
        mood: 'great',
        date: today
      })).rejects.toThrow();
    });

    it('应该检查睡眠规律性', async () => {
      const sleep = await Sleep.create({
        userId: testUser._id,
        bedTime: new Date('2023-01-01T22:30:00Z'),
        wakeTime: new Date('2023-01-02T07:00:00Z'),
        quality: 'good',
        mood: 'good'
      });

      const regularity = (sleep as any).checkSleepRegularity();
      expect(regularity).toHaveProperty('bedTimeRegular');
      expect(regularity).toHaveProperty('wakeTimeRegular');
      expect(regularity).toHaveProperty('overall');
    });
  });

  describe('通用功能测试', () => {
    it('所有模型应该具有正确的虚拟字段', async () => {
      const weight = await Weight.create({
        userId: testUser._id,
        weight: 70
      });

      const measurement = await Measurement.create({
        userId: testUser._id,
        measurements: { waist: 80, hip: 100 }
      });

      const training = await Training.create({
        userId: testUser._id,
        type: 'cardio',
        name: '跑步',
        duration: 30,
        intensity: 'medium'
      });

      const sleep = await Sleep.create({
        userId: testUser._id,
        bedTime: new Date('2023-01-01T22:00:00Z'),
        wakeTime: new Date('2023-01-02T07:00:00Z'),
        quality: 'good',
        mood: 'good'
      });

      // 测试虚拟字段
      expect((weight as any).bmiStatus).toBeTruthy();
      expect((measurement as any).waistHipRatio).toBeTruthy();
      expect((training as any).intensityScore).toBeGreaterThan(0);
      expect((sleep as any).sleepGrade).toBeTruthy();
    });

    it('所有模型应该正确处理JSON转换', async () => {
      const weight = await Weight.create({
        userId: testUser._id,
        weight: 70
      });

      const json = weight.toJSON();
      expect(json).toHaveProperty('id');
      expect(json).not.toHaveProperty('_id');
      expect(json).not.toHaveProperty('__v');
    });

    it('所有模型应该有正确的索引', async () => {
      // 验证索引存在
      const weightIndexes = await Weight.collection.getIndexes();
      const measurementIndexes = await Measurement.collection.getIndexes();
      const trainingIndexes = await Training.collection.getIndexes();
      const sleepIndexes = await Sleep.collection.getIndexes();

      expect(Object.keys(weightIndexes)).toContain('user_date_unique');
      expect(Object.keys(measurementIndexes)).toContain('user_date_unique');
      expect(Object.keys(sleepIndexes)).toContain('user_date_unique');
      expect(Object.keys(trainingIndexes).some(key => key.includes('userId'))).toBe(true);
    });
  });
});