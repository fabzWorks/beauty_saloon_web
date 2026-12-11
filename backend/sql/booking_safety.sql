-- Booking safety schema and RPCs.
-- Apply this in the Supabase SQL Editor before exercising the backend booking routes.

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS branch_id TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'bookings_branch_id_fkey'
      AND conrelid = 'public.bookings'::regclass
  ) THEN
    ALTER TABLE public.bookings
      ADD CONSTRAINT bookings_branch_id_fkey
      FOREIGN KEY (branch_id)
      REFERENCES public.branches(id)
      ON DELETE SET NULL;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS bookings_branch_date_idx
  ON public.bookings (branch_id, booking_date);

-- Existing rows keep a NULL branch_id. New backend bookings always include it.
-- Cancelled appointments release their slot; active rows cannot share a slot.
CREATE UNIQUE INDEX IF NOT EXISTS bookings_active_branch_slot_uidx
  ON public.bookings (booking_date, slot, branch_id)
  WHERE branch_id IS NOT NULL AND status <> 'cancelled';

CREATE OR REPLACE FUNCTION public.get_salon_booking_availability(
  p_booking_date DATE,
  p_branch_id TEXT
)
RETURNS TABLE(slot TEXT, is_booked BOOLEAN)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_branch_name TEXT;
  v_slots JSON;
