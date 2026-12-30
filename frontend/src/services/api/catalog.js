import { apiClient } from './client.js';

export const hostelsApi = {
  list(params) { return apiClient.get('/hostels', { params }); },
  get(id) { return apiClient.get(`/hostels/${id}`); },
  create(payload) { return apiClient.post('/hostels', payload); },
  update(id, payload) { return apiClient.patch(`/hostels/${id}`, payload); },
  addFacility(id, facility) { return apiClient.post(`/hostels/${id}/facilities`, { facility }); },
  removeFacility(id, facilityId) { return apiClient.delete(`/hostels/${id}/facilities/${facilityId}`); },
  addImage(id, payload) { return apiClient.post(`/hostels/${id}/images`, payload); },
  removeImage(id, imageId) { return apiClient.delete(`/hostels/${id}/images/${imageId}`); },
};

export const roomsApi = {
  list(params) { return apiClient.get('/rooms', { params }); },
  get(id) { return apiClient.get(`/rooms/${id}`); },
  create(payload) { return apiClient.post('/rooms', payload); },
  update(id, payload) { return apiClient.patch(`/rooms/${id}`, payload); },
  remove(id) { return apiClient.delete(`/rooms/${id}`); },
};

export const bedsApi = {
  list(params) { return apiClient.get('/beds', { params }); },
  availability(params) { return apiClient.get('/beds/availability', { params }); },
  create(payload) { return apiClient.post('/beds', payload); },
  update(id, payload) { return apiClient.patch(`/beds/${id}`, payload); },
  remove(id) { return apiClient.delete(`/beds/${id}`); },
};

export const academicPeriodsApi = {
  list(params) { return apiClient.get('/academic-periods', { params }); },
  active() { return apiClient.get('/academic-periods/active'); },
  create(payload) { return apiClient.post('/academic-periods', payload); },
  update(id, payload) { return apiClient.patch(`/academic-periods/${id}`, payload); },
};
