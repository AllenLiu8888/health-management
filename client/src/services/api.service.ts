import axios from 'axios';
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { env } from '@/config/env';
import type { ApiResponse } from '@/types/common.types';

class ApiService {
  private client: AxiosInstance;

  constructor() {
    const baseURL = env.API_BASE_URL;
    console.log('[ApiService] Initializing with baseURL:', baseURL);
    console.log('[ApiService] VITE_API_BASE_URL env:', import.meta.env.VITE_API_BASE_URL);
    
    if (!baseURL || !baseURL.includes('/api/v1')) {
      console.error('[ApiService] WARNING: baseURL does not include /api/v1:', baseURL);
    }
    
    this.client = axios.create({
      baseURL: baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        // 对鉴权端点不附带 Authorization，避免不必要的预检与潜在阻断
        const authPaths = [
          '/auth/login',
          '/auth/register',
          '/auth/refresh',
          '/auth/forgot-password',
          '/auth/reset-password',
          '/auth/verify-email',
          '/auth/resend-verification',
        ];
        const isAuthEndpoint = config.url ? authPaths.some(p => config.url!.startsWith(p)) : false;

        if (!isAuthEndpoint) {
          const token = this.getAuthToken();
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        }

        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => {
        return response;
      },
      async (error) => {
        const originalRequest = error.config;

        // Handle 401 errors (token expired)
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const refreshToken = this.getRefreshToken();
            if (refreshToken) {
              await this.refreshAuthToken();
              return this.client(originalRequest);
            }
          } catch (refreshError) {
            // Refresh failed, redirect to login
            this.handleAuthFailure();
            return Promise.reject(refreshError);
          }
        }

        // Handle network errors
        if (!error.response) {
          console.error('Network error:', error.message, error.code);
          // Create a more descriptive error for network issues
          const networkError = new Error(
            error.code === 'ECONNREFUSED' 
              ? '无法连接到服务器，请确保后端服务正在运行'
              : error.message || '网络错误，请检查网络连接'
          );
          return Promise.reject(networkError);
        }

        // Handle HTTP errors - extract error message from response
        if (error.response?.data) {
          const apiError = error.response.data;
          if (apiError.error) {
            const errorMessage = apiError.error.message || '请求失败';
            const errorDetails = apiError.error.details 
              ? (Array.isArray(apiError.error.details) 
                  ? apiError.error.details.map((d: any) => d.message || d).join(', ')
                  : apiError.error.details)
              : '';
            const fullMessage = errorDetails ? `${errorMessage}: ${errorDetails}` : errorMessage;
            return Promise.reject(new Error(fullMessage));
          }
        }

        return Promise.reject(error);
      }
    );
  }

  private getAuthToken(): string | null {
    return localStorage.getItem('accessToken');
  }

  private getRefreshToken(): string | null {
    return localStorage.getItem('refreshToken');
  }

  private setAuthTokens(accessToken: string, refreshToken: string) {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
  }

  private clearAuthTokens() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  private async refreshAuthToken(): Promise<void> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await axios.post(`${env.API_BASE_URL}/auth/refresh`, {
      refreshToken,
    });

    const { accessToken, refreshToken: newRefreshToken } = response.data.data;
    this.setAuthTokens(accessToken, newRefreshToken);
  }

  private handleAuthFailure() {
    this.clearAuthTokens();
    // Redirect to login page
    window.location.href = '/login';
  }

  // Generic request methods
  async get<T = any>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.client.get<ApiResponse<T>>(url, config);
    return response.data;
  }

  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const fullUrl = `${this.client.defaults.baseURL}${url}`;
    console.log('[ApiService] POST request:', fullUrl);
    const response = await this.client.post<ApiResponse<T>>(url, data, config);
    return response.data;
  }

  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.client.put<ApiResponse<T>>(url, data, config);
    return response.data;
  }

  async patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.client.patch<ApiResponse<T>>(url, data, config);
    return response.data;
  }

  async delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.client.delete<ApiResponse<T>>(url, config);
    return response.data;
  }

  // File upload method
  async uploadFile<T = any>(url: string, file: File, onProgress?: (progress: number) => void): Promise<ApiResponse<T>> {
    const formData = new FormData();
    formData.append('file', file);

    const config: AxiosRequestConfig = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(progress);
        }
      },
    };

    const response = await this.client.post<ApiResponse<T>>(url, formData, config);
    return response.data;
  }

  // Auth helper methods
  setTokens(accessToken: string, refreshToken: string) {
    this.setAuthTokens(accessToken, refreshToken);
  }

  clearTokens() {
    this.clearAuthTokens();
  }

  isAuthenticated(): boolean {
    return !!this.getAuthToken();
  }

  getAxiosInstance(): AxiosInstance {
    return this.client;
  }
}

export const apiService = new ApiService();
export default apiService;