BEGIN
  IF p_booking_date < (now() AT TIME ZONE 'Asia/Karachi')::DATE THEN
    RAISE EXCEPTION 'Choose today or a future date' USING ERRCODE = '22023';
  END IF;

  SELECT name INTO v_branch_name
  FROM public.branches
  WHERE id = p_branch_id AND is_active = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Branch is not available' USING ERRCODE = 'P0002';
  END IF;

  SELECT settings -> 'bookingSlots' INTO v_slots
  FROM public.salon_settings
  WHERE id = 1;

  IF v_slots IS NULL OR json_typeof(v_slots) <> 'array' THEN
    v_slots := '["10:00 AM", "11:30 AM", "01:00 PM", "02:30 PM", "04:00 PM", "05:30 PM"]'::JSON;
  END IF;

  RETURN QUERY
  SELECT configured.slot,
    EXISTS (
      SELECT 1
      FROM public.bookings AS booking
      WHERE booking.booking_date = p_booking_date
        AND booking.slot = configured.slot
        AND (
          booking.branch_id = p_branch_id
          OR (
            booking.branch_id IS NULL
            AND lower(trim(booking.branch_name)) = lower(trim(v_branch_name))
          )
        )
        AND (
          booking.status = 'confirmed'
          OR (
            booking.status = 'pending'
            AND (booking.plan <> 'onplace' OR booking.created_at > now() - INTERVAL '24 hours')
          )
        )
    ) AS is_booked
  FROM json_array_elements_text(v_slots) WITH ORDINALITY AS configured(slot, position)
  WHERE configured.slot ~ '^(0?[1-9]|1[0-2]):[0-5][0-9] ?(AM|PM)$'
  ORDER BY configured.position;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_salon_booking(
  p_reference TEXT,
  p_customer_name TEXT,
  p_phone TEXT,
  p_service_id TEXT,
  p_branch_id TEXT,
  p_booking_date DATE,
  p_slot TEXT,
  p_plan TEXT,
  p_method_id TEXT,
  p_transaction_id TEXT DEFAULT NULL
)
RETURNS TABLE(reference TEXT, amount_due INTEGER, total_amount INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_service_name TEXT;
  v_total INTEGER;
  v_due INTEGER;
  v_branch_name TEXT;
  v_branch_address TEXT;
  v_branch_phone TEXT;
  v_method_name TEXT;
  v_slots JSON;
  v_reference TEXT;
BEGIN
  IF p_customer_name IS NULL
    OR p_phone IS NULL
    OR p_booking_date IS NULL
    OR p_slot IS NULL
    OR p_plan IS NULL
    OR p_method_id IS NULL
    OR length(trim(p_customer_name)) NOT BETWEEN 1 AND 120
    OR p_phone !~ '^[0-9+() -]{10,40}$'
  THEN
    RAISE EXCEPTION 'Invalid booking details' USING ERRCODE = '22023';
  END IF;

  IF p_reference IS NULL OR trim(p_reference) = '' THEN
    v_reference := 'LB-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 12));
  ELSIF p_reference !~* '^LB-[A-Z0-9]{5,12}$' THEN
    RAISE EXCEPTION 'Invalid booking reference' USING ERRCODE = '22023';
  ELSE
    v_reference := upper(trim(p_reference));
  END IF;

  IF p_booking_date < (now() AT TIME ZONE 'Asia/Karachi')::DATE THEN
    RAISE EXCEPTION 'Choose today or a future date' USING ERRCODE = '22023';
  END IF;

  IF p_plan NOT IN ('advance50', 'full', 'onplace') THEN
    RAISE EXCEPTION 'Invalid payment plan' USING ERRCODE = '22023';
  END IF;

  v_method_name := CASE p_method_id
    WHEN 'easypaisa' THEN 'EasyPaisa'
    WHEN 'jazzcash' THEN 'JazzCash'
    WHEN 'bank' THEN 'Bank Transfer / Raast'
    WHEN 'cash' THEN 'Cash on Arrival'
    ELSE NULL
  END;

  IF v_method_name IS NULL THEN
    RAISE EXCEPTION 'Invalid payment method' USING ERRCODE = '22023';
  END IF;

  IF p_plan <> 'onplace' AND p_method_id <> 'cash'
    AND length(trim(coalesce(p_transaction_id, ''))) < 4
  THEN
    RAISE EXCEPTION 'A transaction reference is required' USING ERRCODE = '22023';
  END IF;

  SELECT name, amount INTO v_service_name, v_total
  FROM public.services
  WHERE id = p_service_id AND is_active = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Service is not available' USING ERRCODE = 'P0002';
  END IF;

  SELECT name, address, phone INTO v_branch_name, v_branch_address, v_branch_phone
  FROM public.branches
  WHERE id = p_branch_id AND is_active = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Branch is not available' USING ERRCODE = 'P0002';
  END IF;

  SELECT settings -> 'bookingSlots' INTO v_slots
  FROM public.salon_settings
  WHERE id = 1;

  IF v_slots IS NULL OR json_typeof(v_slots) <> 'array' THEN
    v_slots := '["10:00 AM", "11:30 AM", "01:00 PM", "02:30 PM", "04:00 PM", "05:30 PM"]'::JSON;
  END IF;

  IF p_slot !~ '^(0?[1-9]|1[0-2]):[0-5][0-9] ?(AM|PM)$'
    OR NOT EXISTS (
    SELECT 1 FROM json_array_elements_text(v_slots) AS configured(slot)
    WHERE configured.slot = p_slot
  ) THEN
    RAISE EXCEPTION 'That time is not an available booking slot' USING ERRCODE = '22023';
  END IF;

  v_due := CASE p_plan
    WHEN 'advance50' THEN round(v_total::NUMERIC / 2)::INTEGER
    WHEN 'full' THEN v_total
    ELSE 0
  END;

  -- Serialize reservations for the same branch/date/time. The unique index
  -- remains the final guard against concurrent requests.
  PERFORM pg_advisory_xact_lock(
    hashtextextended(p_booking_date::TEXT || '|' || p_branch_id || '|' || p_slot, 0)
  );

  -- Pay-on-place bookings hold a slot for 24 hours, as described in the UI.
  UPDATE public.bookings
  SET status = 'cancelled'
  WHERE status = 'pending'
    AND plan = 'onplace'
    AND created_at <= now() - INTERVAL '24 hours';

  IF EXISTS (
    SELECT 1
    FROM public.bookings AS booking
    WHERE booking.booking_date = p_booking_date
      AND booking.slot = p_slot
      AND (
        booking.branch_id = p_branch_id
        OR (
          booking.branch_id IS NULL
          AND lower(trim(booking.branch_name)) = lower(trim(v_branch_name))
        )
      )
      AND booking.status <> 'cancelled'
  ) THEN
    RAISE EXCEPTION 'That time slot has already been booked' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.bookings (
    reference, customer_name, phone, service_id, service_name, booking_date,
    slot, plan, method_id, method_name, transaction_id, amount_due, total_amount,
    branch_id, branch_name, branch_address, branch_phone, customer_user_id
  ) VALUES (
    v_reference, trim(p_customer_name), trim(p_phone), p_service_id, v_service_name,
    p_booking_date, p_slot, p_plan, p_method_id, v_method_name,
    nullif(trim(coalesce(p_transaction_id, '')), ''), v_due, v_total,
    p_branch_id, v_branch_name, v_branch_address, v_branch_phone, auth.uid()
  )
  RETURNING bookings.reference INTO v_reference;

  RETURN QUERY SELECT v_reference, v_due, v_total;
END;
$$;

REVOKE ALL ON FUNCTION public.get_salon_booking_availability(DATE, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_salon_booking(TEXT, TEXT, TEXT, TEXT, TEXT, DATE, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_salon_booking_availability(DATE, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_salon_booking(TEXT, TEXT, TEXT, TEXT, TEXT, DATE, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
