import axios from 'axios';

// Local storage keys
export const AUTH_TOKEN_KEY = 'decision_assistant_token';
export const USER_KEY = 'decision_assistant_user';
export const API_SERVER_URL_KEY = 'api_server_url';
export const CLOUDFLARE_API_KEY = 'cloudflare_api_key';

// Dynamic Base URL resolver
export const getBaseUrl = (): string => {
  const envUrl = (import.meta as any)?.env?.VITE_API_URL;
  if (envUrl) {
    return envUrl.replace('0.0.0.0', '127.0.0.1').replace(/\/+$/, '');
  }
  let savedUrl = localStorage.getItem(API_SERVER_URL_KEY) || localStorage.getItem('backend_api_url');
  if (savedUrl) {
    if (savedUrl.includes('0.0.0.0')) {
      savedUrl = savedUrl.replace('0.0.0.0', '127.0.0.1');
      localStorage.setItem(API_SERVER_URL_KEY, savedUrl);
    }
    return savedUrl.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location && window.location.hostname && window.location.hostname !== '0.0.0.0') {
    return `http://${window.location.hostname}:8000`;
  }
  return 'http://127.0.0.1:8000';
};

export const getCloudflareApiKey = (): string => {
  return localStorage.getItem(CLOUDFLARE_API_KEY) || '';
};

export const setCloudflareApiKey = (key: string) => {
  if (key) {
    localStorage.setItem(CLOUDFLARE_API_KEY, key.trim());
  } else {
    localStorage.removeItem(CLOUDFLARE_API_KEY);
  }
};

export const setCustomApiServer = (url: string) => {
  if (url) {
    let formatted = url.trim().replace(/\/+$/, '');
    if (formatted.includes('0.0.0.0')) {
      formatted = formatted.replace('0.0.0.0', '127.0.0.1');
    }
    // Strip trailing /api if entered by mistake to prevent /api/api duplication
    if (formatted.endsWith('/api')) {
      formatted = formatted.substring(0, formatted.length - 4);
    }
    localStorage.setItem(API_SERVER_URL_KEY, formatted);
    localStorage.setItem('backend_api_url', formatted);
    api.defaults.baseURL = formatted;
    return formatted;
  } else {
    localStorage.removeItem(API_SERVER_URL_KEY);
    localStorage.removeItem('backend_api_url');
    const def = getBaseUrl();
    api.defaults.baseURL = def;
    return def;
  }
};

// Create Axios Instance
export const api = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000,
});

// Request Interceptor: Injects dynamic Base URL, JWT Token, and Cloudflare Headers
api.interceptors.request.use((config) => {
  config.baseURL = getBaseUrl();
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token && token !== 'mock_token') {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const cfKey = getCloudflareApiKey();
  if (cfKey) {
    config.headers['X-Cloudflare-Api-Key'] = cfKey;
    config.headers['CF-Access-Client-Secret'] = cfKey;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Response Interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('decision_assistant_refresh_token');
      if (refreshToken) {
        try {
          const currentBase = getBaseUrl();
          const res = await axios.post(`${currentBase}/api/auth/refresh/`, {
            refresh: refreshToken,
          });
          const newAccessToken = res.data.access;
          localStorage.setItem(AUTH_TOKEN_KEY, newAccessToken);
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return api(originalRequest);
        } catch (refreshErr) {
          localStorage.removeItem(AUTH_TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
        }
      }
    }
    return Promise.reject(error);
  }
);

// Real-Time API Services for MySQL Backend
export const authService = {
  login: async (email: string, password: string) => {
    const res = await api.post('/api/auth/login/', { email: email.trim(), password });
    if (res.data.access) {
      localStorage.setItem(AUTH_TOKEN_KEY, res.data.access);
    }
    if (res.data.refresh) {
      localStorage.setItem('decision_assistant_refresh_token', res.data.refresh);
    }
    if (res.data.user) {
      localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
    }
    return res;
  },
  register: async (data: any) => {
    const res = await api.post('/api/auth/register/', data);
    if (res.data.access) {
      localStorage.setItem(AUTH_TOKEN_KEY, res.data.access);
    }
    if (res.data.refresh) {
      localStorage.setItem('decision_assistant_refresh_token', res.data.refresh);
    }
    if (res.data.user) {
      localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
    }
    return res;
  },
  logout: () => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem('decision_assistant_refresh_token');
    localStorage.removeItem(USER_KEY);
  },
  getProfile: async () => {
    return api.get('/api/auth/profile/');
  },
  updateProfile: async (data: any) => {
    const res = await api.put('/api/auth/profile/', data);
    if (res.data) {
      localStorage.setItem(USER_KEY, JSON.stringify(res.data));
    }
    return res;
  }
};

export const decisionService = {
  getAll: async () => {
    return api.get('/api/decisions/');
  },
  getOne: async (id: number) => {
    return api.get(`/api/decisions/${id}/`);
  },
  create: async (data: any) => {
    return api.post('/api/decisions/', data);
  },
  delete: async (id: number) => {
    return api.delete(`/api/decisions/${id}/`);
  },
  update: async (id: number, data: any) => {
    return api.put(`/api/decisions/${id}/`, data);
  },
  // Sub resources
  addOption: async (decisionId: number, option: any) => {
    return api.post(`/api/decisions/${decisionId}/options/`, option);
  },
  addCriterion: async (decisionId: number, criterion: any) => {
    return api.post(`/api/decisions/${decisionId}/criteria/`, criterion);
  },
  saveScores: async (decisionId: number, scores: any[]) => {
    return api.post(`/api/decisions/${decisionId}/scores/`, { scores });
  },
  addProCon: async (decisionId: number, data: any) => {
    return api.post(`/api/decisions/${decisionId}/pros-cons/`, data);
  },
  addRisk: async (decisionId: number, data: any) => {
    return api.post(`/api/decisions/${decisionId}/risks/`, data);
  },
  saveFinancials: async (decisionId: number, data: any) => {
    return api.put(`/api/decisions/${decisionId}/financials/`, data);
  },
  getRecommendation: async (decisionId: number) => {
    return api.post(`/api/decisions/${decisionId}/recommendation/`);
  }
};

export const templateService = {
  getAll: async () => {
    return api.get('/api/templates/');
  }
};

export const analyticsService = {
  getInsights: async () => {
    return api.get('/api/insights/');
  }
};

export const adminService = {
  getDashboard: async () => {
    return api.get('/api/admin-dashboard/');
  },
  getUsers: async () => {
    return api.get('/api/auth/admin/users/');
  },
  updateUser: async (userId: number, data: any) => {
    return api.patch(`/api/auth/admin/users/${userId}/`, data);
  },
  updateUserStatus: async (userId: number, status: string) => {
    return api.patch(`/api/auth/admin/users/${userId}/`, { status });
  },
  deleteUser: async (userId: number) => {
    return api.delete(`/api/auth/admin/users/${userId}/`);
  }
};

export const aiService = {
  ask: async (decisionId: number, question: string) => {
    return api.post('/api/ai-chat/', { decision_id: decisionId, question });
  }
};
