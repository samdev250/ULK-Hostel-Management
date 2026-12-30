-- =====================================================================
-- DEMONSTRATION DATA ONLY
-- These sample hostels, rooms and rules are illustrative test fixtures.
-- They are NOT verified ULK-KIGALI institutional records.
-- Replace with official, administration-approved data before production use.
-- =====================================================================

INSERT INTO public.academic_periods
  (academic_year, semester, name, application_start, application_end, semester_start, semester_end, is_active)
VALUES
  ('2026-2027', 1, 'Semester 1 2026-2027', now() - interval '30 days', now() + interval '60 days',
   current_date + interval '14 days', current_date + interval '130 days', true)
ON CONFLICT (academic_year, semester) DO NOTHING;

INSERT INTO public.allocation_rules (name, rule_key, description, weight, is_active, config)
VALUES
  ('First-year priority', 'first_year_priority', 'Prioritizes first-year and newly admitted students', 80, true, '{"max_year_of_study": 1}'::jsonb),
  ('Verification requirement', 'verified_profile', 'Requires a verified student profile before allocation', 100, true, '{"require_verified": true}'::jsonb),
  ('Preference match', 'hostel_preference', 'Matches student hostel preferences against availability', 40, true, '{}'::jsonb)
ON CONFLICT (rule_key) DO NOTHING;

INSERT INTO public.hostels (name, gender_policy, description, location, campus_zone, is_active)
VALUES
  ('Demo Hostel A', 'male', 'Demonstration on-campus residence for testing only.', 'Demo Campus Zone 1', 'Zone 1', true),
  ('Demo Hostel B', 'female', 'Demonstration on-campus residence for testing only.', 'Demo Campus Zone 2', 'Zone 2', true)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.hostel_facilities (hostel_id, facility)
SELECT h.id, f.facility
FROM public.hostels h
CROSS JOIN (VALUES ('Water supply'), ('Electricity'), ('Study room'), ('Security')) AS f(facility)
WHERE h.name IN ('Demo Hostel A', 'Demo Hostel B')
ON CONFLICT (hostel_id, facility) DO NOTHING;

INSERT INTO public.rooms (hostel_id, room_number, floor, room_type, capacity, monthly_rent, semester_rent)
SELECT h.id, r.room_number, r.floor, r.room_type, r.capacity, r.monthly_rent, r.semester_rent
FROM public.hostels h
CROSS JOIN (VALUES
  ('R101', 1, 'double', 2, 15000.00, 60000.00),
  ('R102', 1, 'double', 2, 15000.00, 60000.00),
  ('R103', 1, 'single', 1, 25000.00, 100000.00)
) AS r(room_number, floor, room_type, capacity, monthly_rent, semester_rent)
WHERE h.name IN ('Demo Hostel A', 'Demo Hostel B')
ON CONFLICT (hostel_id, room_number) DO NOTHING;

INSERT INTO public.beds (room_id, bed_label, status)
SELECT rm.id, b.bed_label, 'available'
FROM public.rooms rm
JOIN public.hostels h ON h.id = rm.hostel_id
CROSS JOIN (VALUES ('Bed 1'), ('Bed 2')) AS b(bed_label)
WHERE h.name IN ('Demo Hostel A', 'Demo Hostel B')
  AND (rm.room_type = 'double' OR b.bed_label = 'Bed 1')
ON CONFLICT (room_id, bed_label) DO NOTHING;
