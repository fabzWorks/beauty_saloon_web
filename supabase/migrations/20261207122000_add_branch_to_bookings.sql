
-- Add salon branch information to existing bookings.
-- Existing booking records will remain unchanged.

ALTER TABLE public.bookings
ADD COLUMN IF NOT EXISTS branch_name TEXT;

ALTER TABLE public.bookings
ADD COLUMN IF NOT EXISTS branch_address TEXT;

ALTER TABLE public.bookings
ADD COLUMN IF NOT EXISTS branch_phone TEXT;

-- Index for filtering bookings by branch.
CREATE INDEX IF NOT EXISTS bookings_branch_name_idx
ON public.bookings (branch_name);
