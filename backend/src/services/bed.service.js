import { AppError } from '../utils/response.js';
import { getClient, getByIdOrThrow, handleSupabaseError, listRecords, requireAdmin } from '../utils/query.js';

export async function listBeds(req, options) {
  const client = getClient(req);
  const filters = { ...options.filters };
  if (options.roomId) filters.room_id = options.roomId;
  return listRecords(client, 'beds', { ...options, filters, sortBy: 'bed_label', sortOrder: 'asc' });
}

export async function getBedAvailability(req, periodId = null) {
  const client = getClient(req);
  requireAdmin(req);
  const { data, error } = await client.rpc('get_bed_availability', { p_period_id: periodId });
  handleSupabaseError(error);
  return data ?? [];
}

export async function createBed(req, payload) {
  requireAdmin(req);
  const client = getClient(req);
  await getByIdOrThrow(client, 'rooms', payload.roomId, 'Room');
  const { data, error } = await client.from('beds').insert({
    room_id: payload.roomId,
    bed_label: payload.bedLabel,
    status: payload.status ?? 'available',
  }).select('*').single();
  handleSupabaseError(error);
  return data;
}

export async function updateBed(req, id, payload) {
  requireAdmin(req);
  const client = getClient(req);
  await getByIdOrThrow(client, 'beds', id, 'Bed');
  const updates = {};
  if (payload.bedLabel !== undefined) updates.bed_label = payload.bedLabel;
  if (payload.status !== undefined) updates.status = payload.status;
  const { data, error } = await client.from('beds').update(updates).eq('id', id).select('*').maybeSingle();
  handleSupabaseError(error);
  return data;
}

export async function deleteBed(req, id) {
  requireAdmin(req);
  const client = getClient(req);
  const { error } = await client.from('beds').delete().eq('id', id);
  handleSupabaseError(error);
  return { deleted: true, id };
}

export async function getOccupiedBedIds(client, academicPeriodId) {
  const { data, error } = await client
    .from('allocations')
    .select('bed_id')
    .eq('status', 'active')
    .eq('academic_period_id', academicPeriodId);
  handleSupabaseError(error);
  return new Set((data ?? []).map((row) => row.bed_id));
}

export async function ensureBedAllocatable(client, bedId, academicPeriodId) {
  const bed = await getByIdOrThrow(client, 'beds', bedId, 'Bed');
  if (bed.status !== 'available') {
    throw new AppError(409, 'Bed is not available for allocation', undefined, 'BED_UNAVAILABLE');
  }
  const occupied = await getOccupiedBedIds(client, academicPeriodId);
  if (occupied.has(bedId)) {
    throw new AppError(409, 'Bed is already allocated for this academic period', undefined, 'BED_ALREADY_ALLOCATED');
  }
  return bed;
}
