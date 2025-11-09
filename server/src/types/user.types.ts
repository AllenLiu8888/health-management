export interface CreateUserDTO {
  email: string;
  password: string;
  profile?: {
    nickname?: string;
    gender?: 'male' | 'female' | 'other';
    age?: number;
    height?: number;
    targetWeight?: number;
  };
  settings?: {
    weightUnit?: 'kg' | 'lb';
    heightUnit?: 'cm' | 'inch';
    timezone?: string;
    language?: string;
  };
}

export interface UpdateUserDTO {
  profile?: {
    nickname?: string;
    gender?: 'male' | 'female' | 'other';
    age?: number;
    height?: number;
    targetWeight?: number;
  };
  settings?: {
    weightUnit?: 'kg' | 'lb';
    heightUnit?: 'cm' | 'inch';
    timezone?: string;
    language?: string;
  };
}

export interface UserResponseDTO {
  id: string;
  email: string;
  profile: {
    nickname?: string;
    gender?: 'male' | 'female' | 'other';
    age?: number;
    height?: number;
    targetWeight?: number;
  };
  settings: {
    weightUnit: 'kg' | 'lb';
    heightUnit: 'cm' | 'inch';
    timezone: string;
    language: string;
  };
  isEmailVerified: boolean;
  displayName: string;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: UserResponseDTO;
  token: string;
  expiresIn: string;
}