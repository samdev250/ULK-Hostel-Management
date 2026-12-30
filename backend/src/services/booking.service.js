import { AppError } from '../utils/response.js';
import { generateBookingReference } from '../utils/bookingReference.js';
import { getClient, getByIdOrThrow, handleSupabaseError, listRecords, requireAdmin } from '../utils/query.js';
import { getActiveApplicationPeriod } from './academicPeriod.service.js';
import { getStudentForUser } from './student.service.js';
import { createNotification } from './notification.service.js';
import { allocateBed } from './allocation.service.js';

const STUDENT_REVIEW_TRANSITIONS = {
  pending: ['approved', 'rejected', 'cancelled', 'waitlisted'],
  waitlisted: ['approved', 'rejected', 'cancelled'],
  approved: ['cancelled'],
};

export async function createBooking(req, payload) {
  if (req.user.role !== 'student') {
    throw new AppError(403, 'Only students can submit accommodation applications', undefined, 'FORBIDDEN');
  }
  const client = getClient(req);
  const period = await getActiveApplicationPeriod(req);
  const student = await getStudentForUser(client, req.user.id);
  if (!student) {
    throw new AppError(409, 'Complete your student profile before applying', undefined, 'PROFILE_INCOMPLETE');
  }
  if (student.enrollment_status !== 'active') {
    throw new AppError(403, 'Only actively enrolled students may apply', undefined, 'NOT_ELIGIBLE');
  }

  const { data: existing, error: existingError } = await client.from('bookings')
    .select('id, status')
    .eq('student_id', student.id)
    .eq('academic_period_id', period.id)
    .in('status', ['pending', 'approved', 'waitlisted'])
    .maybeSingle();
  handleSupabaseError(existingError);
  if (existing) {
    throw new AppError(409, 'You already have an active application for this semester', undefined, 'DUPLICATE_BOOKING');
  }

  if (payload.preferences) {
    const prefs = {
      student_id: student.id,
      academic_period_id: period.id,
      preferred_hostel_ids: payload.preferences.preferredHostelIds ?? [],
      preferred_room_type: payload.preferences.preferredRoomType ?? null,
      max_monthly_rent: payload.preferences.maxMonthlyRent ?? null,
      needs_accessibility: payload.preferences.needsAccessibility ?? false,
      notes: payload.preferences.notes ?? null,
    };
    const { error: prefError } = await client.from('accommodation_preferences').upsert(prefs, {
      onConflict: 'student_id,academic_period_id',
    });
    handleSupabaseError(prefError);
  }

  const { data, error } = await client.from('bookings').insert({
    reference: generateBookingReference(),
    student_id: student.id,
    academic_period_id: period.id,
    status: 'pending',
    preferences: payload.preferences ?? {},
  }).select('*').single();
  handleSupabaseError(error);

  await createNotification(client, {
    userId: req.user.id,
    title: 'Application submitted',
    body: `Your accommodation application ${data.reference} has been received.`,
    type: 'booking',
    link: '/student/bookings',
    metadata: { bookingId: data.id, reference: data.reference },
  });

  return data;
}

export async function listBookings(req, options) {
  return listRecords(getClient(req), 'bookings', {
    ...options,
    searchColumns: ['reference'],
    select: '*, academic_periods(name, academic_year, semester), students(student_number, program, year_of_study, profiles!students_profile_id_fkey(full_name, email, is_verified))',
  });
}

export async function getBooking(req, id) {
  const client = getClient(req);
  const booking = await getByIdOrThrow(client, 'bookings', id, 'Booking');
  const { data: history } = await client.from('booking_status_history')
    .select('*, profiles(full_name)')
    .eq('booking_id', id)
    .order('created_at');
  return { ...booking, history: history ?? [] };
}

