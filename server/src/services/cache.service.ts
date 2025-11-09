import NodeCache from 'node-cache';
import { performanceConfig } from '../config/performance';

interface CacheOptions {
  ttl?: number;
  checkperiod?: number;
}

class CacheService {
  private cache: NodeCache;
  private static instance: CacheService;

  private constructor(options: CacheOptions = {}) {
    this.cache = new NodeCache({
      stdTTL: options.ttl || performanceConfig.cache.memory.maxAge / 1000,
      checkperiod: options.checkperiod || 120,
      useClones: false,
      maxKeys: performanceConfig.cache.memory.maxSize,
      deleteOnExpire: true
    });

    // 监听缓存事件
    this.cache.on('set', (key, value) => {
      if (process.env.NODE_ENV === 'development') {
        console.log(`[CACHE] Set key: ${key}`);
      }
    });

    this.cache.on('expired', (key, value) => {
      if (process.env.NODE_ENV === 'development') {
        console.log(`[CACHE] Expired key: ${key}`);
      }
    });

    this.cache.on('del', (key, value) => {
      if (process.env.NODE_ENV === 'development') {
        console.log(`[CACHE] Deleted key: ${key}`);
      }
    });
  }

  public static getInstance(options?: CacheOptions): CacheService {
    if (!CacheService.instance) {
      CacheService.instance = new CacheService(options);
    }
    return CacheService.instance;
  }

  // 基础缓存操作
  public set<T>(key: string, value: T, ttl?: number): boolean {
    return this.cache.set(key, value, ttl || 0);
  }

  public get<T>(key: string): T | undefined {
    return this.cache.get<T>(key);
  }

  public del(key: string | string[]): number {
    return this.cache.del(key);
  }

  public has(key: string): boolean {
    return this.cache.has(key);
  }

  public flush(): void {
    this.cache.flushAll();
  }

  public keys(): string[] {
    return this.cache.keys();
  }

  public getStats() {
    return this.cache.getStats();
  }

  // 健康数据特定缓存方法
  public async getOrSet<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl?: number
  ): Promise<T> {
    const cached = this.get<T>(key);
    if (cached !== undefined) {
      return cached;
    }

    const data = await fetcher();
    this.set(key, data, ttl);
    return data;
  }

  // 用户相关缓存键生成
  public generateUserKey(userId: string, suffix: string): string {
    return `user:${userId}:${suffix}`;
  }

  // 健康数据缓存键生成
  public generateHealthDataKey(
    userId: string,
    dataType: string,
    params?: Record<string, any>
  ): string {
    const paramStr = params ? `:${JSON.stringify(params)}` : '';
    return `health:${userId}:${dataType}${paramStr}`;
  }

  // 统计数据缓存键生成
  public generateStatsKey(userId: string, type: string, period?: string): string {
    const periodStr = period ? `:${period}` : '';
    return `stats:${userId}:${type}${periodStr}`;
  }

  // 清除用户相关缓存
  public clearUserCache(userId: string): number {
    const userKeys = this.keys().filter(key => key.includes(`user:${userId}`) || key.includes(`health:${userId}`) || key.includes(`stats:${userId}`));
    return this.del(userKeys);
  }

  // 清除健康数据类型缓存
  public clearHealthDataCache(userId: string, dataType?: string): number {
    let pattern = `health:${userId}`;
    if (dataType) {
      pattern += `:${dataType}`;
    }

    const keys = this.keys().filter(key => key.startsWith(pattern));
    return this.del(keys);
  }

  // 清除统计缓存
  public clearStatsCache(userId: string, type?: string): number {
    let pattern = `stats:${userId}`;
    if (type) {
      pattern += `:${type}`;
    }

    const keys = this.keys().filter(key => key.startsWith(pattern));
    return this.del(keys);
  }

  // 预热缓存
  public async warmupUserCache(userId: string, basicData: {
    profile?: any;
    latestWeight?: any;
    latestMeasurement?: any;
  }): Promise<void> {
    if (basicData.profile) {
      this.set(
        this.generateUserKey(userId, 'profile'),
        basicData.profile,
        performanceConfig.cache.ttl.userProfile
      );
    }

    if (basicData.latestWeight) {
      this.set(
        this.generateHealthDataKey(userId, 'weight', { type: 'latest' }),
        basicData.latestWeight,
        performanceConfig.cache.ttl.healthStats
      );
    }

    if (basicData.latestMeasurement) {
      this.set(
        this.generateHealthDataKey(userId, 'measurement', { type: 'latest' }),
        basicData.latestMeasurement,
        performanceConfig.cache.ttl.healthStats
      );
    }
  }

  // 批量设置缓存
  public mset(keyValuePairs: Array<{ key: string; val: any; ttl?: number }>): boolean {
    try {
      keyValuePairs.forEach(({ key, val, ttl }) => {
        this.set(key, val, ttl);
      });
      return true;
    } catch (error) {
      console.error('Batch cache set failed:', error);
      return false;
    }
  }

  // 批量获取缓存
  public mget<T>(keys: string[]): Record<string, T | undefined> {
    const result: Record<string, T | undefined> = {};
    keys.forEach(key => {
      result[key] = this.get<T>(key);
    });
    return result;
  }

  // 缓存命中率统计
  private hitCount = 0;
  private missCount = 0;

  public trackHit(): void {
    this.hitCount++;
  }

  public trackMiss(): void {
    this.missCount++;
  }

  public getHitRate(): number {
    const total = this.hitCount + this.missCount;
    return total > 0 ? (this.hitCount / total) * 100 : 0;
  }

  public resetHitStats(): void {
    this.hitCount = 0;
    this.missCount = 0;
  }

  // 获取缓存大小和性能信息
  public getCacheInfo() {
    const stats = this.getStats();
    return {
      ...stats,
      hitRate: this.getHitRate(),
      totalHits: this.hitCount,
      totalMisses: this.missCount,
      memoryUsage: process.memoryUsage()
    };
  }
}

// 导出单例实例
export const cacheService = CacheService.getInstance();

// 缓存装饰器
export function Cache(ttl?: number, keyGenerator?: (...args: any[]) => string) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const cacheKey = keyGenerator ? keyGenerator(...args) : `${target.constructor.name}:${propertyKey}:${JSON.stringify(args)}`;

      const cached = cacheService.get(cacheKey);
      if (cached !== undefined) {
        cacheService.trackHit();
        return cached;
      }

      cacheService.trackMiss();
      const result = await originalMethod.apply(this, args);
      cacheService.set(cacheKey, result, ttl);
      return result;
    };
  };
}

export default CacheService;