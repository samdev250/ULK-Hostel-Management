import { createUserScopedClient } from '../config/supabase.js';
import { AppError } from './response.js';

export function getClient(req) {
  return createUserScopedClient(req.accessToken);
}

export function requireAdmin(req) {
  if (req.user?.role !== 'admin') {
    throw new AppError(403, 'Administrator access required', undefined, 'FORBIDDEN');
  }
}

export async function getByIdOrThrow(client, table, id, label = 'Record') {
  const { data, error } = await client.from(table).select('*').eq('id', id).maybeSingle();
  if (error) throw new AppError(503, error.message, undefined, 'DATABASE_ERROR');
  if (!data) throw new AppError(404, `${label} not found`, undefined, 'NOT_FOUND');
  return data;
}

export async function listRecords(
  client,
  table,
  { page = 1, limit = 20, search, searchColumns = [], filters = {}, sortBy = 'created_at', sortOrder = 'desc', select = '*' } = {},
) {
  let query = client.from(table).select(select, { count: 'exact' });

  for (const [column, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== '') {
      query = query.eq(column, value);
    }
  }

  if (search && searchColumns.length > 0) {
    const parts = searchColumns.map((column) => `${column}.ilike.%${search}%`).join(',');
    query = query.or(parts);
  }

  const from = (page - 1) * limit;
  const to = from + limit - 1;
  query = query.order(sortBy, { ascending: sortOrder === 'asc' }).range(from, to);

  const { data, error, count } = await query;
  if (error) throw new AppError(503, error.message, undefined, 'DATABASE_ERROR');

  return {
    items: data ?? [],
    meta: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
  };
}

export function handleSupabaseError(error, fallbackMessage = 'Database operation failed') {
  if (!error) return;
  if (error.code === '23505') {
    throw new AppError(409, 'A conflicting record already exists', undefined, 'CONFLICT');
  }
  if (error.code === '23503') {
    throw new AppError(400, 'Referenced record does not exist', undefined, 'INVALID_REFERENCE');
  }
  if (error.code === '23514' || error.code === 'P0001') {
    throw new AppError(400, error.message || 'Business rule violation', undefined, 'BUSINESS_RULE_VIOLATION');
  }
  throw new AppError(503, error.message || fallbackMessage, undefined, 'DATABASE_ERROR');
}
