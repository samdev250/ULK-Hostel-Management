import { getClient, handleSupabaseError } from '../utils/query.js';
import { AppError } from '../utils/response.js';
import { getStudentForUser } from './student.service.js';
import { loadActiveRules, scoreStudent } from './prioritization.service.js';

export async function getRecommendations(req, academicPeriodId = null) {
  const client = getClient(req);
  const student = await getStudentForUser(client, req.user.id);
  if (!student) throw new AppError(409, 'Complete your student profile to receive recommendations', undefined, 'PROFILE_INCOMPLETE');

  const [{ data: prefs, error: prefError }, { data: hostels, error: hostelError }, { data: availability, error: availError }, rules] = await Promise.all([
    client.from('accommodation_preferences').select('*').eq('student_id', student.id).maybeSingle(),
    client.from('hostels').select('*, hostel_facilities(facility), rooms(id, room_type, monthly_rent, semester_rent, capacity, beds(id, status))').eq('is_active', true),
    client.rpc('get_hostel_availability', { p_period_id: academicPeriodId }),
    loadActiveRules(client),
  ]);
  handleSupabaseError(prefError);
  handleSupabaseError(hostelError);
  handleSupabaseError(availError);

  const availabilityMap = new Map((availability ?? []).map((row) => [row.hostel_id, row]));
  const priority = scoreStudent(student, prefs, rules);
  const preferredIds = new Set(prefs?.preferred_hostel_ids ?? []);

  const recommendations = (hostels ?? []).map((hostel) => {
    const reasons = [];
    let score = 0;

    if (preferredIds.has(hostel.id)) { score += 30; reasons.push('Matches your listed hostel preference'); }
    if (student.gender && hostel.gender_policy !== 'mixed' && hostel.gender_policy !== student.gender) {
      score -= 100;
      reasons.push('Gender policy does not match your profile');
    } else {
      reasons.push('Gender policy compatible');
    }

    const stats = availabilityMap.get(hostel.id);
    const availableBeds = Number(stats?.available_beds ?? 0);
    if (availableBeds > 0) { score += 25; reasons.push(`${availableBeds} bed(s) currently available`); }
    else reasons.push('No beds currently available');

    const rents = (hostel.rooms ?? []).map((r) => Number(r.monthly_rent));
    const minRent = rents.length ? Math.min(...rents) : 0;
    if (prefs?.max_monthly_rent != null && minRent <= Number(prefs.max_monthly_rent)) {
      score += 15;
      reasons.push('Within your monthly rent budget');
    } else if (prefs?.max_monthly_rent != null) {
      score -= 10;
      reasons.push('Exceeds your stated monthly rent budget');
    }

    for (const explanation of priority.explanations) {
      if (explanation.applied && explanation.weight > 0) {
        score += Math.round(explanation.weight / 10);
        reasons.push(explanation.reason);
      }
    }

    return {
      hostelId: hostel.id,
      name: hostel.name,
      location: hostel.location,
      genderPolicy: hostel.gender_policy,
      availableBeds,
      totalBeds: Number(stats?.total_beds ?? 0),
      minMonthlyRent: minRent,
      score,
      eligible: availableBeds > 0 && !(student.gender && hostel.gender_policy !== 'mixed' && hostel.gender_policy !== student.gender),
      reasons,
    };
  });

  return {
    studentPriorityScore: priority.score,
    priorityExplanations: priority.explanations,
    recommendations: recommendations.sort((a, b) => b.score - a.score),
    note: 'Recommendations are advisory; final bed allocation is performed by an administrator.',
  };
}

export async function getRecommendedBedsForBooking(req, booking) {
  const client = getClient(req);
  const { data: beds, error } = await client
    .from('beds')
    .select('id, bed_label, status, rooms!inner(id, room_number, room_type, monthly_rent, hostel_id, hostels(name, gender_policy))')
    .eq('status', 'available');
  handleSupabaseError(error);

  const { data: activeAllocations, error: allocError } = await client
    .from('allocations')
    .select('bed_id')
    .eq('status', 'active')
    .eq('academic_period_id', booking.academic_period_id);
  handleSupabaseError(allocError);

  const occupied = new Set((activeAllocations ?? []).map((row) => row.bed_id));
  return (beds ?? [])
    .filter((bed) => !occupied.has(bed.id))
    .map((bed) => ({
      bedId: bed.id,
      bedLabel: bed.bed_label,
      roomId: bed.rooms.id,
      roomNumber: bed.rooms.room_number,
      roomType: bed.rooms.room_type,
      monthlyRent: bed.rooms.monthly_rent,
      hostelId: bed.rooms.hostel_id,
      hostelName: bed.rooms.hostels?.name,
    }));
}
