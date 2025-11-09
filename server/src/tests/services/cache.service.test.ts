import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { cacheService, Cache } from '../../services/cache.service';

describe('Cache Service', () => {
  beforeEach(() => {
    // 清空缓存
    cacheService.flush();
    cacheService.resetHitStats();
  });

  describe('基础缓存操作', () => {
    it('应该能设置和获取缓存', () => {
      const key = 'test-key';
      const value = { data: 'test-value', number: 123 };

      const setResult = cacheService.set(key, value);
      expect(setResult).toBe(true);

      const retrievedValue = cacheService.get(key);
      expect(retrievedValue).toEqual(value);
    });

    it('应该能检查缓存是否存在', () => {
      const key = 'exists-key';
      const value = 'test-value';

      expect(cacheService.has(key)).toBe(false);

      cacheService.set(key, value);
      expect(cacheService.has(key)).toBe(true);
    });

    it('应该能删除缓存', () => {
      const key = 'delete-key';
      const value = 'test-value';

      cacheService.set(key, value);
      expect(cacheService.has(key)).toBe(true);

      const deleteCount = cacheService.del(key);
      expect(deleteCount).toBe(1);
      expect(cacheService.has(key)).toBe(false);
    });

    it('应该能获取所有缓存键', () => {
      const keys = ['key1', 'key2', 'key3'];
      keys.forEach(key => cacheService.set(key, `value-${key}`));

      const allKeys = cacheService.keys();
      expect(allKeys).toEqual(expect.arrayContaining(keys));
    });

    it('应该能清空所有缓存', () => {
      cacheService.set('key1', 'value1');
      cacheService.set('key2', 'value2');

      expect(cacheService.keys()).toHaveLength(2);

      cacheService.flush();
      expect(cacheService.keys()).toHaveLength(0);
    });
  });

  describe('TTL（生存时间）测试', () => {
    it('应该支持TTL设置', (done) => {
      const key = 'ttl-key';
      const value = 'ttl-value';
      const ttl = 1; // 1秒

      cacheService.set(key, value, ttl);
      expect(cacheService.get(key)).toBe(value);

      // 1.5秒后检查缓存是否过期
      setTimeout(() => {
        expect(cacheService.get(key)).toBeUndefined();
        done();
      }, 1500);
    });
  });

  describe('getOrSet方法', () => {
    it('应该在缓存未命中时调用fetcher', async () => {
      const key = 'fetch-key';
      const value = { data: 'fetched-value' };
      const fetcher = jest.fn().mockResolvedValue(value);

      const result = await cacheService.getOrSet(key, fetcher);

      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(result).toEqual(value);
      expect(cacheService.get(key)).toEqual(value);
    });

    it('应该在缓存命中时不调用fetcher', async () => {
      const key = 'cached-key';
      const cachedValue = { data: 'cached-value' };
      const fetchedValue = { data: 'fetched-value' };
      const fetcher = jest.fn().mockResolvedValue(fetchedValue);

      // 先设置缓存
      cacheService.set(key, cachedValue);

      const result = await cacheService.getOrSet(key, fetcher);

      expect(fetcher).not.toHaveBeenCalled();
      expect(result).toEqual(cachedValue);
    });
  });

  describe('健康数据特定方法', () => {
    it('应该生成正确的用户缓存键', () => {
      const userId = 'user123';
      const suffix = 'profile';

      const key = cacheService.generateUserKey(userId, suffix);
      expect(key).toBe('user:user123:profile');
    });

    it('应该生成正确的健康数据缓存键', () => {
      const userId = 'user123';
      const dataType = 'weight';
      const params = { type: 'latest' };

      const key = cacheService.generateHealthDataKey(userId, dataType, params);
      expect(key).toBe('health:user123:weight:{"type":"latest"}');
    });

    it('应该生成正确的统计缓存键', () => {
      const userId = 'user123';
      const type = 'weight';
      const period = '30d';

      const key = cacheService.generateStatsKey(userId, type, period);
      expect(key).toBe('stats:user123:weight:30d');
    });

    it('应该能清除用户相关缓存', () => {
      const userId = 'user123';

      // 设置多个用户相关缓存
      cacheService.set('user:user123:profile', 'profile-data');
      cacheService.set('health:user123:weight:latest', 'weight-data');
      cacheService.set('stats:user123:weight:30d', 'stats-data');
      cacheService.set('other:key', 'other-data');

      const clearedCount = cacheService.clearUserCache(userId);
      expect(clearedCount).toBe(3);

      // 验证用户相关缓存已清除
      expect(cacheService.get('user:user123:profile')).toBeUndefined();
      expect(cacheService.get('health:user123:weight:latest')).toBeUndefined();
      expect(cacheService.get('stats:user123:weight:30d')).toBeUndefined();

      // 验证其他缓存未受影响
      expect(cacheService.get('other:key')).toBe('other-data');
    });

    it('应该能清除健康数据缓存', () => {
      const userId = 'user123';

      cacheService.set('health:user123:weight:latest', 'weight-data');
      cacheService.set('health:user123:weight:stats', 'weight-stats');
      cacheService.set('health:user123:measurement:latest', 'measurement-data');

      // 清除特定类型的健康数据缓存
      const clearedCount = cacheService.clearHealthDataCache(userId, 'weight');
      expect(clearedCount).toBe(2);

      expect(cacheService.get('health:user123:weight:latest')).toBeUndefined();
      expect(cacheService.get('health:user123:weight:stats')).toBeUndefined();
      expect(cacheService.get('health:user123:measurement:latest')).toBe('measurement-data');
    });
  });

  describe('批量操作', () => {
    it('应该支持批量设置缓存', () => {
      const items = [
        { key: 'batch1', val: 'value1', ttl: 60 },
        { key: 'batch2', val: 'value2' },
        { key: 'batch3', val: { data: 'value3' } }
      ];

      const result = cacheService.mset(items);
      expect(result).toBe(true);

      expect(cacheService.get('batch1')).toBe('value1');
      expect(cacheService.get('batch2')).toBe('value2');
      expect(cacheService.get('batch3')).toEqual({ data: 'value3' });
    });

    it('应该支持批量获取缓存', () => {
      cacheService.set('multi1', 'value1');
      cacheService.set('multi2', 'value2');
      cacheService.set('multi3', 'value3');

      const keys = ['multi1', 'multi2', 'multi4']; // multi4不存在
      const results = cacheService.mget(keys);

      expect(results).toEqual({
        multi1: 'value1',
        multi2: 'value2',
        multi4: undefined
      });
    });

    it('应该支持批量删除缓存', () => {
      const keys = ['delete1', 'delete2', 'delete3'];
      keys.forEach(key => cacheService.set(key, `value-${key}`));

      const deleteCount = cacheService.del(keys);
      expect(deleteCount).toBe(3);

      keys.forEach(key => {
        expect(cacheService.has(key)).toBe(false);
      });
    });
  });

  describe('缓存预热', () => {
    it('应该能预热用户缓存', async () => {
      const userId = 'user123';
      const basicData = {
        profile: { name: 'Test User', email: 'test@example.com' },
        latestWeight: { weight: 70, date: new Date() },
        latestMeasurement: { waist: 80, date: new Date() }
      };

      await cacheService.warmupUserCache(userId, basicData);

      expect(cacheService.get('user:user123:profile')).toEqual(basicData.profile);
      expect(cacheService.get('health:user123:weight:{"type":"latest"}')).toEqual(basicData.latestWeight);
      expect(cacheService.get('health:user123:measurement:{"type":"latest"}')).toEqual(basicData.latestMeasurement);
    });
  });

  describe('命中率统计', () => {
    it('应该正确统计缓存命中率', () => {
      const key = 'hit-rate-key';
      const value = 'test-value';

      // 初始状态
      expect(cacheService.getHitRate()).toBe(0);

      // 缓存未命中
      cacheService.get(key);
      cacheService.trackMiss();
      expect(cacheService.getHitRate()).toBe(0);

      // 设置缓存
      cacheService.set(key, value);

      // 缓存命中
      cacheService.get(key);
      cacheService.trackHit();
      expect(cacheService.getHitRate()).toBe(50); // 1命中/2总请求 = 50%

      // 再次命中
      cacheService.get(key);
      cacheService.trackHit();
      expect(cacheService.getHitRate()).toBe(66.67); // 2命中/3总请求 ≈ 66.67%
    });

    it('应该能重置命中率统计', () => {
      cacheService.trackHit();
      cacheService.trackMiss();
      expect(cacheService.getHitRate()).toBe(50);

      cacheService.resetHitStats();
      expect(cacheService.getHitRate()).toBe(0);
    });
  });

  describe('缓存信息获取', () => {
    it('应该返回缓存统计信息', () => {
      cacheService.set('info1', 'value1');
      cacheService.set('info2', 'value2');
      cacheService.trackHit();
      cacheService.trackMiss();

      const info = cacheService.getCacheInfo();

      expect(info).toHaveProperty('keys');
      expect(info).toHaveProperty('hits');
      expect(info).toHaveProperty('misses');
      expect(info).toHaveProperty('hitRate');
      expect(info).toHaveProperty('totalHits');
      expect(info).toHaveProperty('totalMisses');
      expect(info).toHaveProperty('memoryUsage');

      expect(info.keys).toBe(2);
      expect(info.hitRate).toBe(50);
    });
  });

  describe('缓存装饰器', () => {
    class TestService {
      private callCount = 0;

      @Cache(60, (id: string) => `test:${id}`)
      async expensiveOperation(id: string): Promise<string> {
        this.callCount++;
        return `result-${id}-${this.callCount}`;
      }

      getCallCount(): number {
        return this.callCount;
      }
    }

    it('应该缓存装饰器方法的结果', async () => {
      const service = new TestService();
      const id = 'test123';

      // 第一次调用
      const result1 = await service.expensiveOperation(id);
      expect(result1).toBe('result-test123-1');
      expect(service.getCallCount()).toBe(1);

      // 第二次调用应该从缓存获取
      const result2 = await service.expensiveOperation(id);
      expect(result2).toBe('result-test123-1'); // 相同的结果
      expect(service.getCallCount()).toBe(1); // 调用次数不变

      // 不同参数应该调用新的方法
      const result3 = await service.expensiveOperation('test456');
      expect(result3).toBe('result-test456-2');
      expect(service.getCallCount()).toBe(2);
    });
  });

  describe('错误处理', () => {
    it('应该处理批量设置失败', () => {
      const invalidItems = [
        { key: '', val: 'invalid-key', ttl: 60 }
      ];

      // 模拟设置失败
      const originalSet = cacheService.set;
      cacheService.set = jest.fn().mockImplementation(() => {
        throw new Error('Set failed');
      });

      const result = cacheService.mset(invalidItems);
      expect(result).toBe(false);

      // 恢复原始方法
      cacheService.set = originalSet;
    });

    it('应该处理getOrSet中的fetcher错误', async () => {
      const key = 'error-key';
      const errorMessage = 'Fetcher failed';
      const fetcher = jest.fn().mockRejectedValue(new Error(errorMessage));

      await expect(cacheService.getOrSet(key, fetcher)).rejects.toThrow(errorMessage);
      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(cacheService.get(key)).toBeUndefined();
    });
  });
});