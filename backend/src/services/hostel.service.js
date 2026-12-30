import { getClient, getByIdOrThrow, handleSupabaseError, listRecords, requireAdmin } from '../utils/query.js';

async function getAvailabilityMap(client, periodId = null) {
  const { data, error } = await client.rpc('get_hostel_availability', { p_period_id: periodId });
  if (error && error.code === '42501') return new Map();
  handleSupabaseError(error);
  return new Map((data ?? []).map((row) => [row.hostel_id, row]));
}

export async function listHostels(req, options) {
  const client = getClient(req);
  const { items, meta } = await listRecords(client, 'hostels', {
    ...options,
    filters: { ...options.filters, is_active: options.filters?.is_active ?? true },
    searchColumns: ['name', 'location', 'campus_zone'],
    select: '*, hostel_facilities(facility), hostel_images(id, storage_path, alt_text, is_primary)',
  });

  const availability = await getAvailabilityMap(client, options.periodId ?? null);
  return {
    items: items.map((hostel) => ({
      ...hostel,
      availability: availability.get(hostel.id) ?? null,
    })),
    meta,
  };
}

export async function getHostel(req, id) {
  const client = getClient(req);
  const hostel = await getByIdOrThrow(client, 'hostels', id, 'Hostel');

  const [{ data: images, error: imageError }, { data: facilities, error: facilityError }, { data: rooms, error: roomError }] = await Promise.all([
    client.from('hostel_images').select('*').eq('hostel_id', id).order('sort_order'),
    client.from('hostel_facilities').select('*').eq('hostel_id', id),
    client.from('rooms').select('*, beds(id, bed_label, status)').eq('hostel_id', id),
  ]);
  handleSupabaseError(imageError);
  handleSupabaseError(facilityError);
  handleSupabaseError(roomError);

  const availability = await getAvailabilityMap(client, null);
  const allBeds = (rooms ?? []).flatMap((room) => room.beds ?? []);
  const minMonthlyRent = rooms?.length ? Math.min(...rooms.map((r) => Number(r.monthly_rent))) : 0;
  const maxMonthlyRent = rooms?.length ? Math.max(...rooms.map((r) => Number(r.monthly_rent))) : 0;

  return {
    ...hostel,
    images: images ?? [],
    facilities: (facilities ?? []).map((f) => f.facility),
    rooms: rooms ?? [],
    availability: availability.get(id) ?? null,
    totalBeds: allBeds.length,
    availableBeds: availability.get(id) ? Number(availability.get(id).available_beds) : 0,
    rentRange: { minMonthlyRent, maxMonthlyRent },
  };
}

export async function createHostel(req, payload) {
  requireAdmin(req);
  const client = getClient(req);
  const { data, error } = await client.from('hostels').insert({
    name: payload.name,
    campus: payload.campus ?? 'Kigali',
    gender_policy: payload.genderPolicy,
    description: payload.description ?? '',
    location: payload.location ?? '',
    campus_zone: payload.campusZone ?? null,
    contact_phone: payload.contactPhone ?? null,
    contact_email: payload.contactEmail ?? null,
    administrator_profile_id: payload.administratorProfileId ?? req.user.id,
  }).select('*').single();
  handleSupabaseError(error);
  return data;
}

export async function updateHostel(req, id, payload) {
  requireAdmin(req);
  const client = getClient(req);
  await getByIdOrThrow(client, 'hostels', id, 'Hostel');
  const updates = {};
  const mapping = {
    name: 'name', campus: 'campus', genderPolicy: 'gender_policy', description: 'description',
    location: 'location', campusZone: 'campus_zone', contactPhone: 'contact_phone',
    contactEmail: 'contact_email', isActive: 'is_active',
  };
  for (const [key, column] of Object.entries(mapping)) {
    if (payload[key] !== undefined) updates[column] = payload[key];
  }
  const { data, error } = await client.from('hostels').update(updates).eq('id', id).select('*').maybeSingle();
  handleSupabaseError(error);
  return data;
}

export async function addHostelFacility(req, hostelId, facility) {
  requireAdmin(req);
  const client = getClient(req);
  await getByIdOrThrow(client, 'hostels', hostelId, 'Hostel');
  const { data, error } = await client.from('hostel_facilities').insert({ hostel_id: hostelId, facility }).select('*').single();
  handleSupabaseError(error);
  return data;
}

export async function removeHostelFacility(req, hostelId, facilityId) {
  requireAdmin(req);
  const client = getClient(req);
  const { error } = await client.from('hostel_facilities').delete().eq('id', facilityId).eq('hostel_id', hostelId);
  handleSupabaseError(error);
  return { deleted: true, id: facilityId };
}

export async function addHostelImage(req, hostelId, { storagePath, altText, isPrimary }) {
  requireAdmin(req);
  const client = getClient(req);
  await getByIdOrThrow(client, 'hostels', hostelId, 'Hostel');
  if (isPrimary) {
    await client.from('hostel_images').update({ is_primary: false }).eq('hostel_id', hostelId);
  }
  const { data, error } = await client.from('hostel_images').insert({
    hostel_id: hostelId,
    storage_path: storagePath,
    alt_text: altText ?? '',
    is_primary: isPrimary ?? false,
  }).select('*').single();
  handleSupabaseError(error);
  return data;
}

export async function deleteHostelImage(req, hostelId, imageId) {
  requireAdmin(req);
  const client = getClient(req);
  const { error } = await client.from('hostel_images').delete().eq('id', imageId).eq('hostel_id', hostelId);
  handleSupabaseError(error);
  return { deleted: true, id: imageId };
}
