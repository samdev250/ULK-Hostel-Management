import { apiClient } from './client.js';

export const healthApi = {
  getHealth() {
    return apiClient.get('/health');
  },
};

export default healthApi;
