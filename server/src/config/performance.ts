import mongoose from 'mongoose';

export const performanceConfig = {
  // MongoDB 连接优化
  mongodb: {
    // 连接池设置
    maxPoolSize: 10,
    minPoolSize: 2,
    maxIdleTimeMS: 30000,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    bufferMaxEntries: 0,
    bufferCommands: false,

    // 读写配置
    readPreference: 'secondaryPreferred' as const,
    writeConcern: {
      w: 'majority',
      j: true,
      wtimeout: 5000
    }
  },

  // 缓存配置
  cache: {
    // Redis 配置 (如果使用)
    ttl: {
      userProfile: 300,      // 5分钟
      healthStats: 600,      // 10分钟
      shareData: 1800,       // 30分钟
      aggregatedData: 3600   // 1小时
    },

    // 内存缓存配置
    memory: {
      maxSize: 100,          // 最大缓存条目数
      maxAge: 300000         // 5分钟过期
    }
  },

  // 查询优化
  query: {
    // 默认分页设置
    defaultLimit: 20,
    maxLimit: 100,

    // 聚合查询超时
    aggregationTimeout: 10000,

    // 批量操作配置
    batchSize: 1000
  },

  // 响应压缩
  compression: {
    threshold: 1024,       // 1KB以上才压缩
    level: 6,              // 压缩级别 (1-9)
    windowBits: 15,
    memLevel: 8
  },

  // 响应头优化
  headers: {
    // ETag 配置
    etag: {
      enabled: true,
      weak: false
    },

    // 缓存控制
    cacheControl: {
      static: 'public, max-age=31536000', // 1年
      api: 'private, max-age=300',        // 5分钟
      healthData: 'private, max-age=60'   // 1分钟
    }
  }
};

// MongoDB 连接优化
export function optimizeMongoConnection() {
  // 启用查询优化器调试信息 (仅开发环境)
  if (process.env.NODE_ENV === 'development') {
    mongoose.set('debug', (collection: string, method: string, query: any, doc: any) => {
      const queryTime = Date.now();
      console.log(`[MongoDB] ${collection}.${method}`, JSON.stringify(query));

      // 监控慢查询
      setTimeout(() => {
        const duration = Date.now() - queryTime;
        if (duration > 100) {
          console.warn(`[SLOW QUERY] ${collection}.${method} took ${duration}ms`);
        }
      }, 0);
    });
  }

  // 连接事件监听
  mongoose.connection.on('connected', () => {
    console.log('✅ MongoDB connection optimized and ready');
  });

  mongoose.connection.on('error', (err) => {
    console.error('❌ MongoDB connection error:', err);
  });

  mongoose.connection.on('disconnected', () => {
    console.log('⚠️ MongoDB disconnected');
  });
}

// 查询性能监控中间件
export function createQueryPerformanceMiddleware() {
  return function queryPerformanceMiddleware(schema: mongoose.Schema) {
    // Pre hooks for performance monitoring
    schema.pre(/^find/, function() {
      (this as any).startTime = Date.now();
    });

    schema.post(/^find/, function(result) {
      const duration = Date.now() - (this as any).startTime;
      if (duration > 100) {
        console.warn(`[SLOW QUERY] ${JSON.stringify((this as any).getQuery())} took ${duration}ms`);
      }
    });

    // Aggregation performance monitoring
    schema.pre('aggregate', function() {
      (this as any).startTime = Date.now();
    });

    schema.post('aggregate', function(result) {
      const duration = Date.now() - (this as any).startTime;
      if (duration > 200) {
        console.warn(`[SLOW AGGREGATION] took ${duration}ms`);
      }
    });
  };
}

export default performanceConfig;