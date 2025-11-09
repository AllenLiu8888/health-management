import React, { useState } from 'react';
import { Layout, Card, Button, Input, LoadingSpinner } from '@/components';
import { MeasurementChart } from '@/components/charts';
import { useAuth } from '@/contexts/AuthContext';
import {
  useMeasurementRecords,
  useCreateMeasurementRecord,
  useDeleteMeasurementRecord,
} from '@/hooks/useHealth';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { MeasurementFormData } from '@/types/health.types';

// Measurement form schema
const measurementSchema = z.object({
  measurements: z.object({
    chest: z.number().min(10, '胸围不能小于10cm').max(200, '胸围不能大于200cm').optional(),
    waist: z.number().min(10, '腰围不能小于10cm').max(200, '腰围不能大于200cm').optional(),
    hip: z.number().min(10, '臀围不能小于10cm').max(200, '臀围不能大于200cm').optional(),
    thigh: z.number().min(10, '大腿围不能小于10cm').max(100, '大腿围不能大于100cm').optional(),
    arm: z.number().min(10, '臂围不能小于10cm').max(60, '臂围不能大于60cm').optional(),
    neck: z.number().min(10, '颈围不能小于10cm').max(60, '颈围不能大于60cm').optional(),
  }).refine(
    (data) => {
      return Object.values(data).some((value) => value !== undefined && value !== null);
    },
    { message: '至少需要输入一个围度数据' }
  ),
  notes: z.string().max(500, '备注不能超过500字符').optional(),
  date: z.string().optional(),
});

type MeasurementFormInputs = z.infer<typeof measurementSchema>;

const Measurements: React.FC = () => {
  const { user, logout } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState({ limit: 10, sort: 'desc' as const });

  // Data fetching
  const { data: measurementData, isLoading, error, refetch } = useMeasurementRecords(query);

  // Mutations
  const createMeasurementMutation = useCreateMeasurementRecord();
  const deleteMeasurementMutation = useDeleteMeasurementRecord();

  // Form handling
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MeasurementFormInputs>({
    resolver: zodResolver(measurementSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      measurements: {},
    },
  });

  const onSubmit = async (data: MeasurementFormInputs) => {
    try {
      await createMeasurementMutation.mutateAsync(data);
      reset();
      setShowForm(false);
    } catch (error) {
      console.error('Failed to create measurement record:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('确定要删除这条围度记录吗？')) {
      try {
        await deleteMeasurementMutation.mutateAsync(id);
      } catch (error) {
        console.error('Failed to delete measurement record:', error);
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

  const getMeasurementLabels = () => ({
    chest: '胸围',
    waist: '腰围',
    hip: '臀围',
    thigh: '大腿围',
    arm: '臂围',
    neck: '颈围',
  });

  const labels = getMeasurementLabels();

  if (error) {
    return (
      <Layout user={user} onLogout={logout}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">围度记录</h1>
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
            <h1 className="text-3xl font-bold text-gray-900">围度记录</h1>
            <p className="mt-2 text-gray-600">记录和追踪您的身体围度变化</p>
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
        {measurementData?.data && measurementData.data.length > 0 && (
          <div className="mb-8">
            <MeasurementChart data={measurementData.data} />
          </div>
        )}

        {/* Add Record Form */}
        {showForm && (
          <Card className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">添加围度记录</h3>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Input
                  {...register('measurements.chest', { valueAsNumber: true })}
                  type="number"
                  step="0.1"
                  label="胸围 (cm)"
                  placeholder="100.0"
                  error={errors.measurements?.chest?.message}
                />

                <Input
                  {...register('measurements.waist', { valueAsNumber: true })}
                  type="number"
                  step="0.1"
                  label="腰围 (cm)"
                  placeholder="80.0"
                  error={errors.measurements?.waist?.message}
                />

                <Input
                  {...register('measurements.hip', { valueAsNumber: true })}
                  type="number"
                  step="0.1"
                  label="臀围 (cm)"
                  placeholder="95.0"
                  error={errors.measurements?.hip?.message}
                />

                <Input
                  {...register('measurements.thigh', { valueAsNumber: true })}
                  type="number"
                  step="0.1"
                  label="大腿围 (cm)"
                  placeholder="55.0"
                  error={errors.measurements?.thigh?.message}
                />

                <Input
                  {...register('measurements.arm', { valueAsNumber: true })}
                  type="number"
                  step="0.1"
                  label="臂围 (cm)"
                  placeholder="35.0"
                  error={errors.measurements?.arm?.message}
                />

                <Input
                  {...register('measurements.neck', { valueAsNumber: true })}
                  type="number"
                  step="0.1"
                  label="颈围 (cm)"
                  placeholder="38.0"
                  error={errors.measurements?.neck?.message}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  {...register('date')}
                  type="date"
                  label="记录日期"
                  error={errors.date?.message}
                />

                <Input
                  {...register('notes')}
                  label="备注"
                  placeholder="记录一些备注信息..."
                  error={errors.notes?.message}
                />
              </div>

              {errors.measurements && typeof errors.measurements.message === 'string' && (
                <p className="text-sm text-red-600">{errors.measurements.message}</p>
              )}

              <div className="flex space-x-3">
                <Button
                  type="submit"
                  loading={isSubmitting || createMeasurementMutation.isPending}
                  disabled={isSubmitting || createMeasurementMutation.isPending}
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
          ) : !measurementData?.data.length ? (
            <div className="text-center py-8">
              <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="text-gray-500">暂无围度记录</p>
              <p className="text-sm text-gray-400 mt-1">点击"添加记录"开始记录您的围度</p>
            </div>
          ) : (
            <div className="space-y-4">
              {measurementData.data.map((record) => {
                const validMeasurements = Object.entries(record.measurements).filter(
                  ([_, value]) => value !== undefined && value !== null
                );

                return (
                  <div
                    key={record.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-sm font-medium text-gray-500">
                            {formatDate(record.date)}
                          </span>
                          {record.measurements.waist && record.measurements.hip && (
                            <span className="text-sm text-gray-600">
                              腰臀比: {(record.measurements.waist / record.measurements.hip).toFixed(2)}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                          {validMeasurements.map(([key, value]) => (
                            <div key={key} className="text-center">
                              <p className="text-xs text-gray-500 mb-1">{labels[key as keyof typeof labels]}</p>
                              <p className="text-lg font-semibold text-gray-900">{value} cm</p>
                            </div>
                          ))}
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
                          disabled={deleteMeasurementMutation.isPending}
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

export default Measurements;

