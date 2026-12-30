import { checkDatabaseConnection } from '../config/database.js';
import { getSupabaseConfig } from '../config/supabase.js';
import { sendSuccess } from '../utils/response.js';
import { API_VERSION, HEALTH_STATUS } from '../constants/index.js';

export async function getHealth(_req, res) {
  const database = await checkDatabaseConnection();
  const supabase = getSupabaseConfig();
  const status = database.status === 'connected' ? HEALTH_STATUS.OK : HEALTH_STATUS.DEGRADED;

  return sendSuccess(
    res,
    {
      status,
      service: 'ulk-hostel-backend',
      version: API_VERSION,
      timestamp: new Date().toISOString(),
      checks: {
        api: HEALTH_STATUS.OK,
        database,
        supabaseConfigured: supabase.configured,
      },
    },
    'Service health status',
    status === HEALTH_STATUS.OK ? 200 : 200,
  );
}

export function getRoot(_req, res) {
  return sendSuccess(res, {
    service: 'ULK-KIGALI Hostel Management API',
    version: API_VERSION,
    docs: '/api/v1/health',
  });
}
