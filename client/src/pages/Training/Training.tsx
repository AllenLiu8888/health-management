import React, { useState } from 'react';
import { Layout, Card, Button, Input, LoadingSpinner } from '@/components';
import { TrainingChart } from '@/components/charts';
import { useAuth } from '@/contexts/AuthContext';
import {
  useTrainingRecords,
  useCreateTrainingRecord,
  useDeleteTrainingRecord,
} from '@/hooks/useHealth';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { TrainingFormData, Exercise } from '@/types/health.types';

// Exercise schema
const exerciseSchema = z.object({
  name: z.string().min(1, '运动名称不能为空').max(100, '运动名称不能超过100字符'),
  sets: z.number().min(1, '组数至少为1').max(50, '组数不能超过50').optional(),
  reps: z.number().min(1, '次数至少为1').max(1000, '次数不能超过1000').optional(),
  weight: z.number().min(0.5, '重量至少为0.5kg').max(500, '重量不能超过500kg').optional(),
  distance: z.number().min(0.1, '距离至少为0.1km').max(1000, '距离不能超过1000km').optional(),
  time: z.number().min(1, '时间至少为1秒').max(86400, '时间不能超过24小时').optional(),
});

// Training form schema
const trainingSchema = z.object({
  type: z.enum(['cardio', 'strength', 'flexibility', 'sports', 'other'], {
    required_error: '请选择训练类型',
  }),
  name: z.string().min(1, '训练名称不能为空').max(100, '训练名称不能超过100字符'),
  duration: z.number().min(1, '训练时长至少1分钟').max(480, '训练时长不能超过480分钟'),
  calories: z.number().min(1, '卡路里至少为1').max(2000, '卡路里不能超过2000').optional(),
  intensity: z.enum(['low', 'medium', 'high'], {
    required_error: '请选择训练强度',
  }),
  exercises: z.array(exerciseSchema).optional(),
  notes: z.string().max(500, '备注不能超过500字符').optional(),
  date: z.string().optional(),
});

type TrainingFormInputs = z.infer<typeof trainingSchema>;

