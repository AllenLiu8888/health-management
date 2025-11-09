// Ensure API_BASE_URL always ends with /api/v1
const getApiBaseUrl = (): string => {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  const defaultUrl = 'http://localhost:3000/api/v1';
  
  if (envUrl) {
    // Already contains /api/v1 anywhere -> respect as-is
    if (envUrl.includes('/api/v1')) {
      return envUrl;
    }

    if (envUrl.endsWith('/api')) {
      return `${envUrl}/v1`;
    }

    const trimmed = envUrl.endsWith('/') ? envUrl.slice(0, -1) : envUrl;
    return `${trimmed}/api/v1`;
  }
  
  return defaultUrl;
};

export const env = {
  API_BASE_URL: getApiBaseUrl(),
  APP_ENV: import.meta.env.VITE_APP_ENV || 'development',
  ENABLE_DEVTOOLS: import.meta.env.VITE_ENABLE_DEVTOOLS === 'true',
  isDevelopment: import.meta.env.MODE === 'development',
  isProduction: import.meta.env.MODE === 'production',
} as const;

// Log for debugging in development
if (env.isDevelopment) {
  console.log('[env] API_BASE_URL:', env.API_BASE_URL);
  console.log('[env] VITE_API_BASE_URL from import.meta.env:', import.meta.env.VITE_API_BASE_URL);
}

export type Environment = typeof env;