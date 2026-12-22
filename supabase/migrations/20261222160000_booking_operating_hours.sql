-- Enforce each branch's saved opening hours and hide elapsed same-day slots.
-- Run this in Supabase SQL Editor after the SaaS tenant booking SQL is applied.

ALTER TABLE public.branches
  ADD COLUMN IF NOT EXISTS hours text NOT NULL DEFAULT 'Daily 10:00 AM – 7:00 PM';

CREATE OR REPLACE FUNCTION public.enforce_booking_branch_hours()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_hours text;
  v_range text[];
  v_open time := TIME '10:00';
  v_close time := TIME '19:00';
  v_slot_match text[];
  v_hour integer;
  v_minute integer;
  v_slot time;
  v_open_match text[];
  v_close_match text[];
  v_now timestamp := now() AT TIME ZONE 'Asia/Karachi';
BEGIN
  IF NEW.branch_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT hours INTO v_hours
  FROM public.branches
  WHERE tenant_id = NEW.tenant_id AND id = NEW.branch_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Branch is not available' USING ERRCODE = 'P0002';
  END IF;

  v_range := regexp_match(
    coalesce(v_hours, ''),
    '([0-9]{1,2}:[0-9]{2}[[:space:]]*[AP]M)[[:space:]]*(–|—|-|to)[[:space:]]*([0-9]{1,2}:[0-9]{2}[[:space:]]*[AP]M)',
    'i'
  );
  IF v_range IS NOT NULL THEN
    v_open_match := regexp_match(v_range[1], '^([0-9]{1,2}):([0-9]{2})[[:space:]]*([AP]M)$', 'i');
    v_close_match := regexp_match(v_range[3], '^([0-9]{1,2}):([0-9]{2})[[:space:]]*([AP]M)$', 'i');
    IF v_open_match IS NOT NULL AND v_close_match IS NOT NULL THEN
      v_hour := (v_open_match[1]::integer % 12) + CASE WHEN upper(v_open_match[3]) = 'PM' THEN 12 ELSE 0 END;
      v_open := make_time(v_hour, v_open_match[2]::integer, 0);
      v_hour := (v_close_match[1]::integer % 12) + CASE WHEN upper(v_close_match[3]) = 'PM' THEN 12 ELSE 0 END;
      v_close := make_time(v_hour, v_close_match[2]::integer, 0);
    END IF;
  END IF;

  IF NEW.slot !~ '^(0?[1-9]|1[0-2]):[0-5][0-9] ?(AM|PM)$' THEN
    RAISE EXCEPTION 'Invalid booking time' USING ERRCODE = '22023';
  END IF;
  v_slot_match := regexp_match(upper(trim(NEW.slot)), '^([0-9]{1,2}):([0-9]{2})[[:space:]]*(AM|PM)$');
  v_hour := (v_slot_match[1]::integer % 12) + CASE WHEN v_slot_match[3] = 'PM' THEN 12 ELSE 0 END;
  v_minute := v_slot_match[2]::integer;
  v_slot := make_time(v_hour, v_minute, 0);

  IF v_close <= v_open OR v_slot < v_open OR v_slot >= v_close THEN
    RAISE EXCEPTION 'Choose a time within this branch opening hours' USING ERRCODE = '22023';
  END IF;
  IF NEW.booking_date = v_now::date AND v_slot <= v_now::time THEN
    RAISE EXCEPTION 'Choose a future time for today' USING ERRCODE = '22023';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bookings_enforce_branch_hours ON public.bookings;
CREATE TRIGGER bookings_enforce_branch_hours
BEFORE INSERT ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION public.enforce_booking_branch_hours();
