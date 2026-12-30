-- ULK-KIGALI Hostel Management — Initial schema (21 tables)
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
