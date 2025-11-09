import React, { useState } from 'react';
import { Layout, Card, Button, Input, LoadingSpinner } from '@/components';
import { SleepChart } from '@/components/charts';
import { useAuth } from '@/contexts/AuthContext';
import {
  useSleepRecords,
  useCreateSleepRecord,
  useDeleteSleepRecord,
} from '@/hooks/useHealth';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { SleepFormData } from '@/types/health.types';

// Sleep form schema
const sleepSchema = z.object({
  bedTime: z.string().min(1, '上床时间是必填项'),
  sleepTime: z.string().optional(),
  wakeTime: z.string().min(1, '起床时间是必填项'),
  quality: z.enum(['poor', 'fair', 'good', 'excellent'], {
    required_error: '请选择睡眠质量',
  }),
  mood: z.enum(['bad', 'neutral', 'good', 'great'], {
    required_error: '请选择起床心情',
  }),
  notes: z.string().max(500, '备注不能超过500字符').optional(),
  date: z.string().optional(),
}).refine(
  (data) => {
    if (!data.bedTime || !data.wakeTime) return true;
    const bedTime = new Date(data.bedTime);
    const wakeTime = new Date(data.wakeTime);
    return wakeTime > bedTime;
  },
  { message: '起床时间必须在上床时间之后', path: ['wakeTime'] }
).refine(
  (data) => {
    if (!data.sleepTime || !data.bedTime) return true;
    const bedTime = new Date(data.bedTime);
    const sleepTime = new Date(data.sleepTime);
    return sleepTime >= bedTime;
  },
  { message: '入睡时间必须在上床时间之后', path: ['sleepTime'] }
);

type SleepFormInputs = z.infer<typeof sleepSchema>;

