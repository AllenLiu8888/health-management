import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { healthService } from '@/services/health.service';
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
  StatsQuery
} from '@/types/health.types';

// Query Keys
export const queryKeys = {
  weight: {
    all: ['weight'] as const,
    lists: () => [...queryKeys.weight.all, 'list'] as const,
    list: (query?: HealthDataQuery) => [...queryKeys.weight.lists(), query] as const,
    latest: () => [...queryKeys.weight.all, 'latest'] as const,
    stats: (query?: StatsQuery) => [...queryKeys.weight.all, 'stats', query] as const,
  },
  measurements: {
    all: ['measurements'] as const,
    lists: () => [...queryKeys.measurements.all, 'list'] as const,
    list: (query?: HealthDataQuery) => [...queryKeys.measurements.lists(), query] as const,
    latest: () => [...queryKeys.measurements.all, 'latest'] as const,
    stats: (query?: StatsQuery) => [...queryKeys.measurements.all, 'stats', query] as const,
  },
  training: {
    all: ['training'] as const,
    lists: () => [...queryKeys.training.all, 'list'] as const,
    list: (query?: HealthDataQuery) => [...queryKeys.training.lists(), query] as const,
    stats: (query?: StatsQuery) => [...queryKeys.training.all, 'stats', query] as const,
  },
  sleep: {
    all: ['sleep'] as const,
    lists: () => [...queryKeys.sleep.all, 'list'] as const,
    list: (query?: HealthDataQuery) => [...queryKeys.sleep.lists(), query] as const,
    latest: () => [...queryKeys.sleep.all, 'latest'] as const,
    stats: (query?: StatsQuery) => [...queryKeys.sleep.all, 'stats', query] as const,
  },
};

// Weight Hooks
export const useWeightRecords = (query?: HealthDataQuery) => {
  return useQuery({
    queryKey: queryKeys.weight.list(query),
    queryFn: () => healthService.getWeightRecords(query),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};

export const useLatestWeight = () => {
  return useQuery({
    queryKey: queryKeys.weight.latest(),
    queryFn: () => healthService.getLatestWeight(),
    staleTime: 1 * 60 * 1000, // 1 minute
    retry: false, // Don't retry if no records exist
  });
};

export const useWeightStats = (query?: StatsQuery) => {
  return useQuery({
    queryKey: queryKeys.weight.stats(query),
    queryFn: () => healthService.getWeightStats(query),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useCreateWeightRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: WeightFormData) => healthService.createWeightRecord(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.weight.all });
    },
  });
};

export const useUpdateWeightRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<WeightFormData> }) =>
      healthService.updateWeightRecord(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.weight.all });
    },
  });
};

export const useDeleteWeightRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => healthService.deleteWeightRecord(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.weight.all });
    },
  });
};

// Measurement Hooks
export const useMeasurementRecords = (query?: HealthDataQuery) => {
  return useQuery({
    queryKey: queryKeys.measurements.list(query),
    queryFn: () => healthService.getMeasurementRecords(query),
    staleTime: 2 * 60 * 1000,
  });
};

export const useLatestMeasurement = () => {
  return useQuery({
    queryKey: queryKeys.measurements.latest(),
    queryFn: () => healthService.getLatestMeasurement(),
    staleTime: 1 * 60 * 1000,
    retry: false,
  });
};

export const useMeasurementStats = (query?: StatsQuery) => {
  return useQuery({
    queryKey: queryKeys.measurements.stats(query),
    queryFn: () => healthService.getMeasurementStats(query),
    staleTime: 5 * 60 * 1000,
  });
};

export const useCreateMeasurementRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: MeasurementFormData) => healthService.createMeasurementRecord(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.measurements.all });
    },
  });
};

export const useUpdateMeasurementRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<MeasurementFormData> }) =>
      healthService.updateMeasurementRecord(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.measurements.all });
    },
  });
};

export const useDeleteMeasurementRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => healthService.deleteMeasurementRecord(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.measurements.all });
    },
  });
};

// Training Hooks
export const useTrainingRecords = (query?: HealthDataQuery) => {
  return useQuery({
    queryKey: queryKeys.training.list(query),
    queryFn: () => healthService.getTrainingRecords(query),
    staleTime: 2 * 60 * 1000,
  });
};

export const useTrainingStats = (query?: StatsQuery) => {
  return useQuery({
    queryKey: queryKeys.training.stats(query),
    queryFn: () => healthService.getTrainingStats(query),
    staleTime: 5 * 60 * 1000,
  });
};

export const useCreateTrainingRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: TrainingFormData) => healthService.createTrainingRecord(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.training.all });
    },
  });
};

export const useUpdateTrainingRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<TrainingFormData> }) =>
      healthService.updateTrainingRecord(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.training.all });
    },
  });
};

export const useDeleteTrainingRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => healthService.deleteTrainingRecord(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.training.all });
    },
  });
};

// Sleep Hooks
export const useSleepRecords = (query?: HealthDataQuery) => {
  return useQuery({
    queryKey: queryKeys.sleep.list(query),
    queryFn: () => healthService.getSleepRecords(query),
    staleTime: 2 * 60 * 1000,
  });
};

export const useLatestSleep = () => {
  return useQuery({
    queryKey: queryKeys.sleep.latest(),
    queryFn: () => healthService.getLatestSleep(),
    staleTime: 1 * 60 * 1000,
    retry: false,
  });
};

export const useSleepStats = (query?: StatsQuery) => {
  return useQuery({
    queryKey: queryKeys.sleep.stats(query),
    queryFn: () => healthService.getSleepStats(query),
    staleTime: 5 * 60 * 1000,
  });
};

export const useCreateSleepRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: SleepFormData) => healthService.createSleepRecord(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sleep.all });
    },
  });
};

export const useUpdateSleepRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<SleepFormData> }) =>
      healthService.updateSleepRecord(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sleep.all });
    },
  });
};

export const useDeleteSleepRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => healthService.deleteSleepRecord(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sleep.all });
    },
  });
};