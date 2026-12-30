import { handleSupabaseError } from '../utils/query.js';

export async function loadActiveRules(client) {
  const { data, error } = await client.from('allocation_rules').select('*').eq('is_active', true).order('weight', { ascending: false });
  handleSupabaseError(error);
  return data ?? [];
}

/**
 * Deterministic, explainable rule-based priority scoring.
 * Final allocation decisions always remain with an administrator.
 */
export function scoreStudent(student, preferences, rules) {
  let score = 0;
  const explanations = [];

  for (const rule of rules) {
    const config = rule.config ?? {};
    let applicable = false;
    let reason = '';

    switch (rule.rule_key) {
      case 'first_year_priority':
        applicable = Number(student.year_of_study) === 1;
        reason = 'First-year student priority';
        break;
      case 'verified_profile':
        applicable = Boolean(student.profiles?.is_verified ?? student.is_verified);
        if (config.require_verified && !applicable) {
          score -= rule.weight;
          reason = 'Profile not yet verified';
        } else {
          reason = 'Verified student profile';
        }
        break;
      case 'hostel_preference':
        applicable = (preferences?.preferred_hostel_ids ?? []).length > 0;
        reason = 'Submitted hostel preferences';
        break;
      case 'accessibility_need':
        applicable = Boolean(preferences?.needs_accessibility);
        reason = 'Recorded accessibility requirement';
        break;
      default:
        applicable = false;
    }

    if (rule.rule_key === 'verified_profile' && config.require_verified && !applicable) {
      explanations.push({ rule: rule.rule_key, weight: -rule.weight, applied: true, reason });
      continue;
    }
    if (applicable) {
      score += rule.weight;
      explanations.push({ rule: rule.rule_key, weight: rule.weight, applied: true, reason });
    }
  }

  return { score: Math.max(0, score), explanations };
}

export async function rankWaitlistedStudents(client, academicPeriodId) {
  const rules = await loadActiveRules(client);
  const { data: entries, error } = await client
    .from('waiting_list')
    .select('*, students(*, profiles!students_profile_id_fkey(is_verified))')
    .eq('academic_period_id', academicPeriodId)
    .eq('status', 'waiting');
  handleSupabaseError(error);

  const studentIds = [...new Set((entries ?? []).map((entry) => entry.student_id))];
  let preferences = [];
  if (studentIds.length > 0) {
    const { data, error: preferenceError } = await client
      .from('accommodation_preferences')
      .select('*')
      .eq('academic_period_id', academicPeriodId)
      .in('student_id', studentIds);
    handleSupabaseError(preferenceError);
    preferences = data ?? [];
  }

  return (entries ?? []).map((entry) => {
    const prefs = preferences.find((p) => p.student_id === entry.student_id);
    const evaluated = scoreStudent(entry.students, prefs, rules);
    const priorityScore = entry.priority_score + evaluated.score;
    return {
      waitingListId: entry.id,
      studentId: entry.student_id,
      studentNumber: entry.students?.student_number,
      priorityScore,
      explanations: evaluated.explanations,
    };
  }).sort((a, b) => b.priorityScore - a.priorityScore);
}
