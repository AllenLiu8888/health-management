import { z } from 'zod';

export const createUserSchema = z.object({
  body: z.object({
    email: z.string()
      .email('请输入有效的邮箱地址')
      .toLowerCase(),
    password: z.string()
      .min(8, '密码至少需要8位字符')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
        '密码必须包含大小写字母、数字和特殊字符'),
    profile: z.object({
      nickname: z.string().min(2).max(50).optional(),
      gender: z.enum(['male', 'female', 'other']).optional(),
      age: z.number().int().min(13).max(120).optional(),
      height: z.number().min(50).max(250).optional(),
      targetWeight: z.number().min(30).max(300).optional(),
    }).optional(),
    settings: z.object({
      weightUnit: z.enum(['kg', 'lb']).optional(),
      heightUnit: z.enum(['cm', 'inch']).optional(),
      timezone: z.string().optional(),
      language: z.string().optional(),
    }).optional(),
  })
});

export const updateUserSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, '无效的用户ID格式'),
  }),
  body: z.object({
    profile: z.object({
      nickname: z.string().min(2).max(50).optional(),
      gender: z.enum(['male', 'female', 'other']).optional(),
      age: z.number().int().min(13).max(120).optional(),
      height: z.number().min(50).max(250).optional(),
      targetWeight: z.number().min(30).max(300).optional(),
    }).optional(),
    settings: z.object({
      weightUnit: z.enum(['kg', 'lb']).optional(),
      heightUnit: z.enum(['cm', 'inch']).optional(),
      timezone: z.string().optional(),
      language: z.string().optional(),
    }).optional(),
  })
});

export const getUserSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, '无效的用户ID格式'),
  })
});

export const loginUserSchema = z.object({
  body: z.object({
    email: z.string().email('请输入有效的邮箱地址').toLowerCase(),
    password: z.string().min(1, '请输入密码'),
  })
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, '请输入当前密码'),
    newPassword: z.string()
      .min(8, '密码至少需要8位字符')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
        '密码必须包含大小写字母、数字和特殊字符'),
  })
});

// 刷新令牌验证
export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'refreshToken 必填')
  })
});
export const resetPasswordSchema = z.object({
  body: z.object({
    email: z.string().email('请输入有效的邮箱地址').toLowerCase(),
  })
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type GetUserInput = z.infer<typeof getUserSchema>;
export type LoginUserInput = z.infer<typeof loginUserSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;