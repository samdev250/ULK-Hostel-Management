import { AppError } from '../utils/response.js';
import { getClient, getByIdOrThrow, handleSupabaseError, listRecords, requireAdmin } from '../utils/query.js';
import { createNotification } from './notification.service.js';

export async function checkIn(req, { allocationId, notes }) {
  requireAdmin(req);
  const client = getClient(req);
  const allocation = await getByIdOrThrow(client, 'allocations', allocationId, 'Allocation');
  if (allocation.status !== 'active') {
    throw new AppError(409, 'Check-in requires an active allocation', undefined, 'ALLOCATION_NOT_ACTIVE');
  }

  const { data: existing } = await client.from('occupancy_records')
    .select('id, status')
    .eq('allocation_id', allocationId)
    .maybeSingle();
  if (existing) throw new AppError(409, 'Occupancy record already exists for this allocation', undefined, 'OCCUPANCY_EXISTS');

  const { data, error } = await client.from('occupancy_records').insert({
    allocation_id: allocationId,
    student_id: allocation.student_id,
    bed_id: allocation.bed_id,
    status: 'checked_in',
    check_in_at: new Date().toISOString(),
    recorded_by: req.user.id,
    notes: notes ?? null,
  }).select('*').single();
  handleSupabaseError(error);

  const { data: student } = await client.from('students').select('profile_id').eq('id', allocation.student_id).maybeSingle();
  if (student?.profile_id) {
    await createNotification(client, {
      userId: student.profile_id,
      title: 'Check-in recorded',
      body: 'Your hostel check-in has been recorded.',
      type: 'allocation',
      link: '/student/accommodation',
    });
  }
  return data;
}

export async function checkOut(req, { allocationId, status = 'checked_out', notes }) {
  requireAdmin(req);
  const client = getClient(req);
  const { data: record, error: lookupError } = await client.from('occupancy_records')
    .select('*')
    .eq('allocation_id', allocationId)
    .maybeSingle();
  handleSupabaseError(lookupError);
  if (!record) throw new AppError(404, 'Occupancy record not found', undefined, 'NOT_FOUND');

  const updates = {
    status,
    check_out_at: new Date().toISOString(),
    recorded_by: req.user.id,
    notes: notes ?? record.notes,
  };
  const { data, error } = await client.from('occupancy_records')
    .update(updates)
    .eq('id', record.id)
    .select('*')
    .maybeSingle();
  handleSupabaseError(error);

  if (status === 'early_departure' || status === 'checked_out') {
    await client.from('allocations')
      .update({ status: 'released', released_at: new Date().toISOString() })
      .eq('id', record.allocation_id)
      .eq('status', 'active');
  }
  return data;
}

export async function listOccupancyRecords(req, options) {
  return listRecords(getClient(req), 'occupancy_records', {
    ...options,
    select: '*, students(student_number, profiles!students_profile_id_fkey(full_name, email)), beds(bed_label, rooms(room_number, hostel_id, hostels(name)))',
  });
}
