"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPasswordSchema = exports.changePasswordSchema = exports.loginUserSchema = exports.getUserSchema = exports.updateUserSchema = exports.createUserSchema = void 0;
const zod_1 = require("zod");
exports.createUserSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string()
            .email('请输入有效的邮箱地址')
            .toLowerCase(),
        password: zod_1.z.string()
            .min(8, '密码至少需要8位字符')
            .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, '密码必须包含大小写字母、数字和特殊字符'),
        profile: zod_1.z.object({
            nickname: zod_1.z.string().min(2).max(50).optional(),
            gender: zod_1.z.enum(['male', 'female', 'other']).optional(),
            age: zod_1.z.number().int().min(13).max(120).optional(),
            height: zod_1.z.number().min(50).max(250).optional(),
            targetWeight: zod_1.z.number().min(30).max(300).optional(),
        }).optional(),
        settings: zod_1.z.object({
            weightUnit: zod_1.z.enum(['kg', 'lb']).optional(),
            heightUnit: zod_1.z.enum(['cm', 'inch']).optional(),
            timezone: zod_1.z.string().optional(),
            language: zod_1.z.string().optional(),
        }).optional(),
    })
});
exports.updateUserSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^[0-9a-fA-F]{24}$/, '无效的用户ID格式'),
    }),
    body: zod_1.z.object({
        profile: zod_1.z.object({
            nickname: zod_1.z.string().min(2).max(50).optional(),
            gender: zod_1.z.enum(['male', 'female', 'other']).optional(),
            age: zod_1.z.number().int().min(13).max(120).optional(),
            height: zod_1.z.number().min(50).max(250).optional(),
            targetWeight: zod_1.z.number().min(30).max(300).optional(),
        }).optional(),
        settings: zod_1.z.object({
            weightUnit: zod_1.z.enum(['kg', 'lb']).optional(),
            heightUnit: zod_1.z.enum(['cm', 'inch']).optional(),
            timezone: zod_1.z.string().optional(),
            language: zod_1.z.string().optional(),
        }).optional(),
    })
});
exports.getUserSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^[0-9a-fA-F]{24}$/, '无效的用户ID格式'),
    })
});
exports.loginUserSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email('请输入有效的邮箱地址').toLowerCase(),
        password: zod_1.z.string().min(1, '请输入密码'),
    })
});
exports.changePasswordSchema = zod_1.z.object({
    body: zod_1.z.object({
        currentPassword: zod_1.z.string().min(1, '请输入当前密码'),
        newPassword: zod_1.z.string()
            .min(8, '密码至少需要8位字符')
            .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, '密码必须包含大小写字母、数字和特殊字符'),
    })
});
exports.resetPasswordSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email('请输入有效的邮箱地址').toLowerCase(),
    })
});
