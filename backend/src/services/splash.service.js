import { createClient } from '@supabase/supabase-js';
import { environment } from '../config/environment.js';
import { getSupabaseConfig } from '../config/supabase.js';
import { API_VERSION, HEALTH_STATUS } from '../constants/index.js';
import { logger } from '../utils/logger.js';

const CACHE_TTL_MS = 60 * 1000;
let cache = null;
let splashClient = null;

function getSplashClient() {
  if (!splashClient) {
    splashClient = createClient(environment.supabase.url, environment.supabase.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(6000) }),
      },
    });
  }
  return splashClient;
}

function emptySnapshot(status, database, reason = null, supabaseConfigured = false) {
  return {
    generatedAt: new Date().toISOString(),
    status,
    reason,
    health: {
      status,
      service: 'ulk-hostel-backend',
      version: API_VERSION,
      database,
      supabaseConfigured,
    },
    period: null,
    upcomingPeriods: [],
    stats: {
      hostels: 0,
      rooms: 0,
      beds: 0,
      availableBeds: 0,
      allocatedBeds: 0,
      campusZones: 0,
      genderPolicies: { male: 0, female: 0, mixed: 0 },
    },
    hostels: [],
    filters: { genderPolicies: [], campusZones: [] },
  };
}

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function buildHostel(hostel, allocatedBedIds) {
  const rooms = hostel.rooms ?? [];
  const beds = rooms.flatMap((room) => room.beds ?? []);
  const allocatedBeds = beds.filter((bed) => allocatedBedIds.has(bed.id)).length;
  const availableBeds = beds.filter((bed) => bed.status === 'available' && !allocatedBedIds.has(bed.id)).length;
  const monthlyRents = rooms.map((room) => toNumber(room.monthly_rent));
  const semesterRents = rooms.map((room) => toNumber(room.semester_rent));

  const facilities = [...new Set((hostel.hostel_facilities ?? []).map((row) => row.facility).filter(Boolean))].sort();
  const roomTypes = [...new Set(rooms.map((room) => room.room_type).filter(Boolean))].sort();
  const images = [...(hostel.hostel_images ?? [])]
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || toNumber(a.sort_order) - toNumber(b.sort_order))
    .map((image) => ({
      id: image.id,
      altText: image.alt_text ?? '',
      isPrimary: Boolean(image.is_primary),
      url: /^https?:\/\//i.test(image.storage_path ?? '') ? image.storage_path : null,
    }));

  return {
    id: hostel.id,
    name: hostel.name,
    campus: hostel.campus ?? 'Kigali',
    genderPolicy: hostel.gender_policy,
    description: hostel.description ?? '',
    location: hostel.location ?? '',
    campusZone: hostel.campus_zone ?? null,
    contactPhone: hostel.contact_phone ?? null,
    contactEmail: hostel.contact_email ?? null,
    facilities,
    images,
    roomTypes,
    totalRooms: rooms.length,
    totalBeds: beds.length,
    totalCapacity: rooms.reduce((sum, room) => sum + toNumber(room.capacity), 0),
    availability: {
      totalBeds: beds.length,
      availableBeds,
      allocatedBeds,
      unavailableBeds: beds.length - availableBeds,
    },
    rentRange: {
      minMonthlyRent: monthlyRents.length ? Math.min(...monthlyRents) : 0,
      maxMonthlyRent: monthlyRents.length ? Math.max(...monthlyRents) : 0,
      minSemesterRent: semesterRents.length ? Math.min(...semesterRents) : 0,
      maxSemesterRent: semesterRents.length ? Math.max(...semesterRents) : 0,
    },
  };
}

function formatPeriod(period, now) {
  const start = period.application_start ? new Date(period.application_start) : null;
  const end = period.application_end ? new Date(period.application_end) : null;
  const applicationState = !start || !end
    ? 'unscheduled'
    : now < start
      ? 'upcoming'
      : now > end
        ? 'closed'
        : 'open';

  return {
    id: period.id,
    name: period.name,
    academicYear: period.academic_year,
    semester: period.semester,
    applicationStart: period.application_start ?? null,
    applicationEnd: period.application_end ?? null,
    semesterStart: period.semester_start ?? null,
    semesterEnd: period.semester_end ?? null,
    isActive: Boolean(period.is_active),
    applicationState,
  };
}

