import { apiClient } from './client.js';

export const studentsApi = {
  me() { return apiClient.get('/students/me'); },
  create(payload) { return apiClient.post('/students', payload); },
  update(payload) { return apiClient.patch('/students/me', payload); },
  list(params) { return apiClient.get('/students', { params }); },
  verify(id, isVerified) { return apiClient.patch(`/students/${id}/verify`, { isVerified }); },
};
