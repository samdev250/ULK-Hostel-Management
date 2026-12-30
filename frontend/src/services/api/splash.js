import { apiClient } from './client.js';

export const splashApi = {
  getSplash() {
    return apiClient.get('/public/splash');
  },
};

export default splashApi;
