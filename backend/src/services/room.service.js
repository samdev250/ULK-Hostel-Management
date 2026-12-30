import { getClient, getByIdOrThrow, handleSupabaseError, listRecords, requireAdmin } from '../utils/query.js';

export async function listRooms(req, options) {
  const client = getClient(req);
  const filters = { ...options.filters };
  if (options.hostelId) filters.hostel_id = options.hostelId;
  return listRecords(client, 'rooms', {
    ...options,
    filters,
    searchColumns: ['room_number', 'room_type'],
    select: '*, beds(id, bed_label, status)',
  });
}

export async function getRoom(req, id) {
  return getByIdOrThrow(getClient(req), 'rooms', id, 'Room');
}

export async function createRoom(req, payload) {
  requireAdmin(req);
  const client = getClient(req);
  await getByIdOrThrow(client, 'hostels', payload.hostelId, 'Hostel');
  const { data, error } = await client.from('rooms').insert({
    hostel_id: payload.hostelId,
    room_number: payload.roomNumber,
    floor: payload.floor ?? null,
    room_type: payload.roomType,
    capacity: payload.capacity,
    monthly_rent: payload.monthlyRent,
    semester_rent: payload.semesterRent,
  }).select('*').single();
  handleSupabaseError(error);
  return data;
}

export async function updateRoom(req, id, payload) {
  requireAdmin(req);
  const client = getClient(req);
  await getByIdOrThrow(client, 'rooms', id, 'Room');
  const updates = {};
  const mapping = {
    roomNumber: 'room_number', floor: 'floor', roomType: 'room_type',
    capacity: 'capacity', monthlyRent: 'monthly_rent', semesterRent: 'semester_rent',
  };
  for (const [key, column] of Object.entries(mapping)) {
    if (payload[key] !== undefined) updates[column] = payload[key];
  }
  const { data, error } = await client.from('rooms').update(updates).eq('id', id).select('*').maybeSingle();
  handleSupabaseError(error);
  return data;
}

export async function deleteRoom(req, id) {
  requireAdmin(req);
  const client = getClient(req);
  const { error } = await client.from('rooms').delete().eq('id', id);
  handleSupabaseError(error);
  return { deleted: true, id };
}
