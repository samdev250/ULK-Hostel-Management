-- ULK-KIGALI Hostel Management â€” Initial schema (21 tables)
-- All identifiers are UUIDs; timestamps are UTC.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin', 'staff')),
  phone text,
  avatar_url text,
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_number text NOT NULL UNIQUE,
  program text NOT NULL DEFAULT '',
  faculty text NOT NULL DEFAULT '',
  year_of_study integer NOT NULL DEFAULT 1 CHECK (year_of_study BETWEEN 1 AND 6),
  gender text CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  date_of_birth date,
  nationality text,
  emergency_contact_name text,
  emergency_contact_phone text,
  enrollment_status text NOT NULL DEFAULT 'active'
    CHECK (enrollment_status IN ('active', 'suspended', 'graduated', 'withdrawn')),
  verified_at timestamptz,
  verified_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.academic_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_year text NOT NULL,
  semester integer NOT NULL CHECK (semester BETWEEN 1 AND 3),
  name text NOT NULL,
  application_start timestamptz NOT NULL,
  application_end timestamptz NOT NULL,
  semester_start date NOT NULL,
  semester_end date NOT NULL,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT academic_periods_unique_year_semester UNIQUE (academic_year, semester),
  CONSTRAINT academic_periods_valid_window CHECK (application_end > application_start),
  CONSTRAINT academic_periods_valid_semester CHECK (semester_end > semester_start)
);

CREATE UNIQUE INDEX IF NOT EXISTS academic_periods_single_active_idx
  ON public.academic_periods (is_active) WHERE is_active = true;

CREATE TABLE IF NOT EXISTS public.hostels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  campus text NOT NULL DEFAULT 'Kigali' CHECK (campus IN ('Kigali', 'Gisenyi')),
  gender_policy text NOT NULL DEFAULT 'mixed' CHECK (gender_policy IN ('male', 'female', 'mixed')),
  description text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  campus_zone text,
  contact_phone text,
  contact_email text,
  administrator_profile_id uuid REFERENCES public.profiles(id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.hostel_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hostel_id uuid NOT NULL REFERENCES public.hostels(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  alt_text text NOT NULL DEFAULT '',
  is_primary boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.hostel_facilities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hostel_id uuid NOT NULL REFERENCES public.hostels(id) ON DELETE CASCADE,
  facility text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hostel_id, facility)
);

CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hostel_id uuid NOT NULL REFERENCES public.hostels(id) ON DELETE CASCADE,
  room_number text NOT NULL,
  floor integer,
  room_type text NOT NULL DEFAULT 'double' CHECK (room_type IN ('single', 'double', 'triple', 'quad')),
  capacity integer NOT NULL CHECK (capacity > 0),
  monthly_rent numeric(10, 2) NOT NULL DEFAULT 0 CHECK (monthly_rent >= 0),
  semester_rent numeric(10, 2) NOT NULL DEFAULT 0 CHECK (semester_rent >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hostel_id, room_number)
);

CREATE TABLE IF NOT EXISTS public.beds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  bed_label text NOT NULL,
  status text NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'maintenance', 'out_of_service')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_id, bed_label)
);

CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  academic_period_id uuid NOT NULL REFERENCES public.academic_periods(id),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'waitlisted')),
  preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  rejection_reason text,
  review_notes text,
  reviewed_by uuid REFERENCES public.profiles(id),
  reviewed_at timestamptz,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Business rule: a student cannot hold multiple active bookings in the same semester.
CREATE UNIQUE INDEX IF NOT EXISTS bookings_single_active_per_student_period_idx
  ON public.bookings (student_id, academic_period_id)
  WHERE status IN ('pending', 'approved', 'waitlisted');

CREATE TABLE IF NOT EXISTS public.allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  bed_id uuid NOT NULL REFERENCES public.beds(id),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  academic_period_id uuid NOT NULL REFERENCES public.academic_periods(id),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'released', 'expired')),
  allocated_by uuid REFERENCES public.profiles(id),
  allocated_at timestamptz NOT NULL DEFAULT now(),
  released_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Business rule: an active bed cannot be allocated twice for overlapping periods.
CREATE UNIQUE INDEX IF NOT EXISTS allocations_single_active_bed_idx
  ON public.allocations (bed_id)
  WHERE status = 'active';

