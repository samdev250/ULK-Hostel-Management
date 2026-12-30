import { AppError } from '../utils/response.js';
import { getClient, handleSupabaseError, listRecords } from '../utils/query.js';

export async function createNotification(client, { userId, title, body = '', type = 'info', link = null, metadata = {} }) {
  const { error } = await client.from('notifications').insert({
    user_id: userId,
    title,
    body,
    type,
    link,
    metadata,
  });
  handleSupabaseError(error);
}

export async function listNotifications(req, options) {
  return listRecords(getClient(req), 'notifications', {
    ...options,
    filters: { ...options.filters, user_id: req.user.id },
    sortBy: 'created_at',
    sortOrder: 'desc',
  });
}

export async function getUnreadCount(req) {
  const { count, error } = await getClient(req)
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', req.user.id)
    .eq('is_read', false);
  handleSupabaseError(error);
  return { unreadCount: count ?? 0 };
}

export async function markNotificationRead(req, id) {
  const client = getClient(req);
  const { data, error } = await client.from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', req.user.id)
    .select('*')
    .maybeSingle();
  handleSupabaseError(error);
  if (!data) throw new AppError(404, 'Notification not found', undefined, 'NOT_FOUND');
  return data;
}

export async function markAllNotificationsRead(req) {
  const client = getClient(req);
  const { error } = await client.from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('user_id', req.user.id)
    .eq('is_read', false);
  handleSupabaseError(error);
  return { updated: true };
}
