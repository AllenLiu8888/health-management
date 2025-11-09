import React, { useState } from 'react';
import { Layout, Card, Button, Input, LoadingSpinner } from '@/components';
import { WeightChart } from '@/components/charts';
import { useAuth } from '@/contexts/AuthContext';
import { useWeightRecords, useCreateWeightRecord, useDeleteWeightRecord } from '@/hooks/useHealth';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { WeightFormData } from '@/types/health.types';

// Weight form schema
const weightSchema = z.object({
  weight: z.number().min(30, '体重不能小于30kg').max(300, '体重不能大于300kg'),
  bodyFatPercentage: z.number().min(5, '体脂率不能小于5%').max(50, '体脂率不能大于50%').optional(),
  muscleMass: z.number().min(10, '肌肉量不能小于10kg').max(100, '肌肉量不能大于100kg').optional(),
  notes: z.string().max(500, '备注不能超过500字符').optional(),
  date: z.string().optional(),
});

type WeightFormInputs = z.infer<typeof weightSchema>;

const Weight: React.FC = () => {
  const { user, logout } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState({ limit: 10, sort: 'desc' as const });

  // Data fetching
  const { data: weightData, isLoading, error, refetch } = useWeightRecords(query);

  // Mutations
  const createWeightMutation = useCreateWeightRecord();
  const deleteWeightMutation = useDeleteWeightRecord();

  // Form handling
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<WeightFormInputs>({
    resolver: zodResolver(weightSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
    },
  });

  const onSubmit = async (data: WeightFormInputs) => {
    try {
      await createWeightMutation.mutateAsync(data);
      reset();
      setShowForm(false);
    } catch (error) {
      console.error('Failed to create weight record:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('确定要删除这条体重记录吗？')) {
      try {
        await deleteWeightMutation.mutateAsync(id);
      } catch (error) {
        console.error('Failed to delete weight record:', error);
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

  const getBMIStatus = (bmi?: number) => {
    if (!bmi) return { text: '未知', color: 'gray' };
    if (bmi < 18.5) return { text: '偏瘦', color: 'blue' };
    if (bmi < 24) return { text: '正常', color: 'green' };
    if (bmi < 28) return { text: '超重', color: 'yellow' };
    return { text: '肥胖', color: 'red' };
  };

  if (error) {
    return (
      <Layout user={user} onLogout={logout}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">体重记录</h1>
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <p className="text-red-600">加载数据失败，请稍后重试</p>
              <Button
                onClick={() => refetch()}
                variant="outline"
                className="mt-4"
              >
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
            <h1 className="text-3xl font-bold text-gray-900">体重记录</h1>
            <p className="mt-2 text-gray-600">
              记录和追踪您的体重变化
            </p>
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
        {weightData?.data && weightData.data.length > 0 && (
          <div className="mb-8">
            <WeightChart data={weightData.data} />
          </div>
        )}

        {/* Add Record Form */}
        {showForm && (
          <Card className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">添加体重记录</h3>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  {...register('weight', { valueAsNumber: true })}
                  type="number"
                  step="0.1"
                  label="体重 (kg)"
                  placeholder="70.0"
                  error={errors.weight?.message}
                  required
                />

                <Input
                  {...register('date')}
                  type="date"
                  label="记录日期"
                  error={errors.date?.message}
                />

                <Input
                  {...register('bodyFatPercentage', { valueAsNumber: true })}
                  type="number"
                  step="0.1"
                  label="体脂率 (%)"
                  placeholder="15.0"
                  error={errors.bodyFatPercentage?.message}
                />

                <Input
                  {...register('muscleMass', { valueAsNumber: true })}
                  type="number"
                  step="0.1"
                  label="肌肉量 (kg)"
                  placeholder="55.0"
                  error={errors.muscleMass?.message}
                />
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
                  loading={isSubmitting || createWeightMutation.isPending}
                  disabled={isSubmitting || createWeightMutation.isPending}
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
          ) : ((weightData?.data?.length ?? 0) === 0) ? (
            <div className="text-center py-8">
              <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="text-gray-500">暂无体重记录</p>
              <p className="text-sm text-gray-400 mt-1">点击"添加记录"开始记录您的体重</p>
            </div>
          ) : (
            <div className="space-y-4">
              {weightData.data.map((record) => {
                const bmiStatus = getBMIStatus(record.bmi);
                return (
                  <div
                    key={record.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center space-x-4 mb-2">
                          <div>
                            <span className="text-2xl font-bold text-gray-900">{record.weight}</span>
                            <span className="text-gray-500 ml-1">kg</span>
                          </div>
                          {record.bmi && (
                            <div className="text-sm">
                              <span className="text-gray-500">BMI: </span>
                              <span
                                className={`font-medium ${
                                  bmiStatus.color === 'green' ? 'text-green-600' :
                                  bmiStatus.color === 'yellow' ? 'text-yellow-600' :
                                  bmiStatus.color === 'red' ? 'text-red-600' :
                                  bmiStatus.color === 'blue' ? 'text-blue-600' : 'text-gray-600'
                                }`}
                              >
                                {record.bmi} ({bmiStatus.text})
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center space-x-4 text-sm text-gray-600 mb-2">
                          <span>{formatDate(record.date)}</span>
                          {record.bodyFatPercentage && (
                            <span>体脂率: {record.bodyFatPercentage}%</span>
                          )}
                          {record.muscleMass && (
                            <span>肌肉量: {record.muscleMass}kg</span>
                          )}
                        </div>

                        {record.notes && (
                          <p className="text-sm text-gray-600">{record.notes}</p>
                        )}
                      </div>

                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(record.id)}
                          disabled={deleteWeightMutation.isPending}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </Layout>
  );
};

export default Weight;