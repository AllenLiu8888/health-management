export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any[];
  };
  meta?: {
    timestamp: string;
    requestId?: string;
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sort?: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  isEmailVerified: boolean;
  profile: {
    firstName?: string;
    lastName?: string;
    gender?: 'male' | 'female' | 'other';
    birthDate?: string;
    height?: number;
    targetWeight?: number;
    bio?: string;
    avatar?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  profile: {
    firstName?: string;
    lastName?: string;
    gender?: 'male' | 'female' | 'other';
    birthDate?: string;
    height?: number;
    targetWeight?: number;
  };
  acceptTerms: boolean;
}

export type LoadingState = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface FormFieldError {
  field: string;
  message: string;
}