export async function reviewBooking(req, id, { decision, rejectionReason, reviewNotes, bedId }) {
  requireAdmin(req);
  const client = getClient(req);
  const booking = await getByIdOrThrow(client, 'bookings', id, 'Booking');

  if (!(STUDENT_REVIEW_TRANSITIONS[booking.status] ?? []).includes(decision)) {
    throw new AppError(409, `Cannot move booking from ${booking.status} to ${decision}`, undefined, 'INVALID_STATUS_TRANSITION');
  }
  if (decision === 'rejected' && !rejectionReason) {
    throw new AppError(400, 'A rejection reason is required', undefined, 'REJECTION_REASON_REQUIRED');
  }

  const updates = {
    status: decision,
    reviewed_by: req.user.id,
    reviewed_at: new Date().toISOString(),
    review_notes: reviewNotes ?? null,
    rejection_reason: decision === 'rejected' ? rejectionReason : null,
  };
  const { data, error } = await client.from('bookings').update(updates).eq('id', id).select('*').maybeSingle();
  handleSupabaseError(error);

  if (decision === 'approved' && bedId) {
    await allocateBed(req, { bookingId: id, bedId });
  }

  const { data: student } = await client.from('students').select('profile_id').eq('id', booking.student_id).maybeSingle();
  if (student?.profile_id) {
    const messages = {
      approved: 'Your accommodation application has been approved.',
      rejected: `Your application was rejected. Reason: ${rejectionReason}`,
      waitlisted: 'Your application has been placed on the waiting list.',
      cancelled: 'Your application has been cancelled.',
    };
    await createNotification(client, {
      userId: student.profile_id,
      title: `Application ${decision}`,
      body: messages[decision],
      type: decision === 'waitlisted' ? 'waiting_list' : 'booking',
      link: '/student/bookings',
      metadata: { bookingId: id, decision },
    });
  }

  return data;
}

export async function cancelBooking(req, id, reason) {
  const client = getClient(req);
  const booking = await getByIdOrThrow(client, 'bookings', id, 'Booking');
  const isOwner = req.user.role === 'student' && booking.student_id === (await getStudentForUser(client, req.user.id))?.id;
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError(403, 'You are not allowed to cancel this booking', undefined, 'FORBIDDEN');
  }
  if (isOwner && booking.status !== 'pending') {
    throw new AppError(409, 'Only pending applications can be cancelled by a student', undefined, 'INVALID_STATUS_TRANSITION');
  }
  if (req.user.role === 'admin' && !['pending', 'approved', 'waitlisted'].includes(booking.status)) {
    throw new AppError(409, 'This booking cannot be cancelled', undefined, 'INVALID_STATUS_TRANSITION');
  }

  if (booking.status === 'approved') {
    const { data: allocation } = await client.from('allocations').select('id').eq('booking_id', id).eq('status', 'active').maybeSingle();
    if (allocation) {
      await client.from('allocations').update({ status: 'released', released_at: new Date().toISOString() }).eq('id', allocation.id);
    }
  }

  const { data, error } = await client.from('bookings')
    .update({ status: 'cancelled', reviewed_by: req.user.id, reviewed_at: new Date().toISOString(), rejection_reason: reason ?? null })
    .eq('id', id)
    .select('*')
    .maybeSingle();
  handleSupabaseError(error);
  return data;
}

export async function getBookingHistory(req, id) {
  const client = getClient(req);
  await getByIdOrThrow(client, 'bookings', id, 'Booking');
  const { data, error } = await client.from('booking_status_history')
    .select('*, profiles(full_name)')
    .eq('booking_id', id)
    .order('created_at');
  handleSupabaseError(error);
  return data ?? [];
}

export async function getOrCreatePreferences(req, payload) {
  const client = getClient(req);
  const student = await getStudentForUser(client, req.user.id);
  if (!student) throw new AppError(409, 'Student profile required', undefined, 'PROFILE_INCOMPLETE');
  const period = await getActiveApplicationPeriod(req);

  const record = {
    student_id: student.id,
    academic_period_id: period.id,
    preferred_hostel_ids: payload.preferredHostelIds ?? [],
    preferred_room_type: payload.preferredRoomType ?? null,
    max_monthly_rent: payload.maxMonthlyRent ?? null,
    needs_accessibility: payload.needsAccessibility ?? false,
    notes: payload.notes ?? null,
  };
  const { data, error } = await client.from('accommodation_preferences')
    .upsert(record, { onConflict: 'student_id,academic_period_id' })
    .select('*')
    .single();
  handleSupabaseError(error);
  return data;
}
