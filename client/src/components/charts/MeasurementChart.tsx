import React from 'react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import type { MeasurementRecord } from '@/types/health.types';
import { Card } from '@/components';

interface MeasurementChartProps {
  data: MeasurementRecord[];
  height?: number;
}

const measurementLabels: Record<string, string> = {
  chest: '胸围',
  waist: '腰围',
  hip: '臀围',
  thigh: '大腿围',
  arm: '臂围',
  neck: '颈围',
};

export const MeasurementChart: React.FC<MeasurementChartProps> = ({ data, height = 400 }) => {
  if (!data || data.length === 0) {
    return (
      <Card>
        <div className="p-8 text-center text-gray-500">
          <p>暂无数据</p>
          <p className="text-sm mt-1">开始记录围度以查看对比</p>
        </div>
      </Card>
    );
  }

  // Get latest and first records for comparison
  const sortedData = [...data].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  const latest = sortedData[sortedData.length - 1];
  const first = sortedData[0];

  // Prepare radar chart data
  const prepareRadarData = (record: MeasurementRecord) => {
    const radarData: Array<{ measurement: string; value: number }> = [];
    Object.entries(record.measurements).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        radarData.push({
          measurement: measurementLabels[key] || key,
          value: value,
        });
      }
    });
    return radarData;
  };

  const latestData = prepareRadarData(latest);
  const firstData = prepareRadarData(first);

  // Combine data for comparison
  const chartData = latestData.map((item) => {
    const firstItem = firstData.find((f) => f.measurement === item.measurement);
    return {
      measurement: item.measurement,
      latest: item.value,
      first: firstItem?.value || null,
    };
  });

  if (chartData.length === 0) {
    return (
      <Card>
        <div className="p-8 text-center text-gray-500">
          <p>暂无有效围度数据</p>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">围度对比</h3>
        <ResponsiveContainer width="100%" height={height}>
          <RadarChart data={chartData} margin={{ top: 20, right: 30, bottom: 20, left: 20 }}>
            <PolarGrid />
            <PolarAngleAxis
              dataKey="measurement"
              tick={{ fontSize: 12 }}
            />
            <PolarRadiusAxis angle={90} domain={[0, 'dataMax']} tick={{ fontSize: 10 }} />
            <Radar
              name="最新记录"
              dataKey="latest"
              stroke="#3b82f6"
              fill="#3b82f6"
              fillOpacity={0.6}
            />
            {firstData.length > 0 && (
              <Radar
                name="首次记录"
                dataKey="first"
                stroke="#10b981"
                fill="#10b981"
                fillOpacity={0.3}
              />
            )}
            <Legend />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
              }}
              formatter={(value: number) => `${value} cm`}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};

export default MeasurementChart;

