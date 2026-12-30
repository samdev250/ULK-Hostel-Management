import { getClient, handleSupabaseError, requireAdmin } from '../utils/query.js';

async function countRows(client, table, filters = {}) {
  let query = client.from(table).select('id', { count: 'exact', head: true });
  for (const [column, value] of Object.entries(filters)) {
    query = query.eq(column, value);
  }
  const { count, error } = await query;
  handleSupabaseError(error);
  return count ?? 0;
}

export async function getOverview(req) {
  requireAdmin(req);
  const client = getClient(req);

  const [{ data: activePeriod, error: periodError }, { data: periods, error: periodsError }, { data: availability }] = await Promise.all([
    client.from('academic_periods').select('*').eq('is_active', true).maybeSingle(),
    client.from('academic_periods').select('id, name, academic_year, semester').order('semester_start', { ascending: false }),
    client.rpc('get_hostel_availability', { p_period_id: null }),
  ]);
  handleSupabaseError(periodError);
  handleSupabaseError(periodsError);

  const [
    totalStudents, totalHostels, totalRooms, totalBeds,
    pendingBookings, approvedBookings, rejectedBookings, cancelledBookings, waitlistedBookings,
    waitingEntries, reportedMaintenance, inReviewMaintenance, inProgressMaintenance, checkedIn,
  ] = await Promise.all([
    countRows(client, 'students'),
    countRows(client, 'hostels', { is_active: true }),
    countRows(client, 'rooms'),
    countRows(client, 'beds'),
    countRows(client, 'bookings', { status: 'pending' }),
    countRows(client, 'bookings', { status: 'approved' }),
    countRows(client, 'bookings', { status: 'rejected' }),
    countRows(client, 'bookings', { status: 'cancelled' }),
    countRows(client, 'bookings', { status: 'waitlisted' }),
    countRows(client, 'waiting_list', { status: 'waiting' }),
    countRows(client, 'maintenance_requests', { status: 'reported' }),
    countRows(client, 'maintenance_requests', { status: 'in_review' }),
    countRows(client, 'maintenance_requests', { status: 'in_progress' }),
    countRows(client, 'occupancy_records', { status: 'checked_in' }),
  ]);

  const verifiedStudents = await countRows(client, 'profiles', { is_verified: true, role: 'student' });
  const availableBeds = (availability ?? []).reduce((sum, row) => sum + Number(row.available_beds ?? 0), 0);
  const allocatedBeds = (availability ?? []).reduce((sum, row) => sum + Number(row.allocated_beds ?? 0), 0);

  return {
    activePeriod: activePeriod ?? null,
    periods: periods ?? [],
    totals: {
      students: totalStudents,
      verifiedStudents,
      hostels: totalHostels,
      rooms: totalRooms,
      beds: totalBeds,
      availableBeds,
      allocatedBeds,
      checkedIn,
      openMaintenance: reportedMaintenance + inReviewMaintenance + inProgressMaintenance,
      waitingList: waitingEntries,
    },
    bookings: {
      pending: pendingBookings,
      approved: approvedBookings,
      rejected: rejectedBookings,
      cancelled: cancelledBookings,
      waitlisted: waitlistedBookings,
      total: pendingBookings + approvedBookings + rejectedBookings + cancelledBookings + waitlistedBookings,
    },
  };
}

export async function getSemesterComparison(req) {
  requireAdmin(req);
  const client = getClient(req);
  const [{ data: periods, error: periodError }, { data: bookings, error: bookingError }, { data: allocations, error: allocError }] = await Promise.all([
    client.from('academic_periods').select('id, name, academic_year, semester').order('semester_start'),
    client.from('bookings').select('academic_period_id, status'),
    client.from('allocations').select('academic_period_id, status'),
  ]);
  handleSupabaseError(periodError);
  handleSupabaseError(bookingError);
  handleSupabaseError(allocError);

  return (periods ?? []).map((period) => {
    const periodBookings = (bookings ?? []).filter((b) => b.academic_period_id === period.id);
    const periodAllocations = (allocations ?? []).filter(
      (a) => a.academic_period_id === period.id && a.status === 'active',
    );
    return {
      periodId: period.id,
      name: period.name,
      academicYear: period.academic_year,
      semester: period.semester,
      totalBookings: periodBookings.length,
      approvedBookings: periodBookings.filter((b) => b.status === 'approved').length,
      rejectedBookings: periodBookings.filter((b) => b.status === 'rejected').length,
      activeAllocations: periodAllocations.length,
    };
  });
}

export async function getReportDataset(req, periodId = null) {
  requireAdmin(req);
  const client = getClient(req);
  const [overview, { data: hostels, error: hostelError }, { data: bookings, error: bookingError },
    { data: allocations, error: allocError }, { data: waitingList, error: waitError },
    { data: maintenance, error: maintError }, { data: occupancy, error: occError }] = await Promise.all([
    getOverview(req),
    client.from('hostels').select('name, gender_policy, location, campus_zone, is_active'),
    client.from('bookings').select('reference, status, submitted_at, academic_period_id'),
    client.from('allocations').select('id, bed_id, student_id, academic_period_id, status, allocated_at'),
    client.from('waiting_list').select('id, student_id, academic_period_id, priority_score, status'),
    client.from('maintenance_requests').select('id, title, category, priority, status, created_at'),
    client.from('occupancy_records').select('id, status, check_in_at, check_out_at'),
  ]);

  for (const error of [hostelError, bookingError, allocError, waitError, maintError, occError]) {
    handleSupabaseError(error);
  }

  const filterByPeriod = (rows) => (periodId ? (rows ?? []).filter((row) => row.academic_period_id === periodId) : (rows ?? []));

  return {
    generatedAt: new Date().toISOString(),
    periodId: periodId ?? overview.activePeriod?.id ?? null,
    overview,
    hostels: hostels ?? [],
    bookings: filterByPeriod(bookings),
    allocations: filterByPeriod(allocations),
    waitingList: filterByPeriod(waitingList),
    maintenance: maintenance ?? [],
    occupancy: occupancy ?? [],
  };
}
