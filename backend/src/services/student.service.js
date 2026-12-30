import { AppError } from '../utils/response.js';
import { getClient, handleSupabaseError, listRecords, requireAdmin } from '../utils/query.js';

export async function getStudentForUser(client, userId) {
  const { data, error } = await client
    .from('students')
    .select('*, profiles!students_profile_id_fkey(full_name, email, phone, is_verified)')
    .eq('profile_id', userId)
    .maybeSingle();
  handleSupabaseError(error);
  return data;
}

export async function listStudents(req, options) {
  requireAdmin(req);
  return listRecords(getClient(req), 'students', {
    ...options,
    searchColumns: ['student_number', 'program', 'faculty'],
    select: '*, profiles!students_profile_id_fkey(full_name, email, phone, is_verified)',
  });
}

export async function updateOwnProfile(req, payload) {
  const client = getClient(req);
  const student = await getStudentForUser(client, req.user.id);

  if (payload.fullName || payload.phone) {
    const profileUpdate = {};
    if (payload.fullName) profileUpdate.full_name = payload.fullName;
    if (payload.phone) profileUpdate.phone = payload.phone;
    const { error } = await client.from('profiles').update(profileUpdate).eq('id', req.user.id);
    handleSupabaseError(error);
  }

  const studentUpdate = {};
  for (const key of ['program', 'faculty', 'yearOfStudy', 'gender', 'dateOfBirth', 'nationality', 'emergencyContactName', 'emergencyContactPhone']) {
    if (payload[key] !== undefined) {
      const dbKey = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
      studentUpdate[dbKey] = payload[key];
    }
  }

  if (Object.keys(studentUpdate).length > 0 && student) {
    const { data, error } = await client.from('students').update(studentUpdate).eq('id', student.id).select('*').maybeSingle();
    handleSupabaseError(error);
    return data;
  }

  const { data, error } = await client.from('profiles').select('*').eq('id', req.user.id).maybeSingle();
  handleSupabaseError(error);
  return data;
}

export async function createStudentRecord(req, payload) {
  const client = getClient(req);
  const student = await getStudentForUser(client, req.user.id);
  if (student) throw new AppError(409, 'Student record already exists', undefined, 'STUDENT_EXISTS');

  const record = {
    profile_id: req.user.id,
    student_number: payload.studentNumber,
    program: payload.program ?? '',
    faculty: payload.faculty ?? '',
    year_of_study: payload.yearOfStudy ?? 1,
    gender: payload.gender ?? null,
    date_of_birth: payload.dateOfBirth ?? null,
    nationality: payload.nationality ?? null,
    emergency_contact_name: payload.emergencyContactName ?? null,
    emergency_contact_phone: payload.emergencyContactPhone ?? null,
  };

  const { data, error } = await client.from('students').insert(record).select('*').single();
  handleSupabaseError(error);
  return data;
}

export async function verifyStudent(req, studentId, isVerified) {
  requireAdmin(req);
  const client = getClient(req);
  const { data: student, error: lookupError } = await client
    .from('students')
    .select('*, profiles!students_profile_id_fkey(is_verified)')
    .eq('id', studentId)
    .maybeSingle();
  handleSupabaseError(lookupError);
  if (!student) throw new AppError(404, 'Student not found', undefined, 'NOT_FOUND');

  const { error: studentError } = await client
    .from('students')
    .update({ verified_at: isVerified ? new Date().toISOString() : null, verified_by: isVerified ? req.user.id : null })
    .eq('id', studentId);
  handleSupabaseError(studentError);

  const { error: profileError } = await client
    .from('profiles')
    .update({ is_verified: isVerified })
    .eq('id', student.profile_id);
  handleSupabaseError(profileError);

  return { id: studentId, is_verified: isVerified };
}
