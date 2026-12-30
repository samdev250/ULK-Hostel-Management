ALTER TABLE public.hostels
  ADD COLUMN IF NOT EXISTS campus text NOT NULL DEFAULT 'Kigali';

ALTER TABLE public.hostels
  DROP CONSTRAINT IF EXISTS hostels_campus_check;

ALTER TABLE public.hostels
  ADD CONSTRAINT hostels_campus_check CHECK (campus IN ('Kigali', 'Gisenyi'));

CREATE INDEX IF NOT EXISTS hostels_campus_idx ON public.hostels (campus);
