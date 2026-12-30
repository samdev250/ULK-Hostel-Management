import { getSupabaseClient } from './supabase.js';

/**
 * Verifies database connectivity using a lightweight query.
 * Returns a structured status instead of throwing so health checks stay reliable.
 */
export async function checkDatabaseConnection() {
  const configUrl = process.env.SUPABASE_URL;
  if (!configUrl) {
    return { status: 'not_configured', message: 'SUPABASE_URL is not set' };
  }

  try {
    const client = getSupabaseClient();
    const { error } = await client.from('profiles').select('id').limit(1);
    if (error) {
      return { status: 'unavailable', message: error.message };
    }
    return { status: 'connected' };
  } catch (error) {
    return { status: 'unavailable', message: error.message };
  }
}

export default { checkDatabaseConnection };
