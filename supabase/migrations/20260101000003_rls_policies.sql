-- ULK-KIGALI Hostel Management — Row Level Security policies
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
