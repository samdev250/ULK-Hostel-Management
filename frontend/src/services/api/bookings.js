import { apiClient } from './client.js';

export const bookingsApi = {
  list(params) { return apiClient.get('/bookings', { params }); },
  get(id) { return apiClient.get(`/bookings/${id}`); },
  history(id) { return apiClient.get(`/bookings/${id}/history`); },
  recommendations(params) { return apiClient.get('/bookings/recommendations', { params }); },
  create(payload) { return apiClient.post('/bookings', payload); },
  savePreferences(payload) { return apiClient.put('/bookings/preferences', payload); },
  review(id, payload) { return apiClient.patch(`/bookings/${id}/review`, payload); },
  cancel(id, reason) { return apiClient.post(`/bookings/${id}/cancel`, { reason }); },
  recommendedBeds(id) { return apiClient.get(`/bookings/${id}/recommended-beds`); },
};

export const allocationsApi = {
  list(params) { return apiClient.get('/allocations', { params }); },
  suggest(bookingId) { return apiClient.get(`/allocations/suggest/${bookingId}`); },
  create(payload) { return apiClient.post('/allocations', payload); },
  release(id, reason) { return apiClient.patch(`/allocations/${id}/release`, { reason }); },
};

export const waitingListApi = {
  list(params) { return apiClient.get('/waiting-list', { params }); },
  join(payload) { return apiClient.post('/waiting-list', payload); },
  offer(id, payload) { return apiClient.patch(`/waiting-list/${id}/offer`, payload); },
  respond(id, accept) { return apiClient.patch(`/waiting-list/${id}/respond`, { accept }); },
  remove(id) { return apiClient.delete(`/waiting-list/${id}`); },
};
