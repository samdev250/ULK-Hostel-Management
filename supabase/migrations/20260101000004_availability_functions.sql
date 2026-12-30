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
