"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Share = void 0;
const mongoose_1 = require("mongoose");
const shareSchema = new mongoose_1.Schema({
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, '用户ID必填'],
        index: true
    },
    shareId: {
        type: String,
        required: [true, '分享ID必填'],
        unique: true,
        index: true
    },
    title: {
        type: String,
        required: [true, '分享标题必填'],
        trim: true,
        maxlength: [100, '标题不能超过100字符']
    },
    description: {
        type: String,
        trim: true,
        maxlength: [500, '描述不能超过500字符']
    },
    dataTypes: [{
            type: String,
            enum: {
                values: ['weight', 'measurements', 'training', 'sleep'],
                message: '数据类型必须是: weight, measurements, training, sleep 之一'
            },
            required: true
        }],
    dateRange: {
        start: {
            type: Date,
            required: [true, '开始日期必填']
        },
        end: {
            type: Date,
            required: [true, '结束日期必填']
        }
    },
    settings: {
        isPublic: {
            type: Boolean,
            default: true
        },
        allowDownload: {
            type: Boolean,
            default: false
        },
        showPersonalInfo: {
            type: Boolean,
            default: false
        }
    },
    accessCount: {
        type: Number,
        default: 0,
        min: [0, '访问次数不能为负数']
    },
    lastAccessed: {
        type: Date
    },
    expiresAt: {
        type: Date,
        index: { expireAfterSeconds: 0 } // MongoDB TTL index
    },
    isActive: {
        type: Boolean,
        default: true,
        index: true
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});
// 复合索引
shareSchema.index({ userId: 1, isActive: 1 });
shareSchema.index({ shareId: 1, isActive: 1 });
shareSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
// 验证日期范围
shareSchema.pre('save', function (next) {
    if (this.dateRange.start >= this.dateRange.end) {
        next(new Error('开始日期必须早于结束日期'));
        return;
    }
    if (this.expiresAt && this.expiresAt <= new Date()) {
        next(new Error('过期时间必须在未来'));
        return;
    }
    next();
});
// 生成分享URL虚拟字段
shareSchema.virtual('shareUrl').get(function () {
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    return `${baseUrl}/share/${this.shareId}`;
});
// 静态方法：生成唯一分享ID
shareSchema.statics.generateShareId = function () {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 12; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
};
// 静态方法：查找活跃的分享
shareSchema.statics.findActiveShare = function (shareId) {
    return this.findOne({
        shareId,
        isActive: true,
        $or: [
            { expiresAt: { $exists: false } },
            { expiresAt: null },
            { expiresAt: { $gt: new Date() } }
        ]
    }).populate('userId', 'profile.name profile.avatar');
};
// 实例方法：增加访问次数
shareSchema.methods.incrementAccess = function () {
    this.accessCount += 1;
    this.lastAccessed = new Date();
    return this.save();
};
// 实例方法：检查是否过期
shareSchema.methods.isExpired = function () {
    if (!this.expiresAt)
        return false;
    return this.expiresAt <= new Date();
};
// 实例方法：停用分享
shareSchema.methods.deactivate = function () {
    this.isActive = false;
    return this.save();
};
// 实例方法：获取分享统计
shareSchema.methods.getStats = function () {
    return {
        accessCount: this.accessCount,
        lastAccessed: this.lastAccessed,
        isExpired: this.isExpired(),
        daysActive: this.createdAt ?
            Math.ceil((new Date().getTime() - this.createdAt.getTime()) / (1000 * 60 * 60 * 24)) : 0
    };
};
exports.Share = (0, mongoose_1.model)('Share', shareSchema);
