import { apiService } from './api.service';
import type {
  User,
  LoginCredentials,
  RegisterData,
  AuthTokens,
  ApiResponse
} from '@/types/common.types';

export class AuthService {
  // 清除令牌（供上层调用）
  clearTokens(): void {
    apiService.clearTokens();
  }

  // Login user
  async login(credentials: LoginCredentials): Promise<{ user: User; tokens: AuthTokens }> {
    const response = await apiService.post<{ user: User; token: string; expiresIn: string }>('/auth/login', credentials);

    if (response.success && response.data) {
      const tokens: AuthTokens = {
        accessToken: response.data.token,
        refreshToken: response.data.token, // Backend currently returns only one token
      };

      apiService.setTokens(tokens.accessToken, tokens.refreshToken);

      return {
        user: response.data.user,
        tokens,
      };
    }

    throw new Error(response.error?.message || '登录失败');
  }

  // Register user
  async register(userData: RegisterData): Promise<{ user: User; tokens: AuthTokens }> {
    console.log('AuthService.register called with:', { ...userData, password: '***' });
    const response = await apiService.post<{ user: User; token: string; expiresIn: string }>('/auth/register', userData);
    console.log('AuthService.register response:', response);

    if (response.success && response.data) {
      // Backend returns { user, token, expiresIn }, convert to { user, tokens }
      const tokens: AuthTokens = {
        accessToken: response.data.token,
        refreshToken: response.data.token, // Backend doesn't provide refresh token yet
      };
      
      // Store tokens
      apiService.setTokens(tokens.accessToken, tokens.refreshToken);
      
      return {
        user: response.data.user,
        tokens,
      };
    }

    const errorMessage = response.error?.message || '注册失败';
    console.error('Registration failed:', errorMessage, response.error);
    
    // Provide more detailed error message
    if (response.error?.details && Array.isArray(response.error.details)) {
      const details = response.error.details.map((d: any) => d.message || d).join(', ');
      throw new Error(`${errorMessage}: ${details}`);
    }
    
    throw new Error(errorMessage);
  }

  // Get current user profile
  async getCurrentUser(): Promise<User> {
    const response = await apiService.get<User>('/auth/profile');

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error?.message || '获取用户信息失败');
  }

  // Update user profile
  async updateProfile(profileData: Partial<User['profile']>): Promise<User> {
    const response = await apiService.put<User>('/auth/profile', { profile: profileData });

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error?.message || '更新用户信息失败');
  }

  // Change password
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const response = await apiService.put('/auth/change-password', {
      currentPassword,
      newPassword,
    });

    if (!response.success) {
      throw new Error(response.error?.message || '修改密码失败');
    }
  }

  // Logout user
  async logout(): Promise<void> {
    try {
      await apiService.post('/auth/logout');
    } catch (error) {
      // Even if logout fails on server, clear local tokens
      console.warn('Logout request failed:', error);
    } finally {
      apiService.clearTokens();
    }
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return apiService.isAuthenticated();
  }

  // Refresh token
  async refreshToken(): Promise<AuthTokens> {
    const response = await apiService.post<AuthTokens>('/auth/refresh');

    if (response.success && response.data) {
      apiService.setTokens(response.data.accessToken, response.data.refreshToken);
      return response.data;
    }

    throw new Error(response.error?.message || '刷新令牌失败');
  }

  // Request password reset
  async requestPasswordReset(email: string): Promise<void> {
    const response = await apiService.post('/auth/forgot-password', { email });

    if (!response.success) {
      throw new Error(response.error?.message || '发送重置邮件失败');
    }
  }

  // Reset password with token
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const response = await apiService.post('/auth/reset-password', {
      token,
      password: newPassword,
    });

    if (!response.success) {
      throw new Error(response.error?.message || '重置密码失败');
    }
  }

  // Verify email
  async verifyEmail(token: string): Promise<void> {
    const response = await apiService.post('/auth/verify-email', { token });

    if (!response.success) {
      throw new Error(response.error?.message || '邮箱验证失败');
    }
  }

  // Resend verification email
  async resendVerificationEmail(): Promise<void> {
    const response = await apiService.post('/auth/resend-verification');

    if (!response.success) {
      throw new Error(response.error?.message || '发送验证邮件失败');
    }
  }
}

export const authService = new AuthService();
export default authService;