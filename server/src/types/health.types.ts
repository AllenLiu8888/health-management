import { Document, ObjectId } from 'mongoose';

// Weight Model Interface
export interface IWeight extends Document {
  userId: ObjectId;
  weight: number;              // 体重 (kg)
  date: Date;                  // 记录日期
  bmi?: number;               // BMI (自动计算)
  bodyFatPercentage?: number; // 体脂率 (%)
  muscleMass?: number;        // 肌肉量 (kg)
  notes?: string;             // 备注
  createdAt: Date;
  updatedAt: Date;
}

// Measurement Model Interface
export interface IMeasurement extends Document {
  userId: ObjectId;
  date: Date;                 // 记录日期
  measurements: {
    chest?: number;           // 胸围 (cm)
    waist?: number;           // 腰围 (cm)
    hip?: number;             // 臀围 (cm)
    thigh?: number;           // 大腿围 (cm)
    arm?: number;             // 臂围 (cm)
    neck?: number;            // 颈围 (cm)
  };
  notes?: string;             // 备注
  createdAt: Date;
  updatedAt: Date;
}

// Training Model Interface
export interface ITraining extends Document {
  userId: ObjectId;
  date: Date;                           // 训练日期
  type: 'cardio' | 'strength' | 'flexibility' | 'sports' | 'other'; // 训练类型
  name: string;                         // 训练名称
  duration: number;                     // 持续时间 (分钟)
  calories?: number;                    // 消耗卡路里
  intensity: 'low' | 'medium' | 'high'; // 强度等级
  exercises?: Array<{                   // 具体运动项目
    name: string;                       // 运动名称
    sets?: number;                      // 组数
    reps?: number;                      // 次数
    weight?: number;                    // 重量 (kg)
    distance?: number;                  // 距离 (km)
    time?: number;                      // 时间 (秒)
  }>;
  notes?: string;                       // 备注
  createdAt: Date;
  updatedAt: Date;
}

// Sleep Model Interface
export interface ISleep extends Document {
  userId: ObjectId;
  date: Date;                                                  // 记录日期 (睡觉日期)
  bedTime: Date;                                               // 上床时间
  sleepTime?: Date;                                            // 入睡时间
  wakeTime: Date;                                              // 起床时间
  duration: number;                                            // 睡眠时长 (分钟)
  quality: 'poor' | 'fair' | 'good' | 'excellent';           // 睡眠质量
  mood: 'bad' | 'neutral' | 'good' | 'great';                // 起床心情
  notes?: string;                                              // 备注
  createdAt: Date;
  updatedAt: Date;
}

// DTO Types for API
export interface CreateWeightDTO {
  weight: number;
  date?: Date;
  bodyFatPercentage?: number;
  muscleMass?: number;
  notes?: string;
}

export interface UpdateWeightDTO {
  weight?: number;
  bodyFatPercentage?: number;
  muscleMass?: number;
  notes?: string;
}

