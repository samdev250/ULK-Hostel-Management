import { AppError } from '../utils/response.js';
import { getClient, getByIdOrThrow, handleSupabaseError, listRecords, requireAdmin } from '../utils/query.js';
import { getActiveApplicationPeriod } from './academicPeriod.service.js';
import { getStudentForUser } from './student.service.js';
import { loadActiveRules, rankWaitlistedStudents, scoreStudent } from './prioritization.service.js';
import { createNotification } from './notification.service.js';
import { ensureBedAllocatable } from './bed.service.js';

export async function joinWaitingList(req, payload) {
  if (req.user.role !== 'student') {
    throw new AppError(403, 'Only students can join the waiting list', undefined, 'FORBIDDEN');
  }
  const client = getClient(req);
  const period = await getActiveApplicationPeriod(req);
  const student = await getStudentForUser(client, req.user.id);
  if (!student) throw new AppError(409, 'Complete your student profile first', undefined, 'PROFILE_INCOMPLETE');

  const { data: prefs } = await client.from('accommodation_preferences')
    .select('*')
    .eq('student_id', student.id)
    .eq('academic_period_id', period.id)
    .maybeSingle();
  const rules = await loadActiveRules(client);
  const priorityScore = scoreStudent(student, prefs, rules).score;
  const preferredHostelIds = payload.preferredHostelIds ?? prefs?.preferred_hostel_ids ?? [];

  const { data, error } = await client.from('waiting_list').upsert({
    student_id: student.id,
    academic_period_id: period.id,
    preferred_hostel_ids: preferredHostelIds,
    priority_score: priorityScore,
    status: 'waiting',
  }, { onConflict: 'student_id,academic_period_id' }).select('*').single();
  handleSupabaseError(error);

  await createNotification(client, {
    userId: req.user.id,
    title: 'Added to waiting list',
    body: 'You have been registered on the accommodation waiting list.',
    type: 'waiting_list',
    link: '/student/waiting-list',
  });

  return data;
}

export async function listWaitingList(req, options) {
  const client = getClient(req);
  const result = await listRecords(client, 'waiting_list', {
    ...options,
    select: '*, students(student_number, program, year_of_study, profiles!students_profile_id_fkey(full_name, email, is_verified))',
  });
  if (options.ranked && req.user.role === 'admin') {
    const periodId = options.filters?.academic_period_id ?? (await getActiveApplicationPeriod(req)).id;
    const ranked = await rankWaitlistedStudents(client, periodId);
    const scoreMap = new Map(ranked.map((row) => [row.waitingListId, row]));
    return {
      ...result,
      items: result.items.map((item) => ({
        ...item,
        ranking: scoreMap.get(item.id) ?? null,
      })).sort((a, b) => (b.ranking?.priorityScore ?? b.priority_score) - (a.ranking?.priorityScore ?? a.priority_score)),
    };
  }
  return result;
}

export async function offerVacancy(req, id, { bedId, expiresAt }) {
  requireAdmin(req);
  const client = getClient(req);
  const entry = await getByIdOrThrow(client, 'waiting_list', id, 'Waiting list entry');
  if (entry.status !== 'waiting') {
    throw new AppError(409, 'Only waiting entries can receive an offer', undefined, 'INVALID_WAITING_STATUS');
  }
  await ensureBedAllocatable(client, bedId, entry.academic_period_id);

  const { data, error } = await client.from('waiting_list').update({
    status: 'offered',
    offered_bed_id: bedId,
    offer_expires_at: expiresAt ?? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
  }).eq('id', id).select('*').maybeSingle();
  handleSupabaseError(error);

  const { data: student } = await client.from('students').select('profile_id').eq('id', entry.student_id).maybeSingle();
  if (student?.profile_id) {
    await createNotification(client, {
      userId: student.profile_id,
      title: 'Accommodation offer available',
      body: 'A bed has been offered to you from the waiting list. Please respond before it expires.',
      type: 'waiting_list',
      link: '/student/waiting-list',
      metadata: { waitingListId: id, bedId },
    });
  }
  return data;
}

export async function respondToOffer(req, id, accept) {
  if (req.user.role !== 'student') {
    throw new AppError(403, 'Only students can respond to offers', undefined, 'FORBIDDEN');
  }
  const client = getClient(req);
  const entry = await getByIdOrThrow(client, 'waiting_list', id, 'Waiting list entry');
  const student = await getStudentForUser(client, req.user.id);
  if (entry.student_id !== student?.id) {
    throw new AppError(403, 'You are not allowed to respond to this offer', undefined, 'FORBIDDEN');
  }
  if (entry.status !== 'offered') {
    throw new AppError(409, 'There is no pending offer for this entry', undefined, 'NO_PENDING_OFFER');
  }

  if (!accept) {
    const { data, error } = await client.from('waiting_list')
      .update({ status: 'waiting', offered_bed_id: null, offer_expires_at: null })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    handleSupabaseError(error);
    return data;
  }

  const { data: result, error } = await client.rpc('accept_waiting_list_offer', { p_waiting_list_id: id });
  handleSupabaseError(error);

  const { data: updatedEntry } = await client.from('waiting_list').select('*').eq('id', id).maybeSingle();
  await createNotification(client, {
    userId: req.user.id,
    title: 'Waiting list offer accepted',
    body: 'Your bed allocation is confirmed.',
    type: 'allocation',
    link: '/student/accommodation',
    metadata: { allocationId: result?.allocation?.id },
  });
  return { waitingListEntry: updatedEntry, allocation: result?.allocation };
}

export async function removeFromWaitingList(req, id) {
  requireAdmin(req);
  const client = getClient(req);
  await getByIdOrThrow(client, 'waiting_list', id, 'Waiting list entry');
  const { data, error } = await client.from('waiting_list')
    .update({ status: 'removed', offered_bed_id: null, offer_expires_at: null })
    .eq('id', id)
    .select('*')
    .maybeSingle();
  handleSupabaseError(error);
  return data;
}
