import { apiClient } from './client.js';

export const maintenanceApi = {
  list(params) { return apiClient.get('/maintenance', { params }); },
  create(payload) { return apiClient.post('/maintenance', payload); },
  updates(id) { return apiClient.get(`/maintenance/${id}/updates`); },
  updateStatus(id, payload) { return apiClient.patch(`/maintenance/${id}/status`, payload); },
};

export const occupancyApi = {
  list(params) { return apiClient.get('/occupancy', { params }); },
  checkIn(payload) { return apiClient.post('/occupancy/check-in', payload); },
  checkOut(payload) { return apiClient.post('/occupancy/check-out', payload); },
};

export const inquiriesApi = {
  list(params) { return apiClient.get('/inquiries', { params }); },
  get(id) { return apiClient.get(`/inquiries/${id}`); },
  create(payload) { return apiClient.post('/inquiries', payload); },
  reply(id, body) { return apiClient.post(`/inquiries/${id}/messages`, { body }); },
  updateStatus(id, status) { return apiClient.patch(`/inquiries/${id}/status`, { status }); },
};

export const notificationsApi = {
  list(params) { return apiClient.get('/notifications', { params }); },
  unreadCount() { return apiClient.get('/notifications/unread-count'); },
  markRead(id) { return apiClient.patch(`/notifications/${id}/read`); },
  markAllRead() { return apiClient.patch('/notifications/read-all'); },
};
