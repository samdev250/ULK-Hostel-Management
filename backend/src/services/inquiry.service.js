import { AppError } from '../utils/response.js';
import { getClient, getByIdOrThrow, handleSupabaseError, listRecords, requireAdmin } from '../utils/query.js';
import { createNotification } from './notification.service.js';
import { getStudentForUser } from './student.service.js';

export async function createInquiry(req, { hostelId, subject, message }) {
  const client = getClient(req);
  const student = await getStudentForUser(client, req.user.id);
  if (!student) throw new AppError(409, 'Student profile required', undefined, 'PROFILE_INCOMPLETE');

  const { data: inquiry, error } = await client.from('inquiries').insert({
    student_id: student.id,
    hostel_id: hostelId ?? null,
    subject,
  }).select('*').single();
  handleSupabaseError(error);

  const { error: messageError } = await client.from('inquiry_messages').insert({
    inquiry_id: inquiry.id,
    sender_id: req.user.id,
    body: message,
    is_staff_response: false,
  });
  handleSupabaseError(messageError);
  return inquiry;
}

export async function listInquiries(req, options) {
  return listRecords(getClient(req), 'inquiries', {
    ...options,
    select: '*, hostels(name), students(student_number, profiles!students_profile_id_fkey(full_name, email))',
  });
}

export async function getInquiry(req, id) {
  const client = getClient(req);
  const inquiry = await getByIdOrThrow(client, 'inquiries', id, 'Inquiry');
  const { data: messages, error } = await client.from('inquiry_messages')
    .select('*, profiles(full_name, role)')
    .eq('inquiry_id', id)
    .order('created_at');
  handleSupabaseError(error);
  return { ...inquiry, messages: messages ?? [] };
}

export async function addMessage(req, id, body) {
  const client = getClient(req);
  const inquiry = await getByIdOrThrow(client, 'inquiries', id, 'Inquiry');
  const { error } = await client.from('inquiry_messages').insert({
    inquiry_id: id,
    sender_id: req.user.id,
    body,
    is_staff_response: req.user.role !== 'student',
  });
  handleSupabaseError(error);

  if (req.user.role !== 'student') {
    const { data: student } = await client.from('students').select('profile_id').eq('id', inquiry.student_id).maybeSingle();
    if (student?.profile_id) {
      await createNotification(client, {
        userId: student.profile_id,
        title: 'New reply to your inquiry',
        body: `Administrator replied to "${inquiry.subject}".`,
        type: 'info',
        link: '/student/inquiries',
        metadata: { inquiryId: id },
      });
    }
  }
  return getInquiry(req, id);
}

export async function updateInquiryStatus(req, id, status) {
  requireAdmin(req);
  const client = getClient(req);
  await getByIdOrThrow(client, 'inquiries', id, 'Inquiry');
  const { data, error } = await client.from('inquiries').update({ status }).eq('id', id).select('*').maybeSingle();
  handleSupabaseError(error);
  return data;
}