const Training: React.FC = () => {
  const { user, logout } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState({ limit: 10, sort: 'desc' as const });

  // Data fetching
  const { data: trainingData, isLoading, error, refetch } = useTrainingRecords(query);

  // Mutations
  const createTrainingMutation = useCreateTrainingRecord();
  const deleteTrainingMutation = useDeleteTrainingRecord();

  // Form handling
  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TrainingFormInputs>({
    resolver: zodResolver(trainingSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      type: 'strength',
      intensity: 'medium',
      exercises: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'exercises',
  });

  const trainingType = watch('type');

  const onSubmit = async (data: TrainingFormInputs) => {
    try {
      // 如果没有运动项目，设置 exercises 为 undefined
      const submitData = {
        ...data,
        exercises: data.exercises && data.exercises.length > 0 ? data.exercises : undefined,
      };
      await createTrainingMutation.mutateAsync(submitData);
      reset();
      setShowForm(false);
    } catch (error) {
      console.error('Failed to create training record:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('确定要删除这条训练记录吗？')) {
      try {
        await deleteTrainingMutation.mutateAsync(id);
      } catch (error) {
        console.error('Failed to delete training record:', error);
      }
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) {
      return `${hours}小时${minutes}分钟`;
    }
    if (minutes > 0) {
      return `${minutes}分钟${secs}秒`;
    }
    return `${secs}秒`;
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      cardio: '有氧运动',
      strength: '力量训练',
      flexibility: '柔韧性训练',
      sports: '球类运动',
      other: '其他',
    };
    return labels[type] || type;
  };

  const getIntensityLabel = (intensity: string) => {
    const labels: Record<string, string> = {
      low: '低强度',
      medium: '中等强度',
      high: '高强度',
    };
    return labels[intensity] || intensity;
  };

  const getIntensityColor = (intensity: string) => {
    const colors: Record<string, string> = {
      low: 'text-green-600 bg-green-100',
      medium: 'text-yellow-600 bg-yellow-100',
      high: 'text-red-600 bg-red-100',
    };
    return colors[intensity] || 'text-gray-600 bg-gray-100';
  };

  if (error) {
    return (
      <Layout user={user} onLogout={logout}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">训练记录</h1>
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <p className="text-red-600">加载数据失败，请稍后重试</p>
              <Button onClick={() => refetch()} variant="outline" className="mt-4">
                重新加载
              </Button>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout user={user} onLogout={logout}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">训练记录</h1>
            <p className="mt-2 text-gray-600">记录和追踪您的训练数据</p>
          </div>
          <Button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center space-x-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            <span>添加记录</span>
          </Button>
        </div>

        {/* Chart */}
        {trainingData?.data && trainingData.data.length > 0 && (
          <div className="mb-8">
            <TrainingChart data={trainingData.data} />
          </div>
        )}

        {/* Add Record Form */}
        {showForm && (
          <Card className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">添加训练记录</h3>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    训练类型 <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...register('type')}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="strength">力量训练</option>
                    <option value="cardio">有氧运动</option>
                    <option value="flexibility">柔韧性训练</option>
                    <option value="sports">球类运动</option>
                    <option value="other">其他</option>
                  </select>
                  {errors.type && (
                    <p className="mt-1 text-sm text-red-600">{errors.type.message}</p>
                  )}
                </div>

                <Input
                  {...register('name')}
                  label="训练名称"
                  placeholder="例如：胸肌训练"
                  error={errors.name?.message}
                  required
                />

                <Input
                  {...register('duration', { valueAsNumber: true })}
                  type="number"
                  step="1"
                  label="训练时长 (分钟)"
                  placeholder="60"
                  error={errors.duration?.message}
                  required
                />

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    训练强度 <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...register('intensity')}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="low">低强度</option>
                    <option value="medium">中等强度</option>
                    <option value="high">高强度</option>
                  </select>
                  {errors.intensity && (
                    <p className="mt-1 text-sm text-red-600">{errors.intensity.message}</p>
                  )}
                </div>

                <Input
                  {...register('calories', { valueAsNumber: true })}
                  type="number"
                  step="1"
                  label="消耗卡路里"
                  placeholder="500"
                  error={errors.calories?.message}
                />

                <Input
                  {...register('date')}
                  type="date"
                  label="训练日期"
                  error={errors.date?.message}
                />
              </div>

              {/* Exercises Section */}
              {trainingType === 'strength' && (
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-md font-medium text-gray-900">运动项目（可选）</h4>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        append({
                          name: '',
                          sets: undefined,
                          reps: undefined,
                          weight: undefined,
                        })
                      }
                    >
                      + 添加运动
                    </Button>
                  </div>

                  {fields.map((field, index) => (
                    <div
                      key={field.id}
                      className="border border-gray-200 rounded-lg p-4 mb-4 bg-gray-50"
                    >
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-sm font-medium text-gray-700">运动 {index + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => remove(index)}
                        >
                          删除
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                        <Input
                          {...register(`exercises.${index}.name` as const)}
                          label="运动名称"
                          placeholder="例如：卧推"
                          error={errors.exercises?.[index]?.name?.message}
                          required
                        />

                        <Input
                          {...register(`exercises.${index}.sets` as const, { valueAsNumber: true })}
                          type="number"
                          step="1"
                          label="组数"
                          placeholder="3"
                          error={errors.exercises?.[index]?.sets?.message}
                        />

                        <Input
                          {...register(`exercises.${index}.reps` as const, { valueAsNumber: true })}
                          type="number"
                          step="1"
                          label="次数"
                          placeholder="10"
                          error={errors.exercises?.[index]?.reps?.message}
                        />

                        <Input
                          {...register(`exercises.${index}.weight` as const, { valueAsNumber: true })}
                          type="number"
                          step="0.5"
                          label="重量 (kg)"
                          placeholder="60"
                          error={errors.exercises?.[index]?.weight?.message}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <Input
                {...register('notes')}
                label="备注"
                placeholder="记录一些备注信息..."
                error={errors.notes?.message}
              />

              <div className="flex space-x-3">
                <Button
                  type="submit"
                  loading={isSubmitting || createTrainingMutation.isPending}
                  disabled={isSubmitting || createTrainingMutation.isPending}
                >
                  保存
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowForm(false);
                    reset();
                  }}
                >
                  取消
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Records List */}
        <Card>
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-gray-900">历史记录</h3>
            <div className="flex items-center space-x-2">
              <select
                value={query.limit}
                onChange={(e) => setQuery({ ...query, limit: Number(e.target.value) })}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm"
              >
                <option value={10}>显示 10 条</option>
                <option value={20}>显示 20 条</option>
                <option value={50}>显示 50 条</option>
              </select>
              <select
                value={query.sort}
                onChange={(e) => setQuery({ ...query, sort: e.target.value as 'asc' | 'desc' })}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm"
              >
                <option value="desc">最新优先</option>
                <option value="asc">最早优先</option>
              </select>
            </div>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner size="lg" />
            </div>
          ) : !trainingData?.data.length ? (
            <div className="text-center py-8">
              <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="text-gray-500">暂无训练记录</p>
              <p className="text-sm text-gray-400 mt-1">点击"添加记录"开始记录您的训练</p>
            </div>
          ) : (
            <div className="space-y-4">
              {trainingData.data.map((record) => (
                <div
                  key={record.id}
                  className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h4 className="text-lg font-semibold text-gray-900">{record.name}</h4>
                        <span className="text-sm text-gray-500">{getTypeLabel(record.type)}</span>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getIntensityColor(
                            record.intensity
                          )}`}
                        >
                          {getIntensityLabel(record.intensity)}
                        </span>
                      </div>

                      <div className="flex items-center space-x-4 text-sm text-gray-600 mb-3">
                        <span>{formatDate(record.date)}</span>
                        <span>时长: {record.duration} 分钟</span>
                        {record.calories && <span>消耗: {record.calories} 卡路里</span>}
                      </div>

                      {record.exercises && record.exercises.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <p className="text-sm font-medium text-gray-700 mb-2">运动项目:</p>
                          <div className="space-y-2">
                            {record.exercises.map((exercise, idx) => (
                              <div key={idx} className="text-sm text-gray-600">
                                <span className="font-medium">{exercise.name}</span>
                                {exercise.sets && <span className="ml-2">{exercise.sets} 组</span>}
                                {exercise.reps && <span className="ml-2">{exercise.reps} 次</span>}
                                {exercise.weight && <span className="ml-2">{exercise.weight} kg</span>}
                                {exercise.distance && <span className="ml-2">{exercise.distance} km</span>}
                                {exercise.time && <span className="ml-2">{formatTime(exercise.time)}</span>}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {record.notes && (
                        <p className="text-sm text-gray-600 mt-3">{record.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center space-x-2 ml-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(record.id)}
                        disabled={deleteTrainingMutation.isPending}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </Layout>
  );
};

export default Training;

