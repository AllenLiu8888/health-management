import { z } from 'zod';

// 文件类型枚举
const fileTypeEnum = z.enum(['profile_picture', 'training_image', 'progress_photo', 'document'], {
  message: '文件类型必须是: profile_picture, training_image, progress_photo, document 之一'
});

// 单文件上传验证
export const uploadSingleFileSchema = z.object({
  body: z.object({
    fileType: fileTypeEnum,

    description: z.string()
      .max(500, '描述不能超过500字符')
      .optional(),

    tags: z.string()
      .transform((str) => {
        if (!str) return [];
        return str.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
      })
      .pipe(
        z.array(z.string())
          .max(10, '标签数量不能超过10个')
          .refine((tags) => tags.every(tag => tag.length <= 50), {
            message: '每个标签不能超过50字符'
          })
      )
      .optional()
      .default([])
  })
});

// 多文件上传验证
export const uploadMultipleFilesSchema = z.object({
  body: z.object({
    fileType: fileTypeEnum,

    description: z.string()
      .max(500, '描述不能超过500字符')
      .optional(),

    tags: z.string()
      .transform((str) => {
        if (!str) return [];
        return str.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
      })
      .pipe(
        z.array(z.string())
          .max(10, '标签数量不能超过10个')
          .refine((tags) => tags.every(tag => tag.length <= 50), {
            message: '每个标签不能超过50字符'
          })
      )
      .optional()
      .default([])
  })
});

// 文件列表查询验证
export const getFilesQuerySchema = z.object({
  query: z.object({
    fileType: fileTypeEnum.optional(),

    page: z.string()
      .default('1')
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: '页码必须是大于0的数字'
      }),

    limit: z.string()
      .default('20')
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0 && val <= 100, {
        message: '每页数量必须是1-100之间的数字'
      }),

    search: z.string()
      .max(100, '搜索关键词不能超过100字符')
      .optional()
  })
});

// 文件ID参数验证
export const fileIdParamSchema = z.object({
  params: z.object({
    fileId: z.string({ message: '文件ID必填' })
      .trim()
      .min(24, '文件ID格式无效')
      .max(24, '文件ID格式无效')
      .regex(/^[0-9a-fA-F]{24}$/, '文件ID必须是有效的ObjectId')
  })
});

// 更新文件元数据验证
export const updateFileMetadataSchema = z.object({
  params: z.object({
    fileId: z.string({ message: '文件ID必填' })
      .trim()
      .min(24, '文件ID格式无效')
      .max(24, '文件ID格式无效')
      .regex(/^[0-9a-fA-F]{24}$/, '文件ID必须是有效的ObjectId')
  }),

  body: z.object({
    description: z.string()
      .max(500, '描述不能超过500字符')
      .optional(),

    tags: z.array(z.string())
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
export const uploadAvatarSchema = z.object({
  body: z.object({
    description: z.string()
      .max(200, '头像描述不能超过200字符')
      .optional()
  })
});

// 存储统计查询验证
export const storageStatsQuerySchema = z.object({
  query: z.object({
    detailed: z.string()
      .optional()
      .transform((val) => val === 'true')
      .default(false)
  })
});

// 文件搜索验证
export const searchFilesQuerySchema = z.object({
  query: z.object({
    q: z.string({ message: '搜索关键词必填' })
      .min(1, '搜索关键词不能为空')
      .max(100, '搜索关键词不能超过100字符'),

    fileType: fileTypeEnum.optional(),

    page: z.string()
      .default('1')
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: '页码必须是大于0的数字'
      }),

    limit: z.string()
      .default('20')
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0 && val <= 100, {
        message: '每页数量必须是1-100之间的数字'
      }),

    sortBy: z.enum(['createdAt', 'size', 'name'], {
      message: '排序字段必须是: createdAt, size, name 之一'
    }).default('createdAt'),

    sortOrder: z.enum(['asc', 'desc'], {
      message: '排序方向必须是: asc, desc 之一'
    }).default('desc')
  })
});

// 批量删除文件验证
export const batchDeleteFilesSchema = z.object({
  body: z.object({
    fileIds: z.array(
      z.string()
        .trim()
        .min(24, '文件ID格式无效')
        .max(24, '文件ID格式无效')
        .regex(/^[0-9a-fA-F]{24}$/, '文件ID必须是有效的ObjectId')
    )
    .min(1, '至少需要选择一个文件')
    .max(50, '一次最多删除50个文件')
  })
});

// 文件下载验证
export const downloadFileParamSchema = z.object({
  params: z.object({
    fileId: z.string({ message: '文件ID必填' })
      .trim()
      .min(24, '文件ID格式无效')
      .max(24, '文件ID格式无效')
      .regex(/^[0-9a-fA-F]{24}$/, '文件ID必须是有效的ObjectId')
  }),

  query: z.object({
    download: z.string()
      .optional()
      .transform((val) => val === 'true')
      .default(false)
  })
});