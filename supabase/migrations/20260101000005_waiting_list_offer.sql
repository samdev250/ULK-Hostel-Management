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
