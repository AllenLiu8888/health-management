import { describe, it, expect } from '@jest/globals';
import { createWeightSchema, createMeasurementSchema, createTrainingSchema, createSleepSchema } from '../../validators/health.validators';

describe('Health Validators', () => {
  describe('Weight Validator', () => {
    const weightSchema = createWeightSchema();

    it('应该验证有效的体重数据', () => {
      const validData = {
        weight: 70.5,
        bodyFatPercentage: 15.2,
        muscleMass: 55.0,
        notes: '正常体重记录'
      };

      const result = weightSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('应该拒绝无效的体重值', () => {
      const invalidData = {
        weight: 25, // 小于最小值30
      };

      const result = weightSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('体重必须在30-300kg之间');
      }
    });

    it('应该拒绝过高的体重值', () => {
      const invalidData = {
        weight: 350, // 大于最大值300
      };

      const result = weightSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('应该验证体脂率范围', () => {
      const invalidData = {
        weight: 70,
        bodyFatPercentage: 60, // 超过最大值50
      };

      const result = weightSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('应该验证肌肉量范围', () => {
      const invalidData = {
        weight: 70,
        muscleMass: 5, // 小于最小值10
      };

      const result = weightSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('应该限制备注长度', () => {
      const invalidData = {
        weight: 70,
        notes: 'a'.repeat(501), // 超过500字符
      };

      const result = weightSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('应该允许可选字段为空', () => {
      const validData = {
        weight: 70
        // 其他字段都是可选的
      };

      const result = weightSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });
  });

  describe('Measurement Validator', () => {
    const measurementSchema = createMeasurementSchema();

    it('应该验证有效的围度数据', () => {
      const validData = {
        measurements: {
          chest: 95,
          waist: 80,
          hip: 90,
          thigh: 55,
          arm: 35,
          neck: 38
        },
        notes: '月度围度测量'
      };

      const result = measurementSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('应该要求至少一个围度数据', () => {
      const invalidData = {
        measurements: {}, // 空的围度数据
        notes: '空的测量'
      };

      const result = measurementSchema.safeParse(validData);
      expect(result.success).toBe(false);
    });

    it('应该验证围度数值范围', () => {
      const invalidData = {
        measurements: {
          waist: 200 // 超过最大值150
        }
      };

      const result = measurementSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('应该验证最小围度值', () => {
      const invalidData = {
        measurements: {
          waist: 5 // 小于最小值20
        }
      };

      const result = measurementSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('应该允许部分围度数据', () => {
      const validData = {
        measurements: {
          waist: 80,
          hip: 90
          // 其他围度是可选的
        }
      };

      const result = measurementSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });
  });

  describe('Training Validator', () => {
    const trainingSchema = createTrainingSchema();

    it('应该验证有效的训练数据', () => {
      const validData = {
        type: 'strength',
        name: '胸肌训练',
        duration: 60,
        calories: 350,
        intensity: 'high',
        exercises: [
          {
            name: '卧推',
            sets: 4,
            reps: 12,
            weight: 80
          },
          {
            name: '飞鸟',
            sets: 3,
            reps: 15,
            weight: 25
          }
        ],
        notes: '训练状态良好'
      };

      const result = trainingSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('应该验证训练类型枚举', () => {
      const invalidData = {
        type: 'invalid_type', // 无效的训练类型
        name: '无效训练',
        duration: 30,
        intensity: 'medium'
      };

      const result = trainingSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('应该验证强度等级枚举', () => {
      const invalidData = {
        type: 'cardio',
        name: '跑步',
        duration: 30,
        intensity: 'invalid_intensity' // 无效的强度等级
      };

      const result = trainingSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('应该验证训练时长范围', () => {
      const invalidData = {
        type: 'cardio',
        name: '跑步',
        duration: 0, // 无效的时长
        intensity: 'medium'
      };

      const result = trainingSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('应该验证运动项目数据', () => {
      const validData = {
        type: 'cardio',
        name: '跑步',
        duration: 30,
        intensity: 'medium',
        exercises: [
          {
            name: '慢跑',
            distance: 5.0,
            time: 1800 // 30分钟
          }
        ]
      };

      const result = trainingSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('应该允许可选的运动项目字段', () => {
      const validData = {
        type: 'flexibility',
        name: '瑜伽',
        duration: 45,
        intensity: 'low',
        exercises: [
          {
            name: '拜日式'
            // sets, reps, weight, distance, time 都是可选的
          }
        ]
      };

      const result = trainingSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });
  });

  describe('Sleep Validator', () => {
    const sleepSchema = createSleepSchema();

    it('应该验证有效的睡眠数据', () => {
      const bedTime = new Date('2024-01-01T22:30:00');
      const sleepTime = new Date('2024-01-01T23:00:00');
      const wakeTime = new Date('2024-01-02T07:00:00');

      const validData = {
        bedTime: bedTime.toISOString(),
        sleepTime: sleepTime.toISOString(),
        wakeTime: wakeTime.toISOString(),
        quality: 'good',
        mood: 'great',
        notes: '睡眠质量不错'
      };

      const result = sleepSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('应该验证睡眠质量枚举', () => {
      const invalidData = {
        bedTime: new Date().toISOString(),
        wakeTime: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
        quality: 'invalid_quality', // 无效的睡眠质量
        mood: 'good'
      };

      const result = sleepSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('应该验证心情枚举', () => {
      const invalidData = {
        bedTime: new Date().toISOString(),
        wakeTime: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
        quality: 'good',
        mood: 'invalid_mood' // 无效的心情
      };

      const result = sleepSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('应该验证时间格式', () => {
      const invalidData = {
        bedTime: 'invalid-date', // 无效的日期格式
        wakeTime: new Date().toISOString(),
        quality: 'good',
        mood: 'good'
      };

      const result = sleepSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('应该允许可选的入睡时间', () => {
      const validData = {
        bedTime: new Date().toISOString(),
        wakeTime: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
        quality: 'good',
        mood: 'good'
        // sleepTime 是可选的
      };

      const result = sleepSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });
  });

  describe('通用验证功能', () => {
    it('应该正确处理日期验证', () => {
      const weightSchema = createWeightSchema();

      const validData = {
        weight: 70,
        date: new Date().toISOString()
      };

      const result = weightSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('应该拒绝未来日期', () => {
      const weightSchema = createWeightSchema();

      const futureDate = new Date(Date.now() + 86400000); // 明天
      const invalidData = {
        weight: 70,
        date: futureDate.toISOString()
      };

      const result = weightSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('应该验证字符串长度限制', () => {
      const schemas = [
        createWeightSchema(),
        createMeasurementSchema(),
        createTrainingSchema(),
        createSleepSchema()
      ];

      schemas.forEach(schema => {
        const invalidData = {
          notes: 'a'.repeat(501) // 超过500字符限制
        };

        // 添加各个schema的必填字段
        if (schema === createWeightSchema()) {
          (invalidData as any).weight = 70;
        } else if (schema === createMeasurementSchema()) {
          (invalidData as any).measurements = { waist: 80 };
        } else if (schema === createTrainingSchema()) {
          (invalidData as any).type = 'cardio';
          (invalidData as any).name = '跑步';
          (invalidData as any).duration = 30;
          (invalidData as any).intensity = 'medium';
        } else if (schema === createSleepSchema()) {
          (invalidData as any).bedTime = new Date().toISOString();
          (invalidData as any).wakeTime = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
          (invalidData as any).quality = 'good';
          (invalidData as any).mood = 'good';
        }

        const result = schema.safeParse(invalidData);
        expect(result.success).toBe(false);
      });
    });
  });

  describe('边界值测试', () => {
    it('应该接受边界值', () => {
      const weightSchema = createWeightSchema();

      // 测试最小边界值
      let result = weightSchema.safeParse({ weight: 30 });
      expect(result.success).toBe(true);

      // 测试最大边界值
      result = weightSchema.safeParse({ weight: 300 });
      expect(result.success).toBe(true);
    });

    it('应该拒绝超出边界的值', () => {
      const weightSchema = createWeightSchema();

      // 测试小于最小值
      let result = weightSchema.safeParse({ weight: 29.9 });
      expect(result.success).toBe(false);

      // 测试大于最大值
      result = weightSchema.safeParse({ weight: 300.1 });
      expect(result.success).toBe(false);
    });
  });

  describe('类型安全测试', () => {
    it('应该拒绝错误的数据类型', () => {
      const weightSchema = createWeightSchema();

      const invalidData = {
        weight: '70' // 字符串而不是数字
      };

      const result = weightSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('应该拒绝null和undefined值用于必填字段', () => {
      const weightSchema = createWeightSchema();

      let result = weightSchema.safeParse({ weight: null });
      expect(result.success).toBe(false);

      result = weightSchema.safeParse({ weight: undefined });
      expect(result.success).toBe(false);

      result = weightSchema.safeParse({}); // 缺少必填字段
      expect(result.success).toBe(false);
    });
  });
});