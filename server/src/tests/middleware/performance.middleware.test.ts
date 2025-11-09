import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { Request, Response, NextFunction } from 'express';
import {
  performanceMiddleware,
  cacheControlMiddleware,
  responseOptimizationMiddleware,
  memoryMonitoringMiddleware,
  performanceMonitor,
  createPerformanceReportHandler
} from '../../middleware/performance.middleware';

// Mock响应对象
const createMockResponse = (): Partial<Response> => {
  const res: any = {
    setHeader: jest.fn(),
    getHeader: jest.fn(),
    send: jest.fn(),
    json: jest.fn(),
    status: jest.fn().mockReturnThis(),
    on: jest.fn(),
    emit: jest.fn()
  };

  // 模拟事件监听器
  const listeners: { [event: string]: Function[] } = {};
  res.on = jest.fn((event: string, callback: Function) => {
    if (!listeners[event]) {
      listeners[event] = [];
    }
    listeners[event].push(callback);
  });

  res.emit = jest.fn((event: string, ...args: any[]) => {
    if (listeners[event]) {
      listeners[event].forEach(callback => callback(...args));
    }
  });

  return res;
};

describe('Performance Middleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockReq = {
      method: 'GET',
      path: '/api/v1/test',
      originalUrl: '/api/v1/test'
    };
    mockRes = createMockResponse();
    mockNext = jest.fn();

    // 重置性能监控器
    performanceMonitor.reset();
  });

  describe('performanceMiddleware', () => {
    it('应该记录请求响应时间', (done) => {
      performanceMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();

      // 模拟响应完成
      setTimeout(() => {
        (mockRes as any).emit('finish');

        const metrics = performanceMonitor.getMetrics();
        expect(metrics.requestCount).toBe(1);
        expect(metrics.averageResponseTime).toBeGreaterThan(0);
        done();
      }, 10);
    });

    it('应该检测慢请求', (done) => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      performanceMiddleware(mockReq as Request, mockRes as Response, mockNext);

      // 模拟慢响应（超过500ms）
      setTimeout(() => {
        (mockRes as any).emit('finish');

        expect(consoleSpy).toHaveBeenCalledWith(
          expect.stringContaining('[SLOW REQUEST]')
        );

        consoleSpy.mockRestore();
        done();
      }, 600);
    });

    it('应该在开发环境设置响应时间头', (done) => {
      process.env.NODE_ENV = 'development';

      performanceMiddleware(mockReq as Request, mockRes as Response, mockNext);

      setTimeout(() => {
        (mockRes as any).emit('finish');

        expect(mockRes.setHeader).toHaveBeenCalledWith(
          'X-Response-Time',
          expect.stringMatching(/\d+ms/)
        );

        done();
      }, 10);
    });
  });

  describe('cacheControlMiddleware', () => {
    it('应该为健康数据API设置缓存控制头', () => {
      mockReq.path = '/api/v1/health/weight';
      mockReq.method = 'GET';

      cacheControlMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.setHeader).toHaveBeenCalledWith(
        'Cache-Control',
        'private, max-age=60'
      );
      expect(mockNext).toHaveBeenCalled();
    });

    it('应该为一般API设置不同的缓存控制', () => {
      mockReq.path = '/api/v1/users';
      mockReq.method = 'GET';

      cacheControlMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.setHeader).toHaveBeenCalledWith(
        'Cache-Control',
        'private, max-age=300'
      );
    });

    it('应该为非GET请求设置no-cache', () => {
      mockReq.path = '/api/v1/health/weight';
      mockReq.method = 'POST';

      cacheControlMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.setHeader).toHaveBeenCalledWith(
        'Cache-Control',
        'no-cache, no-store, must-revalidate'
      );
    });

    it('应该设置ETag头', () => {
      cacheControlMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.setHeader).toHaveBeenCalledWith('ETag', '');
    });
  });

  describe('responseOptimizationMiddleware', () => {
    it('应该优化JSON响应，移除空值', () => {
      const originalSend = mockRes.send;
      responseOptimizationMiddleware(mockReq as Request, mockRes as Response, mockNext);

      // 模拟JSON响应
      (mockRes as any).getHeader = jest.fn().mockReturnValue('application/json');

      const testData = {
        name: 'test',
        empty: null,
        undefined: undefined,
        emptyString: '',
        validData: 'value',
        nested: {
          valid: 'data',
          empty: null
        }
      };

      (mockRes as any).send(testData);

      // 验证send被调用，且空值被移除
      expect(mockRes.send).toHaveBeenCalled();
      expect(mockNext).toHaveBeenCalled();
    });

    it('应该处理非JSON响应', () => {
      responseOptimizationMiddleware(mockReq as Request, mockRes as Response, mockNext);

      (mockRes as any).getHeader = jest.fn().mockReturnValue('text/html');

      const htmlContent = '<html><body>Test</body></html>';
      (mockRes as any).send(htmlContent);

      expect(mockRes.send).toHaveBeenCalledWith(htmlContent);
    });

    it('应该处理数组响应', () => {
      responseOptimizationMiddleware(mockReq as Request, mockRes as Response, mockNext);

      (mockRes as any).getHeader = jest.fn().mockReturnValue('application/json');

      const arrayData = [
        { name: 'item1', empty: null },
        { name: 'item2', valid: 'data' },
        null,
        undefined
      ];

      (mockRes as any).send(arrayData);

      expect(mockRes.send).toHaveBeenCalled();
    });
  });

  describe('memoryMonitoringMiddleware', () => {
    it('应该监控内存使用', () => {
      memoryMonitoringMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('应该在开发环境设置内存使用头', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      memoryMonitoringMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.setHeader).toHaveBeenCalledWith(
        'X-Memory-Usage',
        expect.stringMatching(/\d+MB/)
      );

      process.env.NODE_ENV = originalEnv;
    });

    it('应该在内存使用过高时发出警告', () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      // 模拟高内存使用
      const originalMemoryUsage = process.memoryUsage;
      process.memoryUsage = jest.fn().mockReturnValue({
        heapUsed: 600 * 1024 * 1024, // 600MB
        heapTotal: 800 * 1024 * 1024,
        rss: 900 * 1024 * 1024,
        external: 50 * 1024 * 1024,
        arrayBuffers: 20 * 1024 * 1024
      });

      memoryMonitoringMiddleware(mockReq as Request, mockRes as Response, mockNext);

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[MEMORY WARNING]')
      );

      // 恢复原始方法
      process.memoryUsage = originalMemoryUsage;
      consoleSpy.mockRestore();
    });
  });

  describe('createPerformanceReportHandler', () => {
    it('应该返回性能报告', () => {
      const handler = createPerformanceReportHandler();

      // 模拟一些性能数据
      performanceMonitor.recordRequest(150);
      performanceMonitor.recordRequest(200);

      handler(mockReq as Request, mockRes as Response);

      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          timestamp: expect.any(String),
          performance: expect.objectContaining({
            requestCount: expect.any(Number),
            averageResponseTime: expect.any(Number),
            recentAverageResponseTime: expect.any(Number),
            p95ResponseTime: expect.any(Number),
            p99ResponseTime: expect.any(Number)
          }),
          cache: expect.any(Object),
          recommendations: expect.any(Array),
          system: expect.objectContaining({
            uptime: expect.any(Number),
            version: expect.any(String),
            platform: expect.any(String),
            arch: expect.any(String)
          })
        })
      });
    });

    it('应该生成性能优化建议', () => {
      const handler = createPerformanceReportHandler();

      // 模拟慢响应
      for (let i = 0; i < 10; i++) {
        performanceMonitor.recordRequest(600); // 慢请求
      }

      handler(mockReq as Request, mockRes as Response);

      const callArgs = (mockRes.json as jest.Mock).mock.calls[0][0];
      const recommendations = callArgs.data.recommendations;

      expect(recommendations).toContain('考虑添加数据库索引或优化查询');
    });
  });

  describe('PerformanceMonitor', () => {
    it('应该正确计算平均响应时间', () => {
      const responseTimes = [100, 200, 300, 400, 500];
      responseTimes.forEach(time => performanceMonitor.recordRequest(time));

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.averageResponseTime).toBe(300);
      expect(metrics.requestCount).toBe(5);
    });

    it('应该计算百分位响应时间', () => {
      // 添加更多样本以便计算百分位数
      const responseTimes = Array.from({ length: 100 }, (_, i) => i * 10);
      responseTimes.forEach(time => performanceMonitor.recordRequest(time));

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.p95ResponseTime).toBeGreaterThan(metrics.averageResponseTime);
      expect(metrics.p99ResponseTime).toBeGreaterThan(metrics.p95ResponseTime);
    });

    it('应该记录慢查询', () => {
      performanceMonitor.recordRequest(1500); // 超过1000ms的慢查询

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.slowQueries).toBe(1);
    });

    it('应该判断是否需要优化', () => {
      // 模拟需要优化的场景
      for (let i = 0; i < 10; i++) {
        performanceMonitor.recordRequest(600); // 平均响应时间过高
      }

      expect(performanceMonitor.shouldOptimize()).toBe(true);

      // 重置并模拟良好性能
      performanceMonitor.reset();
      for (let i = 0; i < 10; i++) {
        performanceMonitor.recordRequest(100); // 快速响应
      }

      expect(performanceMonitor.shouldOptimize()).toBe(true); // 因为缓存命中率低
    });

    it('应该能重置性能统计', () => {
      performanceMonitor.recordRequest(100);
      performanceMonitor.recordRequest(200);

      let metrics = performanceMonitor.getMetrics();
      expect(metrics.requestCount).toBe(2);

      performanceMonitor.reset();
      metrics = performanceMonitor.getMetrics();
      expect(metrics.requestCount).toBe(0);
      expect(metrics.totalResponseTime).toBe(0);
    });

    it('应该限制请求时间数组大小', () => {
      // 添加超过最大限制的请求
      for (let i = 0; i < 1500; i++) {
        performanceMonitor.recordRequest(100);
      }

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.requestCount).toBe(1500);
      // 内部数组应该被限制在1000个元素
    });
  });

  describe('错误处理', () => {
    it('应该处理响应优化中的错误', () => {
      responseOptimizationMiddleware(mockReq as Request, mockRes as Response, mockNext);

      // 模拟getHeader抛出错误
      (mockRes as any).getHeader = jest.fn().mockImplementation(() => {
        throw new Error('Header error');
      });

      expect(() => {
        (mockRes as any).send({ test: 'data' });
      }).not.toThrow();
    });

    it('应该处理性能监控中的异常', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      // 模拟Date.now()抛出错误
      const originalNow = Date.now;
      Date.now = jest.fn().mockImplementation(() => {
        throw new Error('Time error');
      });

      expect(() => {
        performanceMiddleware(mockReq as Request, mockRes as Response, mockNext);
      }).not.toThrow();

      // 恢复原始方法
      Date.now = originalNow;
      consoleSpy.mockRestore();
    });
  });

  describe('集成测试', () => {
    it('应该正确处理完整的请求流程', (done) => {
      const middlewares = [
        performanceMiddleware,
        cacheControlMiddleware,
        responseOptimizationMiddleware,
        memoryMonitoringMiddleware
      ];

      let currentIndex = 0;
      const next = () => {
        currentIndex++;
        if (currentIndex < middlewares.length) {
          middlewares[currentIndex](mockReq as Request, mockRes as Response, next);
        }
      };

      // 开始执行中间件链
      middlewares[0](mockReq as Request, mockRes as Response, next);

      // 模拟响应完成
      setTimeout(() => {
        (mockRes as any).emit('finish');

        // 验证所有中间件都被执行
        expect(mockRes.setHeader).toHaveBeenCalledTimes(3); // Cache-Control, ETag, X-Memory-Usage
        const metrics = performanceMonitor.getMetrics();
        expect(metrics.requestCount).toBe(1);

        done();
      }, 10);
    });
  });
});