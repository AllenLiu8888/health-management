"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.downloadFileParamSchema = exports.batchDeleteFilesSchema = exports.searchFilesQuerySchema = exports.storageStatsQuerySchema = exports.uploadAvatarSchema = exports.updateFileMetadataSchema = exports.fileIdParamSchema = exports.getFilesQuerySchema = exports.uploadMultipleFilesSchema = exports.uploadSingleFileSchema = void 0;
const zod_1 = require("zod");
// 文件类型枚举
const fileTypeEnum = zod_1.z.enum(['profile_picture', 'training_image', 'progress_photo', 'document'], {
    message: '文件类型必须是: profile_picture, training_image, progress_photo, document 之一'
});
// 单文件上传验证
exports.uploadSingleFileSchema = zod_1.z.object({
    body: zod_1.z.object({
        fileType: fileTypeEnum,
        description: zod_1.z.string()
            .max(500, '描述不能超过500字符')
            .optional(),
        tags: zod_1.z.string()
            .transform((str) => {
            if (!str)
                return [];
            return str.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
        })
            .pipe(zod_1.z.array(zod_1.z.string())
            .max(10, '标签数量不能超过10个')
            .refine((tags) => tags.every(tag => tag.length <= 50), {
            message: '每个标签不能超过50字符'
        }))
            .optional()
            .default([])
    })
});
// 多文件上传验证
exports.uploadMultipleFilesSchema = zod_1.z.object({
    body: zod_1.z.object({
        fileType: fileTypeEnum,
        description: zod_1.z.string()
            .max(500, '描述不能超过500字符')
            .optional(),
        tags: zod_1.z.string()
            .transform((str) => {
            if (!str)
                return [];
            return str.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
        })
            .pipe(zod_1.z.array(zod_1.z.string())
            .max(10, '标签数量不能超过10个')
            .refine((tags) => tags.every(tag => tag.length <= 50), {
            message: '每个标签不能超过50字符'
        }))
            .optional()
            .default([])
    })
});
// 文件列表查询验证
exports.getFilesQuerySchema = zod_1.z.object({
    query: zod_1.z.object({
        fileType: fileTypeEnum.optional(),
        page: zod_1.z.string()
            .default('1')
            .transform((val) => parseInt(val, 10))
            .refine((val) => !isNaN(val) && val > 0, {
            message: '页码必须是大于0的数字'
        }),
        limit: zod_1.z.string()
            .default('20')
            .transform((val) => parseInt(val, 10))
            .refine((val) => !isNaN(val) && val > 0 && val <= 100, {
            message: '每页数量必须是1-100之间的数字'
        }),
        search: zod_1.z.string()
            .max(100, '搜索关键词不能超过100字符')
            .optional()
    })
});
// 文件ID参数验证
exports.fileIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        fileId: zod_1.z.string({ message: '文件ID必填' })
            .trim()
            .min(24, '文件ID格式无效')
            .max(24, '文件ID格式无效')
            .regex(/^[0-9a-fA-F]{24}$/, '文件ID必须是有效的ObjectId')
    })
});
// 更新文件元数据验证
exports.updateFileMetadataSchema = zod_1.z.object({
    params: zod_1.z.object({
        fileId: zod_1.z.string({ message: '文件ID必填' })
            .trim()
            .min(24, '文件ID格式无效')
            .max(24, '文件ID格式无效')
            .regex(/^[0-9a-fA-F]{24}$/, '文件ID必须是有效的ObjectId')
    }),
    body: zod_1.z.object({
        description: zod_1.z.string()
            .max(500, '描述不能超过500字符')
            .optional(),
        tags: zod_1.z.array(zod_1.z.string())
            .max(10, '标签数量不能超过10个')
            .refine((tags) => tags.every(tag => tag.length <= 50), {
            message: '每个标签不能超过50字符'
        })
            .optional()
    }).refine((data) => Object.keys(data).length > 0, {
        message: '至少需要提供一个字段进行更新'
    })
});
// 头像上传验证（更严格）
exports.uploadAvatarSchema = zod_1.z.object({
    body: zod_1.z.object({
        description: zod_1.z.string()
            .max(200, '头像描述不能超过200字符')
            .optional()
    })
});
// 存储统计查询验证
exports.storageStatsQuerySchema = zod_1.z.object({
    query: zod_1.z.object({
        detailed: zod_1.z.string()
            .optional()
            .transform((val) => val === 'true')
            .default(false)
    })
});
// 文件搜索验证
exports.searchFilesQuerySchema = zod_1.z.object({
    query: zod_1.z.object({
        q: zod_1.z.string({ message: '搜索关键词必填' })
            .min(1, '搜索关键词不能为空')
            .max(100, '搜索关键词不能超过100字符'),
        fileType: fileTypeEnum.optional(),
        page: zod_1.z.string()
            .default('1')
            .transform((val) => parseInt(val, 10))
            .refine((val) => !isNaN(val) && val > 0, {
            message: '页码必须是大于0的数字'
        }),
        limit: zod_1.z.string()
            .default('20')
            .transform((val) => parseInt(val, 10))
            .refine((val) => !isNaN(val) && val > 0 && val <= 100, {
            message: '每页数量必须是1-100之间的数字'
        }),
        sortBy: zod_1.z.enum(['createdAt', 'size', 'name'], {
            message: '排序字段必须是: createdAt, size, name 之一'
        }).default('createdAt'),
        sortOrder: zod_1.z.enum(['asc', 'desc'], {
            message: '排序方向必须是: asc, desc 之一'
        }).default('desc')
    })
});
// 批量删除文件验证
exports.batchDeleteFilesSchema = zod_1.z.object({
    body: zod_1.z.object({
        fileIds: zod_1.z.array(zod_1.z.string()
            .trim()
            .min(24, '文件ID格式无效')
            .max(24, '文件ID格式无效')
            .regex(/^[0-9a-fA-F]{24}$/, '文件ID必须是有效的ObjectId'))
            .min(1, '至少需要选择一个文件')
            .max(50, '一次最多删除50个文件')
    })
});
// 文件下载验证
exports.downloadFileParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        fileId: zod_1.z.string({ message: '文件ID必填' })
            .trim()
            .min(24, '文件ID格式无效')
            .max(24, '文件ID格式无效')
            .regex(/^[0-9a-fA-F]{24}$/, '文件ID必须是有效的ObjectId')
    }),
    query: zod_1.z.object({
        download: zod_1.z.string()
            .optional()
            .transform((val) => val === 'true')
            .default(false)
    })
});
