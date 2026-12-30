import { AppError } from '../utils/response.js';
import { getClient, getByIdOrThrow, handleSupabaseError, listRecords, requireAdmin } from '../utils/query.js';

export async function listAcademicPeriods(req, options) {
  return listRecords(getClient(req), 'academic_periods', {
    ...options,
    sortBy: 'semester_start',
    sortOrder: 'desc',
    searchColumns: ['name', 'academic_year'],
  });
}

export async function getActivePeriod(req) {
  const { data, error } = await getClient(req)
    .from('academic_periods')
    .select('*')
    .eq('is_active', true)
    .maybeSingle();
  handleSupabaseError(error);
  return data;
}

export async function getActiveApplicationPeriod(req) {
  const period = await getActivePeriod(req);
  if (!period) throw new AppError(409, 'No active academic period is configured', undefined, 'NO_ACTIVE_PERIOD');
  const now = Date.now();
  if (now < new Date(period.application_start).getTime() || now > new Date(period.application_end).getTime()) {
    throw new AppError(403, 'The application window for this semester is closed', undefined, 'APPLICATION_CLOSED');
  }
  return period;
}

export async function createAcademicPeriod(req, payload) {
  requireAdmin(req);
  const client = getClient(req);
  if (payload.isActive) {
    const { data: existing } = await client.from('academic_periods').select('id').eq('is_active', true).maybeSingle();
    if (existing) throw new AppError(409, 'Another academic period is already active', undefined, 'ACTIVE_PERIOD_EXISTS');
  }
  const { data, error } = await client.from('academic_periods').insert({
    academic_year: payload.academicYear,
    semester: payload.semester,
    name: payload.name,
    application_start: payload.applicationStart,
    application_end: payload.applicationEnd,
    semester_start: payload.semesterStart,
    semester_end: payload.semesterEnd,
    is_active: payload.isActive ?? false,
  }).select('*').single();
  handleSupabaseError(error);
  return data;
}

export async function updateAcademicPeriod(req, id, payload) {
  requireAdmin(req);
  const client = getClient(req);
  await getByIdOrThrow(client, 'academic_periods', id, 'Academic period');

  if (payload.isActive) {
    const { data: existing } = await client.from('academic_periods').select('id').eq('is_active', true).maybeSingle();
    if (existing && existing.id !== id) {
      const { error: clearError } = await client.from('academic_periods').update({ is_active: false }).eq('id', existing.id);
      handleSupabaseError(clearError);
    }
  }

  const updates = {};
  const mapping = {
    academicYear: 'academic_year', semester: 'semester', name: 'name',
    applicationStart: 'application_start', applicationEnd: 'application_end',
    semesterStart: 'semester_start', semesterEnd: 'semester_end', isActive: 'is_active',
  };
  for (const [key, column] of Object.entries(mapping)) {
    if (payload[key] !== undefined) updates[column] = payload[key];
  }

  const { data, error } = await client.from('academic_periods').update(updates).eq('id', id).select('*').maybeSingle();
  handleSupabaseError(error);
  return data;
}
