"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearAccessControl = exports.getAccessStats = exports.shareSecurityMiddleware = void 0;
const logger_1 = require("../utils/logger");
// IP访问频率控制
const accessControl = new Map();
// 分享访问安全中间件
const shareSecurityMiddleware = (req, res, next) => {
    try {
        const clientIP = req.ip || req.connection.remoteAddress || 'unknown';
        const userAgent = req.get('User-Agent') || 'unknown';
        const shareId = req.params.shareId;
        // 1. 基本安全检查
        // 检查User-Agent是否为常见恶意爬虫
        const suspiciousPatterns = [
            /bot/i,
            /crawler/i,
            /spider/i,
            /scraper/i,
            /harvester/i
        ];
        const isSuspicious = suspiciousPatterns.some(pattern => pattern.test(userAgent));
        if (isSuspicious) {
            logger_1.logger.warn('Suspicious user agent blocked', {
                ip: clientIP,
                userAgent,
                shareId
            });
            res.status(403).json({
                success: false,
                error: {
                    code: 'ACCESS_DENIED',
                    message: '访问被拒绝'
                }
            });
            return;
        }
        // 2. IP频率限制
        const now = Date.now();
        const resetInterval = 15 * 60 * 1000; // 15分钟
        const maxRequests = 100; // 15分钟内最多100次请求
        const blockDuration = 60 * 60 * 1000; // 封禁1小时
        if (!accessControl.has(clientIP)) {
            accessControl.set(clientIP, {
                count: 1,
                resetTime: now + resetInterval,
                blocked: false
            });
        }
        else {
            const record = accessControl.get(clientIP);
            // 检查是否在封禁期内
            if (record.blocked && now < record.resetTime) {
                logger_1.logger.warn('Blocked IP attempted access', {
                    ip: clientIP,
                    shareId
                });
                res.status(429).json({
                    success: false,
                    error: {
                        code: 'IP_BLOCKED',
                        message: '访问过于频繁，请稍后再试'
                    }
                });
                return;
            }
            // 重置计数器
            if (now > record.resetTime) {
                record.count = 1;
                record.resetTime = now + resetInterval;
                record.blocked = false;
            }
            else {
                record.count++;
                // 超过限制则封禁
                if (record.count > maxRequests) {
                    record.blocked = true;
                    record.resetTime = now + blockDuration;
                    logger_1.logger.warn('IP blocked for excessive requests', {
                        ip: clientIP,
                        requestCount: record.count,
                        shareId
                    });
                    res.status(429).json({
                        success: false,
                        error: {
                            code: 'RATE_LIMIT_EXCEEDED',
                            message: '访问频率超限，已被临时封禁'
                        }
                    });
                    return;
                }
            }
        }
        // 3. 清理过期记录（防止内存泄漏）
        if (Math.random() < 0.01) { // 1%的概率清理
            for (const [ip, record] of accessControl.entries()) {
                if (now > record.resetTime && !record.blocked) {
                    accessControl.delete(ip);
                }
            }
        }
        // 4. 记录访问日志
        logger_1.logger.info('Share access attempt', {
            ip: clientIP,
            userAgent,
            shareId,
            timestamp: new Date().toISOString()
        });
        next();
    }
    catch (error) {
        logger_1.logger.error('Share security middleware error', {
            error: error.message,
            shareId: req.params.shareId
        });
        res.status(500).json({
            success: false,
            error: {
                code: 'SECURITY_CHECK_FAILED',
                message: '安全检查失败'
            }
        });
    }
};
exports.shareSecurityMiddleware = shareSecurityMiddleware;
// 获取IP访问统计
const getAccessStats = () => {
    let blockedCount = 0;
    let activeCount = 0;
    const now = Date.now();
    for (const record of accessControl.values()) {
        if (record.blocked && now < record.resetTime) {
            blockedCount++;
        }
        else if (now < record.resetTime) {
            activeCount++;
        }
    }
    return {
        totalIPs: accessControl.size,
        blockedIPs: blockedCount,
        activeConnections: activeCount
    };
};
exports.getAccessStats = getAccessStats;
// 清理所有访问记录（管理员功能）
const clearAccessControl = () => {
    accessControl.clear();
    logger_1.logger.info('Access control records cleared');
};
exports.clearAccessControl = clearAccessControl;
