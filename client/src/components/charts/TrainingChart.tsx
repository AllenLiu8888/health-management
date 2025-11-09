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
} from 'recharts';
import type { TrainingRecord } from '@/types/health.types';
import { Card } from '@/components';

interface TrainingChartProps {
  data: TrainingRecord[];
  height?: number;
}

export const TrainingChart: React.FC<TrainingChartProps> = ({ data, height = 300 }) => {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];

    // Group by date and calculate daily totals
    const dailyData: Record<string, { date: string; duration: number; calories: number; count: number }> = {};

    data.forEach((record) => {
      const date = new Date(record.date).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
      if (!dailyData[date]) {
        dailyData[date] = { date, duration: 0, calories: 0, count: 0 };
      }
      dailyData[date].duration += record.duration;
      dailyData[date].calories += record.calories || 0;
      dailyData[date].count += 1;
    });

    return Object.values(dailyData)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-7); // Show last 7 days
  }, [data]);

  if (chartData.length === 0) {
    return (
      <Card>
        <div className="p-8 text-center text-gray-500">
          <p>暂无数据</p>
          <p className="text-sm mt-1">开始记录训练以查看统计</p>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">训练统计（最近7天）</h3>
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
              yAxisId="left"
              label={{ value: '时长 (分钟)', angle: -90, position: 'insideLeft' }}
              tick={{ fontSize: 12 }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              label={{ value: '卡路里', angle: 90, position: 'insideRight' }}
              tick={{ fontSize: 12 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
              }}
              formatter={(value: number, name: string) => {
                if (name === 'duration') return [`${value} 分钟`, '训练时长'];
                if (name === 'calories') return [`${value} 卡`, '消耗卡路里'];
                if (name === 'count') return [`${value} 次`, '训练次数'];
                return [value, name];
              }}
            />
            <Legend />
            <Bar
              yAxisId="left"
              dataKey="duration"
              fill="#10b981"
              name="训练时长"
            />
            {chartData.some((d) => d.calories > 0) && (
              <Bar
                yAxisId="right"
                dataKey="calories"
                fill="#f59e0b"
                name="消耗卡路里"
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};

export default TrainingChart;

