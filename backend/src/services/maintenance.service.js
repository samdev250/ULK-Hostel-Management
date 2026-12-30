import { AppError } from '../utils/response.js';
import { getClient, getByIdOrThrow, handleSupabaseError, listRecords, requireAdmin } from '../utils/query.js';
import { getStudentForUser } from './student.service.js';
import { createNotification } from './notification.service.js';

export async function createMaintenanceRequest(req, payload) {
  const client = getClient(req);
  const student = await getStudentForUser(client, req.user.id);
  if (!student) throw new AppError(409, 'Student profile required', undefined, 'PROFILE_INCOMPLETE');

  const { data, error } = await client.from('maintenance_requests').insert({
    student_id: student.id,
    bed_id: payload.bedId ?? null,
    allocation_id: payload.allocationId ?? null,
    title: payload.title,
    description: payload.description ?? '',
    category: payload.category ?? 'other',
    priority: payload.priority ?? 'medium',
    image_path: payload.imagePath ?? null,
  }).select('*').single();
  handleSupabaseError(error);
  return data;
}

export async function listMaintenanceRequests(req, options) {
  return listRecords(getClient(req), 'maintenance_requests', {
    ...options,
    searchColumns: ['title', 'description'],
    select: '*, students(student_number, profiles!students_profile_id_fkey(full_name, email))',
  });
}

export async function updateMaintenanceStatus(req, id, { status, note }) {
  requireAdmin(req);
  const client = getClient(req);
  const request = await getByIdOrThrow(client, 'maintenance_requests', id, 'Maintenance request');

  const { data, error } = await client.from('maintenance_requests').update({
    status,
    resolved_at: ['resolved', 'closed'].includes(status) ? new Date().toISOString() : null,
  }).eq('id', id).select('*').maybeSingle();
  handleSupabaseError(error);

  const { error: updateError } = await client.from('maintenance_updates').insert({
    request_id: id,
    updated_by: req.user.id,
    status,
    note: note ?? '',
  });
  handleSupabaseError(updateError);

  const { data: student } = await client.from('students').select('profile_id').eq('id', request.student_id).maybeSingle();
  if (student?.profile_id) {
    await createNotification(client, {
      userId: student.profile_id,
      title: `Maintenance request ${status}`,
      body: `Your report "${request.title}" is now ${status.replace('_', ' ')}.`,
      type: 'maintenance',
      link: '/student/maintenance',
      metadata: { requestId: id, status },
    });
  }
  return data;
}

export async function listMaintenanceUpdates(req, requestId) {
  const client = getClient(req);
  await getByIdOrThrow(client, 'maintenance_requests', requestId, 'Maintenance request');
  const { data, error } = await client.from('maintenance_updates')
    .select('*, profiles(full_name)')
    .eq('request_id', requestId)
    .order('created_at');
  handleSupabaseError(error);
  return data ?? [];
}
