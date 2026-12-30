-- ULK-KIGALI Hostel Management — Triggers and secure database functions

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
