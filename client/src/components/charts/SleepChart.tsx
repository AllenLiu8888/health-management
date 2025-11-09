import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import type { SleepRecord } from '@/types/health.types';
import { Card } from '@/components';

interface SleepChartProps {
  data: SleepRecord[];
  height?: number;
}

const qualityColors: Record<string, string> = {
  poor: '#ef4444',
  fair: '#f59e0b',
  good: '#10b981',
  excellent: '#3b82f6',
};

const qualityLabels: Record<string, string> = {
  poor: '很差',
  fair: '一般',
  good: '良好',
  excellent: '优秀',
};

export const SleepChart: React.FC<SleepChartProps> = ({ data, height = 300 }) => {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];

    return [...data]
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-14) // Show last 14 days
      .map((record) => ({
        date: new Date(record.date).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }),
        duration: record.duration ? Math.floor(record.duration / 60) : 0, // Convert to hours
        quality: record.quality,
        qualityLabel: qualityLabels[record.quality] || record.quality,
      }));
  }, [data]);

  if (chartData.length === 0) {
    return (
      <Card>
        <div className="p-8 text-center text-gray-500">
          <p>暂无数据</p>
          <p className="text-sm mt-1">开始记录作息以查看分析</p>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">睡眠分析（最近14天）</h3>
        <ResponsiveContainer width="100%" height={height}>
          <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 12 }}
              angle={-45}
              textAnchor="end"
              height={60}
            />
            <YAxis
              label={{ value: '睡眠时长 (小时)', angle: -90, position: 'insideLeft' }}
              tick={{ fontSize: 12 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
              }}
              formatter={(value: number, name: string, props: any) => {
                if (name === 'duration') {
                  return [`${value} 小时`, '睡眠时长'];
                }
                if (name === 'quality') {
                  return [props.payload.qualityLabel, '睡眠质量'];
                }
                return [value, name];
              }}
            />
            <Legend />
            <Bar dataKey="duration" name="睡眠时长">
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={qualityColors[entry.quality] || '#6b7280'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="mt-4 flex flex-wrap gap-4 justify-center">
          {Object.entries(qualityLabels).map(([key, label]) => (
            <div key={key} className="flex items-center space-x-2">
              <div
                className="w-4 h-4 rounded"
                style={{ backgroundColor: qualityColors[key] }}
              />
              <span className="text-sm text-gray-600">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};

export default SleepChart;