export async function getSplashData({ forceRefresh = false } = {}) {
  if (!forceRefresh && cache && Date.now() - cache.at < CACHE_TTL_MS) {
    return cache.payload;
  }

  const config = getSupabaseConfig();

  if (!config.configured || !config.hasServiceRoleKey) {
    const database = config.configured
      ? { status: 'not_configured', message: 'SUPABASE_SERVICE_ROLE_KEY is not set' }
      : { status: 'not_configured', message: 'SUPABASE_URL is not set' };
    return emptySnapshot(HEALTH_STATUS.DEGRADED, database, 'Catalog service is not configured', config.configured);
  }

  try {
    await fetch(new URL('/rest/v1/', environment.supabase.url), { signal: AbortSignal.timeout(2000) });
  } catch {
    logger.warn('Splash catalog skipped: Supabase endpoint is unreachable');
    return emptySnapshot(
      HEALTH_STATUS.DEGRADED,
      { status: 'unavailable', message: 'Supabase endpoint is unreachable' },
      'Live catalog data is temporarily unavailable',
      true,
    );
  }

  const client = getSplashClient();
  const [periodsResult, hostelsResult, allocationsResult] = await Promise.all([
    client.from('academic_periods').select('*').order('semester_start', { ascending: false }).limit(12),
    client.from('hostels')
      .select(
        'id, name, campus, gender_policy, description, location, campus_zone, contact_phone, contact_email, '
        + 'hostel_facilities(facility), '
        + 'hostel_images(id, storage_path, alt_text, is_primary, sort_order), '
        + 'rooms(id, room_type, capacity, monthly_rent, semester_rent, beds(id, status))',
      )
      .eq('is_active', true)
      .order('name', { ascending: true }),
    client.from('allocations').select('bed_id, academic_period_id').eq('status', 'active'),
  ]);

  const error = periodsResult.error ?? hostelsResult.error ?? allocationsResult.error;
  if (error) {
    logger.error('Splash catalog query failed', { message: error.message });
    return emptySnapshot(
      HEALTH_STATUS.DEGRADED,
      { status: 'unavailable', message: error.message },
      'Live catalog data is temporarily unavailable',
    );
  }

  const now = new Date();
  const periods = (periodsResult.data ?? []).map((period) => formatPeriod(period, now));
  const period = periods.find((item) => item.isActive) ?? null;
  const upcomingPeriods = periods
    .filter((item) => item.semesterStart && new Date(item.semesterStart) >= now)
    .sort((a, b) => new Date(a.semesterStart) - new Date(b.semesterStart))
    .slice(0, 3);

  const activeAllocations = (allocationsResult.data ?? []).filter(
    (allocation) => !period || allocation.academic_period_id === period.id,
  );
  const allocatedBedIds = new Set(activeAllocations.map((allocation) => allocation.bed_id));
  const hostels = (hostelsResult.data ?? []).map((hostel) => buildHostel(hostel, allocatedBedIds));

  const stats = hostels.reduce((acc, hostel) => ({
    hostels: acc.hostels + 1,
    rooms: acc.rooms + hostel.totalRooms,
    beds: acc.beds + hostel.totalBeds,
    availableBeds: acc.availableBeds + hostel.availability.availableBeds,
    allocatedBeds: acc.allocatedBeds + hostel.availability.allocatedBeds,
    genderPolicies: {
      ...acc.genderPolicies,
      [hostel.genderPolicy]: (acc.genderPolicies[hostel.genderPolicy] ?? 0) + 1,
    },
  }), {
    hostels: 0,
    rooms: 0,
    beds: 0,
    availableBeds: 0,
    allocatedBeds: 0,
    genderPolicies: { male: 0, female: 0, mixed: 0 },
  });

  const campusZones = [...new Set(hostels.map((hostel) => hostel.campusZone).filter(Boolean))].sort();
  const campuses = [...new Set(hostels.map((hostel) => hostel.campus).filter(Boolean))].sort();
  const genderPolicies = [...new Set(hostels.map((hostel) => hostel.genderPolicy).filter(Boolean))].sort();
  stats.campusZones = campusZones.length;

  const health = {
    status: HEALTH_STATUS.OK,
    service: 'ulk-hostel-backend',
    version: API_VERSION,
    database: { status: 'connected' },
    supabaseConfigured: true,
  };

  const payload = {
    generatedAt: now.toISOString(),
    status: health.status,
    reason: null,
    health,
    period,
    upcomingPeriods,
    stats,
    hostels,
    filters: { genderPolicies, campusZones, campuses },
  };

  if (health.status === HEALTH_STATUS.OK) {
    cache = { at: Date.now(), payload };
  }

  return payload;
}
