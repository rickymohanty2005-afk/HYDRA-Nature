import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 25000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach token from localStorage if available (in addition to cookies)
api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('hydra_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Ignore storage access errors
  }
  // When sending FormData, let the browser/axios set the multipart/form-data boundary automatically
  if (config.data instanceof FormData && config.headers) {
    delete config.headers['Content-Type'];
  }
  return config;
});

// Response interceptor for unified error extraction while preserving status/response metadata
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred. Please try again.';
    const enhancedError = new Error(message) as Error & {
      status?: number;
      code?: string;
      response?: unknown;
    };
    enhancedError.status = error.response?.status;
    enhancedError.code = error.code;
    enhancedError.response = error.response;
    return Promise.reject(enhancedError);
  }
);