export interface WeightResponseDTO {
  id: string;
  userId: string;
  weight: number;
  date: Date;
  bmi?: number;
  bodyFatPercentage?: number;
  muscleMass?: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateMeasurementDTO {
  date?: Date;
  measurements: {
    chest?: number;
    waist?: number;
    hip?: number;
    thigh?: number;
    arm?: number;
    neck?: number;
  };
  notes?: string;
}

export interface UpdateMeasurementDTO {
  measurements?: {
    chest?: number;
    waist?: number;
    hip?: number;
    thigh?: number;
    arm?: number;
    neck?: number;
  };
  notes?: string;
}

export interface MeasurementResponseDTO {
  id: string;
  userId: string;
  date: Date;
  measurements: {
    chest?: number;
    waist?: number;
    hip?: number;
    thigh?: number;
    arm?: number;
    neck?: number;
  };
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTrainingDTO {
  date?: Date;
  type: 'cardio' | 'strength' | 'flexibility' | 'sports' | 'other';
  name: string;
  duration: number;
  calories?: number;
  intensity: 'low' | 'medium' | 'high';
  exercises?: Array<{
    name: string;
    sets?: number;
    reps?: number;
    weight?: number;
    distance?: number;
    time?: number;
  }>;
  notes?: string;
}

export interface UpdateTrainingDTO {
  type?: 'cardio' | 'strength' | 'flexibility' | 'sports' | 'other';
  name?: string;
  duration?: number;
  calories?: number;
  intensity?: 'low' | 'medium' | 'high';
  exercises?: Array<{
    name: string;
    sets?: number;
    reps?: number;
    weight?: number;
    distance?: number;
    time?: number;
  }>;
  notes?: string;
}

export interface TrainingResponseDTO {
  id: string;
  userId: string;
  date: Date;
  type: 'cardio' | 'strength' | 'flexibility' | 'sports' | 'other';
  name: string;
  duration: number;
  calories?: number;
  intensity: 'low' | 'medium' | 'high';
  exercises?: Array<{
    name: string;
    sets?: number;
    reps?: number;
    weight?: number;
    distance?: number;
    time?: number;
  }>;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateSleepDTO {
  date?: Date;
  bedTime: Date;
  sleepTime?: Date;
  wakeTime: Date;
  quality: 'poor' | 'fair' | 'good' | 'excellent';
  mood: 'bad' | 'neutral' | 'good' | 'great';
  notes?: string;
}

export interface UpdateSleepDTO {
  bedTime?: Date;
  sleepTime?: Date;
  wakeTime?: Date;
  quality?: 'poor' | 'fair' | 'good' | 'excellent';
  mood?: 'bad' | 'neutral' | 'good' | 'great';
  notes?: string;
}

export interface SleepResponseDTO {
  id: string;
  userId: string;
  date: Date;
  bedTime: Date;
  sleepTime?: Date;
  wakeTime: Date;
  duration: number;
  quality: 'poor' | 'fair' | 'good' | 'excellent';
  mood: 'bad' | 'neutral' | 'good' | 'great';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Common types for statistics and queries
export interface HealthDataFilter {
  startDate?: Date;
  endDate?: Date;
  type?: string;
  userId: string;
}

export interface HealthDataStats {
  total: number;
  average?: number;
  min?: number;
  max?: number;
  trend?: 'up' | 'down' | 'stable';
}

export interface DateRange {
  startDate: Date;
  endDate: Date;
}

// Health monitoring types
export interface RequestMetrics {
  timestamp: string;
  method: string;
  path: string;
  statusCode: number;
  responseTime: number;
  userAgent?: string;
  ip?: string;
  totalRequests: number;
  errorCount: number;
  averageResponseTime: number;
  lastReset: Date;
}

// Health check response types
export interface LivenessProbeResponse {
  status: 'alive';
  timestamp: string;
}

export interface ReadinessProbeResponse {
  status: 'ready' | 'not-ready';
  timestamp: string;
  reason?: string;
}

// Data sharing types
export interface IShare extends Document {
  userId: ObjectId;
  shareId: string;           // 唯一分享标识符
  title: string;             // 分享标题
  description?: string;      // 分享描述
  dataTypes: string[];       // 分享的数据类型 ['weight', 'measurement', 'training', 'sleep']
  dateRange: {
    start: Date;
    end: Date;
  };
  settings: {
    isPublic: boolean;       // 是否公开
    allowDownload: boolean;  // 是否允许下载
    showPersonalInfo: boolean; // 是否显示个人信息
  };
  accessCount: number;       // 访问次数
  lastAccessed?: Date;       // 最后访问时间
  expiresAt?: Date;         // 过期时间
  isActive: boolean;         // 是否激活
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateShareDTO {
  title: string;
  description?: string;
  dataTypes: string[];
  dateRange: {
    start: Date;
    end: Date;
  };
  settings: {
    isPublic: boolean;
    allowDownload: boolean;
    showPersonalInfo: boolean;
  };
  expiresAt?: Date;
}

export interface ShareResponseDTO {
  shareId: string;
  title: string;
  description?: string;
  dataTypes: string[];
  dateRange: {
    start: Date;
    end: Date;
  };
  settings: {
    isPublic: boolean;
    allowDownload: boolean;
    showPersonalInfo: boolean;
  };
  accessCount: number;
  lastAccessed?: Date;
  expiresAt?: Date;
  isActive: boolean;
  createdAt: Date;
  shareUrl: string;
}

export interface SharedDataResponse {
  share: {
    title: string;
    description?: string;
    dataTypes: string[];
    dateRange: {
      start: Date;
      end: Date;
    };
    settings: {
      allowDownload: boolean;
      showPersonalInfo: boolean;
    };
    createdAt: Date;
  };
  user?: {
    name?: string;
    avatar?: string;
  };
  data: {
    weight?: any[];
    measurements?: any[];
    training?: any[];
    sleep?: any[];
  };
  stats?: {
    totalRecords: number;
    dateRange: {
      start: Date;
      end: Date;
    };
  };
}

// 文件上传相关类型
export interface IUploadedFile extends Document {
  userId: ObjectId;
  originalName: string;
  filename: string;
  mimetype: string;
  size: number;
  path: string;
  url: string;
  fileType: 'profile_picture' | 'training_image' | 'progress_photo' | 'document';
  metadata?: {
    width?: number;
    height?: number;
    description?: string;
    tags?: string[];
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// 文件上传DTO
export interface CreateFileUploadDTO {
  fileType: 'profile_picture' | 'training_image' | 'progress_photo' | 'document';
  description?: string;
  tags?: string[];
}

// 文件响应DTO
export interface FileResponseDTO {
  id: string;
  originalName: string;
  filename: string;
  mimetype: string;
  url: string;
  fileType: string;
  size: number;
  metadata?: {
    width?: number;
    height?: number;
    description?: string;
    tags?: string[];
  };
  createdAt: Date;
}