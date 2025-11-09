import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { WeightRecord } from '@/types/health.types';
import { Card } from '@/components';

interface WeightChartProps {
  data: WeightRecord[];
  height?: number;
}

export const WeightChart: React.FC<WeightChartProps> = ({ data, height = 300 }) => {
  if (!data || data.length === 0) {
    return (
      <Card>
        <div className="p-8 text-center text-gray-500">
          <p>暂无数据</p>
          <p className="text-sm mt-1">开始记录体重以查看趋势</p>
        </div>
      </Card>
    );
  }

  // Sort data by date
  const chartData = [...data]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((record) => ({
      date: new Date(record.date).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }),
      weight: record.weight,
      bmi: record.bmi,
    }));

  return (
    <Card>
      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">体重趋势</h3>
        <ResponsiveContainer width="100%" height={height}>
          <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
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
              label={{ value: '体重 (kg)', angle: -90, position: 'insideLeft' }}
              tick={{ fontSize: 12 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
              }}
              formatter={(value: number, name: string) => {
                if (name === 'weight') return [`${value} kg`, '体重'];
                if (name === 'bmi') return [`${value}`, 'BMI'];
                return [value, name];
              }}
            />
            <Legend />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="weight"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
              name="体重"
            />
            {chartData.some((d) => d.bmi) && (
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="bmi"
                stroke="#10b981"
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
                name="BMI"
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};

export default WeightChart;