const Sleep: React.FC = () => {
  const { user, logout } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState({ limit: 10, sort: 'desc' as const });

  // Data fetching
  const { data: sleepData, isLoading, error, refetch } = useSleepRecords(query);

  // Mutations
  const createSleepMutation = useCreateSleepRecord();
  const deleteSleepMutation = useDeleteSleepRecord();

  // Form handling
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SleepFormInputs>({
    resolver: zodResolver(sleepSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      quality: 'good',
      mood: 'neutral',
    },
  });

  const bedTime = watch('bedTime');
  const wakeTime = watch('wakeTime');

  // Calculate duration
  const calculateDuration = () => {
    if (!bedTime || !wakeTime) return null;
    const bed = new Date(bedTime);
    const wake = new Date(wakeTime);
    const diffMs = wake.getTime() - bed.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    return diffMins;
  };

  const duration = calculateDuration();

  const onSubmit = async (data: SleepFormInputs) => {
    try {
      // Calculate duration if not provided
      const submitData: SleepFormData = {
        ...data,
        duration: duration || undefined,
      };
      await createSleepMutation.mutateAsync(submitData);
      reset();
      setShowForm(false);
    } catch (error) {
      console.error('Failed to create sleep record:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('确定要删除这条作息记录吗？')) {
      try {
        await deleteSleepMutation.mutateAsync(id);
      } catch (error) {
        console.error('Failed to delete sleep record:', error);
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

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}小时${mins}分钟`;
    }
    return `${mins}分钟`;
  };

  const getQualityLabel = (quality: string) => {
    const labels: Record<string, string> = {
      poor: '很差',
      fair: '一般',
      good: '良好',
      excellent: '优秀',
    };
    return labels[quality] || quality;
  };

  const getQualityColor = (quality: string) => {
    const colors: Record<string, string> = {
      poor: 'text-red-600 bg-red-100',
      fair: 'text-yellow-600 bg-yellow-100',
      good: 'text-green-600 bg-green-100',
      excellent: 'text-blue-600 bg-blue-100',
    };
    return colors[quality] || 'text-gray-600 bg-gray-100';
  };

  const getMoodLabel = (mood: string) => {
    const labels: Record<string, string> = {
      bad: '😞 差',
      neutral: '😐 一般',
      good: '😊 好',
      great: '😄 很好',
    };
    return labels[mood] || mood;
  };

  const getMoodColor = (mood: string) => {
    const colors: Record<string, string> = {
      bad: 'text-red-600 bg-red-100',
      neutral: 'text-gray-600 bg-gray-100',
      good: 'text-green-600 bg-green-100',
      great: 'text-blue-600 bg-blue-100',
    };
    return colors[mood] || 'text-gray-600 bg-gray-100';
  };

  if (error) {
    return (
      <Layout user={user} onLogout={logout}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">作息记录</h1>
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
            <h1 className="text-3xl font-bold text-gray-900">作息记录</h1>
            <p className="mt-2 text-gray-600">记录和追踪您的睡眠情况</p>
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
        {sleepData?.data && sleepData.data.length > 0 && (
          <div className="mb-8">
            <SleepChart data={sleepData.data} />
          </div>
        )}

        {/* Add Record Form */}
        {showForm && (
          <Card className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">添加作息记录</h3>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  {...register('date')}
                  type="date"
                  label="记录日期"
                  error={errors.date?.message}
                />

                <Input
                  {...register('bedTime')}
                  type="datetime-local"
                  label="上床时间"
                  error={errors.bedTime?.message}
                  required
                />

                <Input
                  {...register('sleepTime')}
                  type="datetime-local"
                  label="入睡时间（可选）"
                  error={errors.sleepTime?.message}
                />

                <Input
                  {...register('wakeTime')}
                  type="datetime-local"
                  label="起床时间"
                  error={errors.wakeTime?.message}
                  required
                />

                {duration !== null && duration > 0 && (
                  <div className="md:col-span-2">
                    <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                      <p className="text-sm text-blue-800">
                        <span className="font-medium">预计睡眠时长：</span>
                        {formatDuration(duration)}
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    睡眠质量 <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...register('quality')}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="poor">很差</option>
                    <option value="fair">一般</option>
                    <option value="good">良好</option>
                    <option value="excellent">优秀</option>
                  </select>
                  {errors.quality && (
                    <p className="mt-1 text-sm text-red-600">{errors.quality.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    起床心情 <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...register('mood')}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="bad">😞 差</option>
                    <option value="neutral">😐 一般</option>
                    <option value="good">😊 好</option>
                    <option value="great">😄 很好</option>
                  </select>
                  {errors.mood && (
                    <p className="mt-1 text-sm text-red-600">{errors.mood.message}</p>
                  )}
                </div>
              </div>

              <Input
                {...register('notes')}
                label="备注"
                placeholder="记录一些备注信息..."
                error={errors.notes?.message}
              />

              <div className="flex space-x-3">
                <Button
                  type="submit"
                  loading={isSubmitting || createSleepMutation.isPending}
                  disabled={isSubmitting || createSleepMutation.isPending}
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
          ) : !sleepData?.data.length ? (
            <div className="text-center py-8">
              <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="text-gray-500">暂无作息记录</p>
              <p className="text-sm text-gray-400 mt-1">点击"添加记录"开始记录您的作息</p>
            </div>
          ) : (
            <div className="space-y-4">
              {sleepData.data.map((record) => (
                <div
                  key={record.id}
                  className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-3">
                        <span className="text-sm font-medium text-gray-500">
                          {formatDate(record.date)}
                        </span>
                        {record.duration && (
                          <span className="text-sm text-gray-600">
                            睡眠时长: {formatDuration(record.duration)}
                          </span>
                        )}
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getQualityColor(
                            record.quality
                          )}`}
                        >
                          {getQualityLabel(record.quality)}
                        </span>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getMoodColor(
                            record.mood
                          )}`}
                        >
                          {getMoodLabel(record.mood)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm text-gray-600">
                        <div>
                          <span className="font-medium">上床时间：</span>
                          {formatDateTime(record.bedTime)}
                        </div>
                        {record.sleepTime && (
                          <div>
                            <span className="font-medium">入睡时间：</span>
                            {formatDateTime(record.sleepTime)}
                          </div>
                        )}
                        <div>
                          <span className="font-medium">起床时间：</span>
                          {formatDateTime(record.wakeTime)}
                        </div>
                      </div>

                      {record.notes && (
                        <p className="text-sm text-gray-600 mt-3">{record.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center space-x-2 ml-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(record.id)}
                        disabled={deleteSleepMutation.isPending}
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

export default Sleep;

