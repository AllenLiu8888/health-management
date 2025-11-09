import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/contexts/AuthContext';
import { Button, Input, Card } from '@/components';

// Register form schema
const registerSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
  password: z.string()
    .min(8, '密码至少需要8位字符')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 
      '密码必须包含大小写字母、数字和特殊字符'),
  confirmPassword: z.string(),
  nickname: z.string().min(2, '昵称至少2位字符').max(50, '昵称最多50位字符').optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  age: z.number().int().min(13, '年龄至少13岁').max(120, '年龄最多120岁').optional(),
  height: z.number().min(50, '身高至少50cm').max(250, '身高最多250cm').optional(),
  targetWeight: z.number().min(30, '目标体重至少30kg').max(300, '目标体重最多300kg').optional(),
  acceptTerms: z.boolean().refine(val => val === true, {
    message: '请同意服务条款和隐私政策',
  }),
}).refine(data => data.password === data.confirmPassword, {
  message: '两次输入的密码不一致',
  path: ['confirmPassword'],
});

type RegisterFormData = z.infer<typeof registerSchema>;

const Register: React.FC = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register: registerUser, error, clearError, isLoading } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setIsSubmitting(true);
      clearError();

      // Prepare data for API (matching backend schema)
      const userData: any = {
        email: data.email.toLowerCase(),
        password: data.password,
      };

      // Add optional profile fields only if they exist
      const profileFields: any = {};
      if (data.nickname) profileFields.nickname = data.nickname;
      if (data.gender) profileFields.gender = data.gender;
      if (data.age !== undefined && data.age !== null) profileFields.age = data.age;
      if (data.height !== undefined && data.height !== null) profileFields.height = data.height;
      if (data.targetWeight !== undefined && data.targetWeight !== null) profileFields.targetWeight = data.targetWeight;

      // Only add profile if it has at least one field
      if (Object.keys(profileFields).length > 0) {
        userData.profile = profileFields;
      }

      console.log('Registering user with data:', { ...userData, password: '***' });
      await registerUser(userData);
      console.log('Registration successful');

      // Redirect to dashboard after successful registration
      navigate('/dashboard', { replace: true });
    } catch (error) {
      // Error handled by auth context
      console.error('Registration error:', error);
      if (error instanceof Error) {
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Header */}
        <div className="flex justify-center">
          <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-xl">H</span>
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-bold text-gray-900">
          创建您的账户
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          已有账户？{' '}
          <Link
            to="/login"
            className="font-medium text-blue-600 hover:text-blue-500"
          >
            立即登录
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Card className="py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
            {/* Error message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <div className="flex">
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">
                      注册失败
                    </h3>
                    <div className="mt-2 text-sm text-red-700">
                      {error}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Basic Info */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900">基本信息</h3>

              <Input
                {...register('email')}
                type="email"
                label="邮箱地址"
                placeholder="请输入邮箱地址"
                error={errors.email?.message}
                autoComplete="email"
                autoFocus
              />

              <Input
                {...register('password')}
                type="password"
                label="密码"
                placeholder="至少8位，包含大小写字母、数字和特殊字符"
                error={errors.password?.message}
                autoComplete="new-password"
              />

              <Input
                {...register('confirmPassword')}
                type="password"
                label="确认密码"
                placeholder="请再次输入密码"
                error={errors.confirmPassword?.message}
                autoComplete="new-password"
              />
            </div>

            {/* Personal Info */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900">个人信息 (可选)</h3>

              <Input
                {...register('nickname')}
                label="昵称"
                placeholder="请输入昵称"
                error={errors.nickname?.message}
              />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    性别
                  </label>
                  <select
                    {...register('gender')}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">选择性别</option>
                    <option value="male">男</option>
                    <option value="female">女</option>
                    <option value="other">其他</option>
                  </select>
                </div>

                <Input
                  {...register('age', { valueAsNumber: true })}
                  type="number"
                  label="年龄"
                  placeholder="13-120"
                  error={errors.age?.message}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  {...register('height', { valueAsNumber: true })}
                  type="number"
                  label="身高 (cm)"
                  placeholder="170"
                  error={errors.height?.message}
                />

                <Input
                  {...register('targetWeight', { valueAsNumber: true })}
                  type="number"
                  label="目标体重 (kg)"
                  placeholder="70"
                  error={errors.targetWeight?.message}
                />
              </div>
            </div>

            {/* Terms and conditions */}
            <div className="flex items-start">
              <div className="flex items-center h-5">
                <input
                  {...register('acceptTerms')}
                  id="accept-terms"
                  type="checkbox"
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
              </div>
              <div className="ml-3 text-sm">
                <label htmlFor="accept-terms" className="text-gray-600">
                  我同意{' '}
                  <Link to="/terms" className="text-blue-600 hover:text-blue-500">
                    服务条款
                  </Link>{' '}
                  和{' '}
                  <Link to="/privacy" className="text-blue-600 hover:text-blue-500">
                    隐私政策
                  </Link>
                </label>
                {errors.acceptTerms && (
                  <p className="mt-1 text-sm text-red-600">{errors.acceptTerms.message}</p>
                )}
              </div>
            </div>

            {/* Submit button */}
            <Button
              type="submit"
              fullWidth
              loading={isSubmitting || isLoading}
              disabled={isSubmitting || isLoading}
            >
              创建账户
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default Register;