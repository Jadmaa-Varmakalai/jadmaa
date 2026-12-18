export const API_BASE_URL = '/api/v1';

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (reason?: any) => void;
}> = [];

const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

export const fetchApi = async <T = any>(endpoint: string, options: RequestInit = {}): Promise<T> => {
  const token = localStorage.getItem('jadmaa_token');
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string> || {}),
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    credentials: 'same-origin',
    ...options,
    headers,
  });

  if (response.status === 401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/register') &&
      !endpoint.includes('/auth/refresh') && endpoint !== '/auth/logout') {
    if (isRefreshing) {
      return new Promise<T>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then(() => {
        return fetchApi<T>(endpoint, options);
      }).catch(err => {
        return Promise.reject(err);
      });
    }

    isRefreshing = true;

    const storedRefreshToken = localStorage.getItem('jadmaa_refresh_token');
    const storedAccessToken = localStorage.getItem('jadmaa_token');
    try {
      const refreshResponse = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(storedRefreshToken ? { 'x-refresh-token': storedRefreshToken } : {})
        },
        credentials: 'same-origin',
        body: JSON.stringify({ refreshToken: storedRefreshToken })
      });

      const refreshData = await refreshResponse.json();

      if (!refreshResponse.ok) {
        throw new Error(refreshData.error?.message || 'Refresh failed');
      }

      // Ignore a refresh response that arrived after another tab signed out
      // or replaced the credentials. It must not restore cleared storage.
      if (localStorage.getItem('jadmaa_refresh_token') !== storedRefreshToken ||
          localStorage.getItem('jadmaa_token') !== storedAccessToken) {
        throw new Error('Session changed during token refresh');
      }

      const newToken = refreshData.data?.token;
      if (newToken) {
        localStorage.setItem('jadmaa_token', newToken);
      }
      if (refreshData.data?.refreshToken) {
        localStorage.setItem('jadmaa_refresh_token', refreshData.data.refreshToken);
      }
      
      processQueue(null, newToken);

      return fetchApi<T>(endpoint, options);
    } catch (err: any) {
      processQueue(err, null);
      if (localStorage.getItem('jadmaa_refresh_token') === storedRefreshToken &&
          localStorage.getItem('jadmaa_token') === storedAccessToken) {
        localStorage.removeItem('jadmaa_token');
        localStorage.removeItem('jadmaa_refresh_token');
      }
      const responseData = await response.json().catch(() => ({}));
      throw new Error(responseData.error?.message || 'Invalid or expired token');
    } finally {
      isRefreshing = false;
    }
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err: any = new Error(data.error?.message || 'Something went wrong');
    err.data = data;
    throw err;
  }

  return data;
};
