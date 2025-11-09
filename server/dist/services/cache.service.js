"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cacheService = void 0;
exports.Cache = Cache;
const node_cache_1 = __importDefault(require("node-cache"));
const performance_1 = require("../config/performance");
class CacheService {
    constructor(options = {}) {
        // 缓存命中率统计
        this.hitCount = 0;
        this.missCount = 0;
        this.cache = new node_cache_1.default({
            stdTTL: options.ttl || performance_1.performanceConfig.cache.memory.maxAge / 1000,
            checkperiod: options.checkperiod || 120,
            useClones: false,
            maxKeys: performance_1.performanceConfig.cache.memory.maxSize,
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
    static getInstance(options) {
        if (!CacheService.instance) {
            CacheService.instance = new CacheService(options);
        }
        return CacheService.instance;
    }
    // 基础缓存操作
    set(key, value, ttl) {
        return this.cache.set(key, value, ttl || 0);
    }
    get(key) {
        return this.cache.get(key);
    }
    del(key) {
        return this.cache.del(key);
    }
    has(key) {
        return this.cache.has(key);
    }
    flush() {
        this.cache.flushAll();
    }
    keys() {
        return this.cache.keys();
    }
    getStats() {
        return this.cache.getStats();
    }
    // 健康数据特定缓存方法
    async getOrSet(key, fetcher, ttl) {
        const cached = this.get(key);
        if (cached !== undefined) {
            return cached;
        }
        const data = await fetcher();
        this.set(key, data, ttl);
        return data;
    }
    // 用户相关缓存键生成
    generateUserKey(userId, suffix) {
        return `user:${userId}:${suffix}`;
    }
    // 健康数据缓存键生成
    generateHealthDataKey(userId, dataType, params) {
        const paramStr = params ? `:${JSON.stringify(params)}` : '';
        return `health:${userId}:${dataType}${paramStr}`;
    }
    // 统计数据缓存键生成
    generateStatsKey(userId, type, period) {
        const periodStr = period ? `:${period}` : '';
        return `stats:${userId}:${type}${periodStr}`;
    }
    // 清除用户相关缓存
    clearUserCache(userId) {
        const userKeys = this.keys().filter(key => key.includes(`user:${userId}`) || key.includes(`health:${userId}`) || key.includes(`stats:${userId}`));
        return this.del(userKeys);
    }
    // 清除健康数据类型缓存
    clearHealthDataCache(userId, dataType) {
        let pattern = `health:${userId}`;
        if (dataType) {
            pattern += `:${dataType}`;
        }
        const keys = this.keys().filter(key => key.startsWith(pattern));
        return this.del(keys);
    }
    // 清除统计缓存
    clearStatsCache(userId, type) {
        let pattern = `stats:${userId}`;
        if (type) {
            pattern += `:${type}`;
        }
        const keys = this.keys().filter(key => key.startsWith(pattern));
        return this.del(keys);
    }
    // 预热缓存
    async warmupUserCache(userId, basicData) {
        if (basicData.profile) {
            this.set(this.generateUserKey(userId, 'profile'), basicData.profile, performance_1.performanceConfig.cache.ttl.userProfile);
        }
        if (basicData.latestWeight) {
            this.set(this.generateHealthDataKey(userId, 'weight', { type: 'latest' }), basicData.latestWeight, performance_1.performanceConfig.cache.ttl.healthStats);
        }
        if (basicData.latestMeasurement) {
            this.set(this.generateHealthDataKey(userId, 'measurement', { type: 'latest' }), basicData.latestMeasurement, performance_1.performanceConfig.cache.ttl.healthStats);
        }
    }
    // 批量设置缓存
    mset(keyValuePairs) {
        try {
            keyValuePairs.forEach(({ key, val, ttl }) => {
                this.set(key, val, ttl);
            });
            return true;
        }
        catch (error) {
            console.error('Batch cache set failed:', error);
            return false;
        }
    }
    // 批量获取缓存
    mget(keys) {
        const result = {};
        keys.forEach(key => {
            result[key] = this.get(key);
        });
        return result;
    }
    trackHit() {
        this.hitCount++;
    }
    trackMiss() {
        this.missCount++;
    }
    getHitRate() {
        const total = this.hitCount + this.missCount;
        return total > 0 ? (this.hitCount / total) * 100 : 0;
    }
    resetHitStats() {
        this.hitCount = 0;
        this.missCount = 0;
    }
    // 获取缓存大小和性能信息
    getCacheInfo() {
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
exports.cacheService = CacheService.getInstance();
// 缓存装饰器
function Cache(ttl, keyGenerator) {
    return function (target, propertyKey, descriptor) {
        const originalMethod = descriptor.value;
        descriptor.value = async function (...args) {
            const cacheKey = keyGenerator ? keyGenerator(...args) : `${target.constructor.name}:${propertyKey}:${JSON.stringify(args)}`;
            const cached = exports.cacheService.get(cacheKey);
            if (cached !== undefined) {
                exports.cacheService.trackHit();
                return cached;
            }
            exports.cacheService.trackMiss();
            const result = await originalMethod.apply(this, args);
            exports.cacheService.set(cacheKey, result, ttl);
            return result;
        };
    };
}
exports.default = CacheService;
