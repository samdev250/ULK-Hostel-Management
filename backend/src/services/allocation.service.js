import { AppError } from '../utils/response.js';
import { getClient, getByIdOrThrow, handleSupabaseError, listRecords, requireAdmin } from '../utils/query.js';
import { ensureBedAllocatable } from './bed.service.js';
import { createNotification } from './notification.service.js';

export async function allocateBed(req, { bookingId, bedId, notes }) {
  requireAdmin(req);
  const client = getClient(req);

  const booking = await getByIdOrThrow(client, 'bookings', bookingId, 'Booking');
  if (booking.status !== 'approved') {
    throw new AppError(409, 'Only approved bookings can be allocated a bed', undefined, 'BOOKING_NOT_APPROVED');
  }

  const { data: existing, error: existingError } = await client
    .from('allocations')
    .select('id')
    .eq('booking_id', bookingId)
    .maybeSingle();
  handleSupabaseError(existingError);
  if (existing) throw new AppError(409, 'This booking already has an allocation', undefined, 'ALLOCATION_EXISTS');

  await ensureBedAllocatable(client, bedId, booking.academic_period_id);

  const { data, error } = await client.from('allocations').insert({
    booking_id: bookingId,
    bed_id: bedId,
    student_id: booking.student_id,
    academic_period_id: booking.academic_period_id,
    allocated_by: req.user.id,
    notes: notes ?? null,
  }).select('*').single();
  handleSupabaseError(error);

  const { data: student } = await client.from('students').select('profile_id').eq('id', booking.student_id).maybeSingle();
  if (student?.profile_id) {
    await createNotification(client, {
      userId: student.profile_id,
      title: 'Bed allocated',
      body: 'Your accommodation allocation has been confirmed. Check your accommodation details.',
      type: 'allocation',
      link: '/student/accommodation',
      metadata: { allocationId: data.id, bookingId },
    });
  }

  return data;
}

export async function releaseAllocation(req, id, reason = 'Released by administrator') {
  requireAdmin(req);
  const client = getClient(req);
  const allocation = await getByIdOrThrow(client, 'allocations', id, 'Allocation');
  if (allocation.status !== 'active') {
    throw new AppError(409, 'Only active allocations can be released', undefined, 'ALLOCATION_NOT_ACTIVE');
  }

  const { data, error } = await client.from('allocations')
    .update({ status: 'released', released_at: new Date().toISOString(), notes: reason })
    .eq('id', id)
    .select('*')
    .maybeSingle();
  handleSupabaseError(error);

  await client.from('occupancy_records')
    .update({ status: 'checked_out', check_out_at: new Date().toISOString(), notes: reason })
    .eq('allocation_id', id)
    .is('check_out_at', null);

  return data;
}

export async function listAllocations(req, options) {
  return listRecords(getClient(req), 'allocations', {
    ...options,
    select: '*, beds(bed_label, rooms(room_number, room_type, hostel_id, hostels(name)))',
  });
}
