import { getSplashData } from '../services/splash.service.js';
import { sendSuccess } from '../utils/response.js';

export async function getSplash(_req, res) {
  const data = await getSplashData();
  return sendSuccess(res, data, 'Public splash overview');
}