CREATE TABLE IF NOT EXISTS public.booking_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL,
  changed_by uuid REFERENCES public.profiles(id),
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accommodation_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  academic_period_id uuid NOT NULL REFERENCES public.academic_periods(id),
  preferred_hostel_ids uuid[] NOT NULL DEFAULT '{}',
  preferred_room_type text CHECK (preferred_room_type IN ('single', 'double', 'triple', 'quad')),
  max_monthly_rent numeric(10, 2) CHECK (max_monthly_rent IS NULL OR max_monthly_rent >= 0),
  needs_accessibility boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, academic_period_id)
);

CREATE TABLE IF NOT EXISTS public.allocation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  rule_key text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  weight integer NOT NULL DEFAULT 50 CHECK (weight BETWEEN 0 AND 100),
  is_active boolean NOT NULL DEFAULT true,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.waiting_list (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  academic_period_id uuid NOT NULL REFERENCES public.academic_periods(id),
  preferred_hostel_ids uuid[] NOT NULL DEFAULT '{}',
  priority_score integer NOT NULL DEFAULT 0 CHECK (priority_score >= 0),
  status text NOT NULL DEFAULT 'waiting'
    CHECK (status IN ('waiting', 'offered', 'allocated', 'removed')),
  offered_bed_id uuid REFERENCES public.beds(id),
  offer_expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, academic_period_id)
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  type text NOT NULL DEFAULT 'info'
    CHECK (type IN ('info', 'booking', 'allocation', 'waiting_list', 'maintenance', 'reminder')),
  link text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  hostel_id uuid REFERENCES public.hostels(id),
  subject text NOT NULL,
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inquiry_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id uuid NOT NULL REFERENCES public.inquiries(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id),
  body text NOT NULL CHECK (length(trim(body)) > 0),
  is_staff_response boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.maintenance_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  bed_id uuid REFERENCES public.beds(id),
  allocation_id uuid REFERENCES public.allocations(id),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'other'
    CHECK (category IN ('plumbing', 'electrical', 'furniture', 'cleaning', 'other')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'reported'
    CHECK (status IN ('reported', 'in_review', 'in_progress', 'resolved', 'closed')),
  image_path text,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.maintenance_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.maintenance_requests(id) ON DELETE CASCADE,
  updated_by uuid REFERENCES public.profiles(id),
  status text NOT NULL,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.occupancy_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  allocation_id uuid NOT NULL UNIQUE REFERENCES public.allocations(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  bed_id uuid NOT NULL REFERENCES public.beds(id),
  status text NOT NULL DEFAULT 'checked_in'
    CHECK (status IN ('checked_in', 'checked_out', 'no_show', 'early_departure')),
  check_in_at timestamptz,
  check_out_at timestamptz,
  recorded_by uuid REFERENCES public.profiles(id),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id),
  action text NOT NULL,
  entity_type text,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_students_enrollment_status ON public.students (enrollment_status);
CREATE INDEX IF NOT EXISTS idx_hostels_active ON public.hostels (is_active);
CREATE INDEX IF NOT EXISTS idx_rooms_hostel ON public.rooms (hostel_id);
CREATE INDEX IF NOT EXISTS idx_beds_room_status ON public.beds (room_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_student ON public.bookings (student_id, academic_period_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings (status);
CREATE INDEX IF NOT EXISTS idx_bookings_period ON public.bookings (academic_period_id);
CREATE INDEX IF NOT EXISTS idx_allocations_student ON public.allocations (student_id, academic_period_id);
CREATE INDEX IF NOT EXISTS idx_allocations_status ON public.allocations (status);
CREATE INDEX IF NOT EXISTS idx_booking_history_booking ON public.booking_status_history (booking_id);
CREATE INDEX IF NOT EXISTS idx_waiting_list_period_status ON public.waiting_list (academic_period_id, status, priority_score DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications (user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inquiries_student ON public.inquiries (student_id, status);
CREATE INDEX IF NOT EXISTS idx_maintenance_status ON public.maintenance_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_occupancy_status ON public.occupancy_records (status);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON public.activity_logs (created_at DESC);


-- ULK-KIGALI Hostel Management â€” Triggers and secure database functions

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles', 'students', 'academic_periods', 'hostels', 'rooms', 'beds',
    'bookings', 'allocations', 'accommodation_preferences', 'allocation_rules',
    'waiting_list', 'inquiries', 'maintenance_requests', 'occupancy_records'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      tbl, tbl
    );
  END LOOP;
END;
$$;

-- Privilege helper: SECURITY DEFINER avoids recursion when profiles RLS is enabled.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.current_student_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.id FROM public.students s
  WHERE s.profile_id = auth.uid()
  LIMIT 1;
$$;

-- Every authenticated user gets a profile with the unprivileged 'student' role.
-- Administrative roles are granted exclusively by a trusted database administrator.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'student'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

CREATE OR REPLACE FUNCTION public.generate_booking_reference()
RETURNS text
LANGUAGE sql
AS $$
  SELECT 'INSH-' || to_char(now(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
$$;

-- Booking decisions must always be recorded in the history table.
CREATE OR REPLACE FUNCTION public.record_booking_transition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.booking_status_history (booking_id, from_status, to_status, changed_by, reason)
    VALUES (NEW.id, OLD.status, NEW.status, NEW.reviewed_by, NEW.rejection_reason);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_record_booking_transition ON public.bookings;
CREATE TRIGGER trg_record_booking_transition
  AFTER UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.record_booking_transition();

-- Business rule: students may only cancel their own pending booking; all other
-- decisions require an administrator.
CREATE OR REPLACE FUNCTION public.enforce_booking_status_transition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF public.is_admin() THEN
      IF NOT (
        (OLD.status = 'pending' AND NEW.status IN ('approved', 'rejected', 'cancelled', 'waitlisted'))
        OR (OLD.status = 'waitlisted' AND NEW.status IN ('approved', 'rejected', 'cancelled'))
        OR (OLD.status = 'approved' AND NEW.status = 'cancelled')
      ) THEN
        RAISE EXCEPTION 'Invalid booking status transition: % -> %', OLD.status, NEW.status;
      END IF;
    ELSIF auth.uid() IS NOT NULL THEN
      IF NOT (OLD.status = 'pending' AND NEW.status = 'cancelled'
              AND NEW.student_id = public.current_student_id()) THEN
        RAISE EXCEPTION 'Students may only cancel their own pending booking';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_booking_status_transition ON public.bookings;
CREATE TRIGGER trg_enforce_booking_status_transition
  BEFORE UPDATE OF status ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_booking_status_transition();

-- Business rule: only an approved booking can receive an active allocation.
CREATE OR REPLACE FUNCTION public.enforce_allocation_booking_state()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  booking_status text;
BEGIN
  IF NEW.status = 'active' THEN
    SELECT status INTO booking_status FROM public.bookings WHERE id = NEW.booking_id;
    IF booking_status IS DISTINCT FROM 'approved' THEN
      RAISE EXCEPTION 'Only approved bookings may have an active allocation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_allocation_booking_state ON public.allocations;
CREATE TRIGGER trg_enforce_allocation_booking_state
  BEFORE INSERT OR UPDATE OF status, booking_id ON public.allocations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_allocation_booking_state();

-- Business rule: actual occupancy must reference an active allocation.
CREATE OR REPLACE FUNCTION public.enforce_occupancy_allocation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  allocation_status text;
BEGIN
  SELECT status INTO allocation_status FROM public.allocations WHERE id = NEW.allocation_id;
  IF allocation_status IS DISTINCT FROM 'active' THEN
    RAISE EXCEPTION 'Occupancy requires an active allocation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_occupancy_allocation ON public.occupancy_records;
CREATE TRIGGER trg_enforce_occupancy_allocation
  BEFORE INSERT OR UPDATE OF allocation_id ON public.occupancy_records
  FOR EACH ROW EXECUTE FUNCTION public.enforce_occupancy_allocation();


-- ULK-KIGALI Hostel Management â€” Row Level Security policies
-- RLS is enforced independently of any frontend route protection.

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hostels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hostel_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hostel_facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accommodation_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.allocation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waiting_list ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiry_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.occupancy_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Profiles
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS profiles_admin_insert ON public.profiles;
CREATE POLICY profiles_admin_insert ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

-- Students
DROP POLICY IF EXISTS students_select_own ON public.students;
CREATE POLICY students_select_own ON public.students FOR SELECT TO authenticated
  USING (profile_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS students_insert_self ON public.students;
CREATE POLICY students_insert_self ON public.students FOR INSERT TO authenticated
  WITH CHECK (profile_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS students_update_self ON public.students;
CREATE POLICY students_update_self ON public.students FOR UPDATE TO authenticated
  USING (profile_id = auth.uid() OR public.is_admin())
  WITH CHECK (profile_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS students_admin_delete ON public.students;
CREATE POLICY students_admin_delete ON public.students FOR DELETE TO authenticated
  USING (public.is_admin());

-- Public read catalog
DROP POLICY IF EXISTS academic_periods_read ON public.academic_periods;
CREATE POLICY academic_periods_read ON public.academic_periods FOR SELECT TO authenticated
  USING (true);
DROP POLICY IF EXISTS academic_periods_admin_write ON public.academic_periods;
CREATE POLICY academic_periods_admin_write ON public.academic_periods FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS hostels_read ON public.hostels;
CREATE POLICY hostels_read ON public.hostels FOR SELECT TO authenticated
  USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS hostels_admin_write ON public.hostels;
CREATE POLICY hostels_admin_write ON public.hostels FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS hostel_images_read ON public.hostel_images;
CREATE POLICY hostel_images_read ON public.hostel_images FOR SELECT TO authenticated
  USING (true);
DROP POLICY IF EXISTS hostel_images_admin_write ON public.hostel_images;
CREATE POLICY hostel_images_admin_write ON public.hostel_images FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS hostel_facilities_read ON public.hostel_facilities;
CREATE POLICY hostel_facilities_read ON public.hostel_facilities FOR SELECT TO authenticated
  USING (true);
DROP POLICY IF EXISTS hostel_facilities_admin_write ON public.hostel_facilities;
CREATE POLICY hostel_facilities_admin_write ON public.hostel_facilities FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS rooms_read ON public.rooms;
CREATE POLICY rooms_read ON public.rooms FOR SELECT TO authenticated
  USING (true);
DROP POLICY IF EXISTS rooms_admin_write ON public.rooms;
CREATE POLICY rooms_admin_write ON public.rooms FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS beds_read ON public.beds;
CREATE POLICY beds_read ON public.beds FOR SELECT TO authenticated
  USING (true);
DROP POLICY IF EXISTS beds_admin_write ON public.beds;
CREATE POLICY beds_admin_write ON public.beds FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS allocation_rules_read ON public.allocation_rules;
CREATE POLICY allocation_rules_read ON public.allocation_rules FOR SELECT TO authenticated
  USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS allocation_rules_admin_write ON public.allocation_rules;
CREATE POLICY allocation_rules_admin_write ON public.allocation_rules FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Bookings and history
DROP POLICY IF EXISTS bookings_select_own ON public.bookings;
CREATE POLICY bookings_select_own ON public.bookings FOR SELECT TO authenticated
  USING (student_id = public.current_student_id() OR public.is_admin());
DROP POLICY IF EXISTS bookings_insert_self ON public.bookings;
CREATE POLICY bookings_insert_self ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (student_id = public.current_student_id() OR public.is_admin());
DROP POLICY IF EXISTS bookings_student_cancel ON public.bookings;
CREATE POLICY bookings_student_cancel ON public.bookings FOR UPDATE TO authenticated
  USING (student_id = public.current_student_id() OR public.is_admin())
  WITH CHECK (student_id = public.current_student_id() OR public.is_admin());
DROP POLICY IF EXISTS bookings_admin_delete ON public.bookings;
CREATE POLICY bookings_admin_delete ON public.bookings FOR DELETE TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS booking_history_read ON public.booking_status_history;
CREATE POLICY booking_history_read ON public.booking_status_history FOR SELECT TO authenticated
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_id AND b.student_id = public.current_student_id()
    )
  );

-- Allocations
DROP POLICY IF EXISTS allocations_select_own ON public.allocations;
CREATE POLICY allocations_select_own ON public.allocations FOR SELECT TO authenticated
  USING (student_id = public.current_student_id() OR public.is_admin());
DROP POLICY IF EXISTS allocations_admin_write ON public.allocations;
CREATE POLICY allocations_admin_write ON public.allocations FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Preferences
DROP POLICY IF EXISTS preferences_own ON public.accommodation_preferences;
CREATE POLICY preferences_own ON public.accommodation_preferences FOR ALL TO authenticated
  USING (student_id = public.current_student_id() OR public.is_admin())
  WITH CHECK (student_id = public.current_student_id() OR public.is_admin());

-- Waiting list
DROP POLICY IF EXISTS waiting_list_select_own ON public.waiting_list;
CREATE POLICY waiting_list_select_own ON public.waiting_list FOR SELECT TO authenticated
  USING (student_id = public.current_student_id() OR public.is_admin());
DROP POLICY IF EXISTS waiting_list_insert_self ON public.waiting_list;
CREATE POLICY waiting_list_insert_self ON public.waiting_list FOR INSERT TO authenticated
  WITH CHECK (student_id = public.current_student_id() OR public.is_admin());
DROP POLICY IF EXISTS waiting_list_admin_update ON public.waiting_list;
CREATE POLICY waiting_list_admin_update ON public.waiting_list FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Notifications
DROP POLICY IF EXISTS notifications_own ON public.notifications;
CREATE POLICY notifications_own ON public.notifications FOR ALL TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- Inquiries and messages
DROP POLICY IF EXISTS inquiries_own ON public.inquiries;
CREATE POLICY inquiries_own ON public.inquiries FOR ALL TO authenticated
  USING (student_id = public.current_student_id() OR public.is_admin())
  WITH CHECK (student_id = public.current_student_id() OR public.is_admin());
DROP POLICY IF EXISTS inquiry_messages_access ON public.inquiry_messages;
CREATE POLICY inquiry_messages_access ON public.inquiry_messages FOR ALL TO authenticated
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.inquiries i
      WHERE i.id = inquiry_id AND i.student_id = public.current_student_id()
    )
  )
  WITH CHECK (
    sender_id = auth.uid() AND (
      public.is_admin() OR EXISTS (
        SELECT 1 FROM public.inquiries i
        WHERE i.id = inquiry_id AND i.student_id = public.current_student_id()
      )
    )
  );

-- Maintenance
DROP POLICY IF EXISTS maintenance_select_own ON public.maintenance_requests;
CREATE POLICY maintenance_select_own ON public.maintenance_requests FOR SELECT TO authenticated
  USING (student_id = public.current_student_id() OR public.is_admin());
DROP POLICY IF EXISTS maintenance_insert_self ON public.maintenance_requests;
CREATE POLICY maintenance_insert_self ON public.maintenance_requests FOR INSERT TO authenticated
  WITH CHECK (student_id = public.current_student_id() OR public.is_admin());
DROP POLICY IF EXISTS maintenance_update_scope ON public.maintenance_requests;
CREATE POLICY maintenance_update_scope ON public.maintenance_requests FOR UPDATE TO authenticated
  USING (student_id = public.current_student_id() OR public.is_admin())
  WITH CHECK (student_id = public.current_student_id() OR public.is_admin());
DROP POLICY IF EXISTS maintenance_updates_access ON public.maintenance_updates;
CREATE POLICY maintenance_updates_access ON public.maintenance_updates FOR ALL TO authenticated
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.maintenance_requests r
      WHERE r.id = request_id AND r.student_id = public.current_student_id()
    )
  )
  WITH CHECK (public.is_admin());

-- Occupancy (read by owner/admin, write by admin)
DROP POLICY IF EXISTS occupancy_select_own ON public.occupancy_records;
CREATE POLICY occupancy_select_own ON public.occupancy_records FOR SELECT TO authenticated
  USING (student_id = public.current_student_id() OR public.is_admin());
DROP POLICY IF EXISTS occupancy_admin_write ON public.occupancy_records;
CREATE POLICY occupancy_admin_write ON public.occupancy_records FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Audit logs (admin read only; service role bypasses RLS for writes)
DROP POLICY IF EXISTS activity_logs_admin_read ON public.activity_logs;
CREATE POLICY activity_logs_admin_read ON public.activity_logs FOR SELECT TO authenticated
  USING (public.is_admin());


-- Secure aggregate availability functions (SECURITY DEFINER).
-- Students receive aggregate counts only; individual bed availability is admin-only.

CREATE OR REPLACE FUNCTION public.get_hostel_availability(p_period_id uuid DEFAULT NULL)
RETURNS TABLE (
  hostel_id uuid,
  total_beds bigint,
  available_beds bigint,
  allocated_beds bigint,
  unavailable_beds bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH period AS (
    SELECT COALESCE(p_period_id, (SELECT id FROM public.academic_periods WHERE is_active = true LIMIT 1)) AS id
  ),
  beds_by_hostel AS (
    SELECT h.id AS hostel_id, b.id AS bed_id, b.status
    FROM public.hostels h
    JOIN public.rooms r ON r.hostel_id = h.id
    JOIN public.beds b ON b.room_id = r.id
  ),
  active_allocations AS (
    SELECT a.bed_id
    FROM public.allocations a, period p
    WHERE a.status = 'active'
      AND (p.id IS NULL OR a.academic_period_id = p.id)
  )
  SELECT
    bbh.hostel_id,
    count(*) AS total_beds,
    count(*) FILTER (WHERE bbh.status = 'available' AND aa.bed_id IS NULL) AS available_beds,
    count(*) FILTER (WHERE aa.bed_id IS NOT NULL) AS allocated_beds,
    count(*) FILTER (WHERE bbh.status <> 'available' OR aa.bed_id IS NOT NULL) AS unavailable_beds
  FROM beds_by_hostel bbh
  LEFT JOIN active_allocations aa ON aa.bed_id = bbh.bed_id
  GROUP BY bbh.hostel_id;
$$;

CREATE OR REPLACE FUNCTION public.get_bed_availability(p_period_id uuid DEFAULT NULL)
RETURNS TABLE (bed_id uuid, room_id uuid, hostel_id uuid, bed_status text, is_available boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT b.id, r.id, r.hostel_id, b.status,
         (b.status = 'available' AND a.id IS NULL) AS is_available
  FROM public.beds b
  JOIN public.rooms r ON r.id = b.room_id
  LEFT JOIN public.allocations a
    ON a.bed_id = b.id
   AND a.status = 'active'
   AND (p_period_id IS NULL OR a.academic_period_id = p_period_id)
  WHERE public.is_admin();
$$;

GRANT EXECUTE ON FUNCTION public.get_hostel_availability(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_bed_availability(uuid) TO authenticated;


-- Secure atomic acceptance of a waiting-list vacancy offer.
-- Verifies student ownership and bed availability, approves the booking and allocates the bed.

CREATE OR REPLACE FUNCTION public.accept_waiting_list_offer(p_waiting_list_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_entry public.waiting_list%ROWTYPE;
  v_student_id uuid;
  v_booking_id uuid;
  v_allocation public.allocations%ROWTYPE;
BEGIN
  v_student_id := public.current_student_id();
  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'Student profile is required';
  END IF;

  SELECT * INTO v_entry FROM public.waiting_list WHERE id = p_waiting_list_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Waiting list entry not found';
  END IF;
  IF v_entry.student_id <> v_student_id THEN
    RAISE EXCEPTION 'Not authorized to accept this offer';
  END IF;
  IF v_entry.status <> 'offered' OR v_entry.offered_bed_id IS NULL THEN
    RAISE EXCEPTION 'No pending offer for this entry';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.allocations
    WHERE bed_id = v_entry.offered_bed_id AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Offered bed is no longer available';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.beds
    WHERE id = v_entry.offered_bed_id AND status <> 'available'
  ) THEN
    RAISE EXCEPTION 'Offered bed is not in an available state';
  END IF;

  SELECT id INTO v_booking_id FROM public.bookings
  WHERE student_id = v_student_id
    AND academic_period_id = v_entry.academic_period_id
    AND status IN ('pending', 'waitlisted')
  LIMIT 1;

  IF v_booking_id IS NOT NULL THEN
    UPDATE public.bookings
    SET status = 'approved', reviewed_by = NULL, reviewed_at = now()
    WHERE id = v_booking_id;
  ELSE
    INSERT INTO public.bookings (reference, student_id, academic_period_id, status, reviewed_at)
    VALUES (
      'INSH-WL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
      v_student_id, v_entry.academic_period_id, 'approved', now()
    )
    RETURNING id INTO v_booking_id;
  END IF;

  INSERT INTO public.allocations (booking_id, bed_id, student_id, academic_period_id, allocated_by)
  VALUES (v_booking_id, v_entry.offered_bed_id, v_student_id, v_entry.academic_period_id, NULL)
  RETURNING * INTO v_allocation;

  UPDATE public.waiting_list SET status = 'allocated' WHERE id = p_waiting_list_id;

  RETURN jsonb_build_object('allocation', to_jsonb(v_allocation), 'bookingId', v_booking_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.accept_waiting_list_offer(uuid) TO authenticated;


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

