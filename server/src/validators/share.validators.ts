import { z } from 'zod';

// 分享数据类型枚举
const dataTypeEnum = z.enum(['weight', 'measurements', 'training', 'sleep'], {
  message: '数据类型必须是: weight, measurements, training, sleep 之一'
});

// 创建分享验证
export const createShareSchema = z.object({
  body: z.object({
    title: z.string({ message: '分享标题必填' })
    .trim()
    .min(1, '分享标题不能为空')
    .max(100, '分享标题不能超过100字符'),

    description: z.string()
      .trim()
      .max(500, '分享描述不能超过500字符')
      .optional(),

    dataTypes: z.array(dataTypeEnum, { message: '数据类型必填' })
    .min(1, '至少选择一种数据类型')
    .max(4, '最多选择4种数据类型'),

    dateRange: z.object({
      start: z.string({ message: '开始日期必填' })
      .refine((date) => !isNaN(Date.parse(date)), {
        message: '开始日期格式无效'
      })
      .transform((date) => new Date(date)),

      end: z.string({ message: '结束日期必填' })
      .refine((date) => !isNaN(Date.parse(date)), {
        message: '结束日期格式无效'
      })
      .transform((date) => new Date(date))
    }, { message: '日期范围必填' })
    .refine((dateRange) => dateRange.start < dateRange.end, {
      message: '开始日期必须早于结束日期'
    })
    .refine((dateRange) => {
      const maxDays = 365; // 最大365天
      const diffTime = dateRange.end.getTime() - dateRange.start.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= maxDays;
    }, {
      message: '日期范围不能超过365天'
    }),

    settings: z.object({
      isPublic: z.boolean({ message: '公开设置必填' }),

      allowDownload: z.boolean({ message: '下载权限设置必填' }),

      showPersonalInfo: z.boolean({ message: '个人信息显示设置必填' })
    }, { message: '分享设置必填' }),

    expiresAt: z.string()
      .refine((date) => !isNaN(Date.parse(date)), {
        message: '过期时间格式无效'
      })
      .transform((date) => new Date(date))
      .refine((date) => date > new Date(), {
        message: '过期时间必须在未来'
      })
      .optional()
  })
});

// 更新分享验证
export const updateShareSchema = z.object({
  body: z.object({
    title: z.string()
      .trim()
      .min(1, '分享标题不能为空')
      .max(100, '分享标题不能超过100字符')
      .optional(),

    description: z.string()
      .trim()
      .max(500, '分享描述不能超过500字符')
      .optional(),

    settings: z.object({
      isPublic: z.boolean().optional(),
      allowDownload: z.boolean().optional(),
      showPersonalInfo: z.boolean().optional()
    }).optional(),

    isActive: z.boolean().optional(),

    expiresAt: z.string()
      .refine((date) => !isNaN(Date.parse(date)), {
        message: '过期时间格式无效'
      })
      .transform((date) => new Date(date))
      .refine((date) => date > new Date(), {
        message: '过期时间必须在未来'
      })
      .optional()
  }).refine((data) => Object.keys(data).length > 0, {
    message: '至少需要提供一个字段进行更新'
  })
});

// 分享ID参数验证
export const shareIdParamSchema = z.object({
  params: z.object({
    shareId: z.string({ message: '分享ID必填' })
    .trim()
    .min(12, '分享ID长度必须为12位')
    .max(12, '分享ID长度必须为12位')
    .regex(/^[A-Za-z0-9]+$/, '分享ID只能包含字母和数字')
  })
});

// 分享列表查询验证
export const shareListQuerySchema = z.object({
  query: z.object({
    page: z.string()
      .default('1')
      .transform((val) => parseInt(val))
      .refine((val) => val > 0, '页码必须大于0'),

    limit: z.string()
      .default('10')
      .transform((val) => parseInt(val))
      .refine((val) => val > 0 && val <= 100, '每页数量必须在1-100之间'),

    isActive: z.enum(['true', 'false'])
      .transform((val) => val === 'true')
      .optional(),

    dataType: dataTypeEnum.optional(),

    sortBy: z.enum(['createdAt', 'accessCount', 'lastAccessed', 'title'])
      .default('createdAt'),

    sortOrder: z.enum(['asc', 'desc'])
      .default('desc')
  })
});

// 数据导出查询验证
export const shareDataQuerySchema = z.object({
  query: z.object({
    format: z.enum(['json', 'csv'])
      .default('json'),

    includeStats: z.enum(['true', 'false'])
      .default('false')
      .transform((val) => val === 'true')
  })
});