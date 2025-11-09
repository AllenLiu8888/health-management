import { apiService } from './api.service';
import type {
  WeightRecord,
  WeightFormData,
  WeightStats,
  MeasurementRecord,
  MeasurementFormData,
  MeasurementStats,
  TrainingRecord,
  TrainingFormData,
  TrainingStats,
  SleepRecord,
  SleepFormData,
  SleepStats,
  HealthDataQuery,
  StatsQuery,
  ApiResponse
} from '@/types/health.types';

const buildQueryString = (params: URLSearchParams): string => {
  const queryString = params.toString();
  return queryString ? `?${queryString}` : '';
};

export class HealthService {
  // Weight Records
  async getWeightRecords(query?: HealthDataQuery): Promise<{ data: WeightRecord[]; pagination: any }> {
    const params = new URLSearchParams();
    if (query?.startDate) params.append('startDate', query.startDate);
    if (query?.endDate) params.append('endDate', query.endDate);
    if (query?.limit) params.append('limit', query.limit.toString());
    if (query?.sort) params.append('sort', query.sort);
    if (query?.page) params.append('page', query.page.toString());

    const response = await apiService.get<{ data: WeightRecord[]; pagination: any }>(`/health/weight${buildQueryString(params)}`);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '获取体重记录失败');
  }

  async getLatestWeight(): Promise<WeightRecord> {
    const response = await apiService.get<WeightRecord>('/health/weight/latest');

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '获取最新体重记录失败');
  }

  async createWeightRecord(data: WeightFormData): Promise<WeightRecord> {
    const response = await apiService.post<WeightRecord>('/health/weight', data);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '创建体重记录失败');
  }

  async updateWeightRecord(id: string, data: Partial<WeightFormData>): Promise<WeightRecord> {
    const response = await apiService.put<WeightRecord>(`/health/weight/${id}`, data);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '更新体重记录失败');
  }

  async deleteWeightRecord(id: string): Promise<void> {
    const response = await apiService.delete(`/health/weight/${id}`);

    if (!response.success) {
      throw new Error(response.error?.message || '删除体重记录失败');
    }
  }

  async getWeightStats(query?: StatsQuery): Promise<WeightStats> {
    const params = new URLSearchParams();
    if (query?.days) params.append('days', query.days.toString());

    const response = await apiService.get<WeightStats>(`/health/weight/stats${buildQueryString(params)}`);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '获取体重统计失败');
  }

  // Measurement Records
  async getMeasurementRecords(query?: HealthDataQuery): Promise<{ data: MeasurementRecord[]; pagination: any }> {
    const params = new URLSearchParams();
    if (query?.startDate) params.append('startDate', query.startDate);
    if (query?.endDate) params.append('endDate', query.endDate);
    if (query?.limit) params.append('limit', query.limit.toString());
    if (query?.sort) params.append('sort', query.sort);
    if (query?.page) params.append('page', query.page.toString());

    const response = await apiService.get<{ data: MeasurementRecord[]; pagination: any }>(`/health/measurements${buildQueryString(params)}`);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '获取围度记录失败');
  }

  async getLatestMeasurement(): Promise<MeasurementRecord> {
    const response = await apiService.get<MeasurementRecord>('/health/measurements/latest');

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '获取最新围度记录失败');
  }

  async createMeasurementRecord(data: MeasurementFormData): Promise<MeasurementRecord> {
    const response = await apiService.post<MeasurementRecord>('/health/measurements', data);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '创建围度记录失败');
  }

  async updateMeasurementRecord(id: string, data: Partial<MeasurementFormData>): Promise<MeasurementRecord> {
    const response = await apiService.put<MeasurementRecord>(`/health/measurements/${id}`, data);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '更新围度记录失败');
  }

  async deleteMeasurementRecord(id: string): Promise<void> {
    const response = await apiService.delete(`/health/measurements/${id}`);

    if (!response.success) {
      throw new Error(response.error?.message || '删除围度记录失败');
    }
  }

  async getMeasurementStats(query?: StatsQuery): Promise<MeasurementStats> {
    const params = new URLSearchParams();
    if (query?.days) params.append('days', query.days.toString());

    const response = await apiService.get<MeasurementStats>(`/health/measurements/stats${buildQueryString(params)}`);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '获取围度统计失败');
  }

  // Training Records
  async getTrainingRecords(query?: HealthDataQuery): Promise<{ data: TrainingRecord[]; pagination: any }> {
    const params = new URLSearchParams();
    if (query?.startDate) params.append('startDate', query.startDate);
    if (query?.endDate) params.append('endDate', query.endDate);
    if (query?.limit) params.append('limit', query.limit.toString());
    if (query?.sort) params.append('sort', query.sort);
    if (query?.page) params.append('page', query.page.toString());

    const response = await apiService.get<{ data: TrainingRecord[]; pagination: any }>(`/health/training${buildQueryString(params)}`);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '获取训练记录失败');
  }

  async createTrainingRecord(data: TrainingFormData): Promise<TrainingRecord> {
    const response = await apiService.post<TrainingRecord>('/health/training', data);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '创建训练记录失败');
  }

  async updateTrainingRecord(id: string, data: Partial<TrainingFormData>): Promise<TrainingRecord> {
    const response = await apiService.put<TrainingRecord>(`/health/training/${id}`, data);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '更新训练记录失败');
  }

  async deleteTrainingRecord(id: string): Promise<void> {
    const response = await apiService.delete(`/health/training/${id}`);

    if (!response.success) {
      throw new Error(response.error?.message || '删除训练记录失败');
    }
  }

  async getTrainingStats(query?: StatsQuery): Promise<TrainingStats> {
    const params = new URLSearchParams();
    if (query?.days) params.append('days', query.days.toString());

    const response = await apiService.get<TrainingStats>(`/health/training/stats${buildQueryString(params)}`);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '获取训练统计失败');
  }

  // Sleep Records
  async getSleepRecords(query?: HealthDataQuery): Promise<{ data: SleepRecord[]; pagination: any }> {
    const params = new URLSearchParams();
    if (query?.startDate) params.append('startDate', query.startDate);
    if (query?.endDate) params.append('endDate', query.endDate);
    if (query?.limit) params.append('limit', query.limit.toString());
    if (query?.sort) params.append('sort', query.sort);
    if (query?.page) params.append('page', query.page.toString());

    const response = await apiService.get<{ data: SleepRecord[]; pagination: any }>(`/health/sleep${buildQueryString(params)}`);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '获取作息记录失败');
  }

  async getLatestSleep(): Promise<SleepRecord> {
    const response = await apiService.get<SleepRecord>('/health/sleep/latest');

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '获取最新作息记录失败');
  }

  async createSleepRecord(data: SleepFormData): Promise<SleepRecord> {
    const response = await apiService.post<SleepRecord>('/health/sleep', data);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '创建作息记录失败');
  }

  async updateSleepRecord(id: string, data: Partial<SleepFormData>): Promise<SleepRecord> {
    const response = await apiService.put<SleepRecord>(`/health/sleep/${id}`, data);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '更新作息记录失败');
  }

  async deleteSleepRecord(id: string): Promise<void> {
    const response = await apiService.delete(`/health/sleep/${id}`);

    if (!response.success) {
      throw new Error(response.error?.message || '删除作息记录失败');
    }
  }

  async getSleepStats(query?: StatsQuery): Promise<SleepStats> {
    const params = new URLSearchParams();
    if (query?.days) params.append('days', query.days.toString());

    const response = await apiService.get<SleepStats>(`/health/sleep/stats${buildQueryString(params)}`);

    if (response.success && response.data) {
      return response.data;
    }
    throw new Error(response.error?.message || '获取作息统计失败');
  }
}

export const healthService = new HealthService();
export default healthService;