import axios from 'axios';
import { API_CONFIG } from '../../constants/config.js';

export const apiClient = axios.create({
  baseURL: API_CONFIG.baseURL,
  timeout: API_CONFIG.timeout,
  headers: { 'Content-Type': 'application/json' },
});

export function setAccessToken(token) {
  if (token) {
    apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common.Authorization;
  }
}

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const payload = error.response?.data;
    const normalized = new Error(payload?.error?.message ?? error.message ?? 'Request failed');
    normalized.status = error.response?.status ?? 0;
    normalized.code = payload?.error?.code ?? 'NETWORK_ERROR';
    normalized.details = payload?.error?.details;
    return Promise.reject(normalized);
  },
);
