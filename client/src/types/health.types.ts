// Health data types matching backend models

export interface WeightRecord {
  id: string;
  weight: number;
  date: string;
  bmi?: number;
  bodyFatPercentage?: number;
  muscleMass?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MeasurementRecord {
  id: string;
  measurements: {
    chest?: number;
    waist?: number;
    hip?: number;
    thigh?: number;
    arm?: number;
    neck?: number;
  };
  date: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Exercise {
  name: string;
  sets?: number;
  reps?: number;
  weight?: number;
  distance?: number;
  time?: number;
  notes?: string;
}

export interface TrainingRecord {
  id: string;
  type: 'strength' | 'cardio' | 'flexibility' | 'sports' | 'other';
  name: string;
  duration: number;
  calories?: number;
  intensity: 'low' | 'medium' | 'high';
  exercises?: Exercise[];
  date: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SleepRecord {
  id: string;
  bedTime: string;
  sleepTime?: string;
  wakeTime: string;
  quality: 'poor' | 'fair' | 'good' | 'excellent';
  mood: 'bad' | 'neutral' | 'good' | 'great';
  date: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// Statistics interfaces
export interface WeightStats {
  overview: {
    average: number;
    min: number;
    max: number;
    count: number;
    trend: 'up' | 'down' | 'stable';
  };
  trend: Array<{
    date: string;
    weight: number;
    bmi?: number;
  }>;
  distribution: {
    normal: number;
    overweight: number;
    underweight: number;
    obese: number;
  };
}

export interface MeasurementStats {
  overview: {
    count: number;
    trend: 'up' | 'down' | 'stable';
  };
  trend: Array<{
    date: string;
    measurements: {
      chest?: number;
      waist?: number;
      hip?: number;
      thigh?: number;
      arm?: number;
      neck?: number;
    };
  }>;
}

export interface TrainingStats {
  overview: {
    totalSessions: number;
    totalDuration: number;
    totalCalories: number;
    averageIntensity: string;
  };
  trend: Array<{
    date: string;
    duration: number;
    calories?: number;
    intensity: string;
  }>;
  typeDistribution: Record<string, number>;
}

export interface SleepStats {
  overview: {
    averageDuration: number;
    averageQuality: number;
    averageMood: number;
    count: number;
  };
  trend: Array<{
    date: string;
    duration: number;
    quality: string;
    mood: string;
  }>;
  qualityDistribution: Record<string, number>;
}

// Form data interfaces
export interface WeightFormData {
  weight: number;
  bodyFatPercentage?: number;
  muscleMass?: number;
  notes?: string;
  date?: string;
}

export interface MeasurementFormData {
  measurements: {
    chest?: number;
    waist?: number;
    hip?: number;
    thigh?: number;
    arm?: number;
    neck?: number;
  };
  notes?: string;
  date?: string;
}

export interface TrainingFormData {
  type: 'strength' | 'cardio' | 'flexibility' | 'sports' | 'other';
  name: string;
  duration: number;
  calories?: number;
  intensity: 'low' | 'medium' | 'high';
  exercises?: Exercise[];
  notes?: string;
  date?: string;
}

export interface SleepFormData {
  bedTime: string;
  sleepTime?: string;
  wakeTime: string;
  quality: 'poor' | 'fair' | 'good' | 'excellent';
  mood: 'bad' | 'neutral' | 'good' | 'great';
  notes?: string;
  date?: string;
}

// Sharing data interface
export interface ShareData {
  id: string;
  userId: string;
  shareId: string;
  dataType: 'weight' | 'measurements' | 'training' | 'sleep' | 'all';
  timeRange: {
    start: string;
    end: string;
  };
  isPublic: boolean;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Query parameters
export interface HealthDataQuery {
  startDate?: string;
  endDate?: string;
  limit?: number;
  sort?: 'asc' | 'desc';
  page?: number;
}

export interface StatsQuery {
  days?: number;
  type?: string;
}