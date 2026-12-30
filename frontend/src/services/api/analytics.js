import { apiClient } from './client.js';

export const analyticsApi = {
  overview() { return apiClient.get('/analytics/overview'); },
  semesterComparison() { return apiClient.get('/analytics/semester-comparison'); },
};

export const reportsApi = {
  exportJson(params) { return apiClient.get('/reports/export', { params: { ...params, format: 'json' } }); },
  exportFile(format, params) {
    return apiClient.get('/reports/export', { params: { ...params, format }, responseType: 'blob' });
  },
};
