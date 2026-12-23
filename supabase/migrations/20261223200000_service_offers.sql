-- Service-linked timed offers with booking-level discount snapshots.
ALTER TABLE public.loyalty_offers
  ADD COLUMN IF NOT EXISTS discount_type text NOT NULL DEFAULT 'deal',
  ADD COLUMN IF NOT EXISTS discount_value integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS service_id text;
DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.loyalty_offers'::regclass AND conname='loyalty_offers_discount_type_check') THEN
    ALTER TABLE public.loyalty_offers ADD CONSTRAINT loyalty_offers_discount_type_check CHECK(discount_type IN ('percent','fixed','deal'));
  END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.loyalty_offers'::regclass AND conname='loyalty_offers_discount_value_check') THEN
    ALTER TABLE public.loyalty_offers ADD CONSTRAINT loyalty_offers_discount_value_check CHECK(discount_value>=0 AND (discount_type<>'percent' OR discount_value<=100));
  END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.loyalty_offers'::regclass AND conname='loyalty_offers_service_tenant_fkey') THEN
    ALTER TABLE public.loyalty_offers ADD CONSTRAINT loyalty_offers_service_tenant_fkey FOREIGN KEY(tenant_id,service_id) REFERENCES public.services(tenant_id,id) ON DELETE RESTRICT;
  END IF;
END $$;
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS offer_id uuid,
  ADD COLUMN IF NOT EXISTS discount_amount integer NOT NULL DEFAULT 0 CHECK(discount_amount>=0);
DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.bookings'::regclass AND conname='bookings_offer_tenant_fkey') THEN
    ALTER TABLE public.bookings ADD CONSTRAINT bookings_offer_tenant_fkey FOREIGN KEY(tenant_id,offer_id) REFERENCES public.loyalty_offers(tenant_id,id) ON DELETE RESTRICT;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.create_tenant_booking_with_offer(
  p_tenant_id uuid,p_reference text,p_customer_name text,p_phone text,p_service_id text,p_branch_id text,
  p_booking_date date,p_slot text,p_plan text,p_method_id text,p_transaction_id text,p_offer_id uuid DEFAULT NULL
) RETURNS TABLE(reference text,amount_due integer,total_amount integer,discount_amount integer,offer_id uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE created_row record; offer_row public.loyalty_offers; discount integer:=0; final_total integer; final_due integer;
BEGIN
  SELECT * INTO created_row FROM public.create_tenant_booking(p_tenant_id,p_reference,p_customer_name,p_phone,p_service_id,p_branch_id,p_booking_date,p_slot,p_plan,p_method_id,p_transaction_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Unable to create booking' USING ERRCODE='P0002'; END IF;
  IF p_offer_id IS NOT NULL THEN
    SELECT * INTO offer_row FROM public.loyalty_offers
      WHERE id=p_offer_id AND tenant_id=p_tenant_id AND is_active AND starts_at<=now() AND expires_at>now()
        AND (service_id IS NULL OR service_id=p_service_id);
    IF NOT FOUND THEN RAISE EXCEPTION 'This offer has expired or does not apply to the selected service' USING ERRCODE='22023'; END IF;
    IF offer_row.discount_type='percent' THEN discount:=round(created_row.total_amount*offer_row.discount_value/100.0)::integer;
    ELSIF offer_row.discount_type='fixed' THEN discount:=least(created_row.total_amount,offer_row.discount_value);
    END IF;
  END IF;
  final_total:=greatest(0,created_row.total_amount-discount);
  final_due:=CASE p_plan WHEN 'advance50' THEN round(final_total/2.0)::integer WHEN 'full' THEN final_total ELSE 0 END;
  UPDATE public.bookings b SET total_amount=final_total,amount_due=final_due,offer_id=p_offer_id,discount_amount=discount
    WHERE b.tenant_id=p_tenant_id AND b.reference=created_row.reference;
  RETURN QUERY SELECT created_row.reference,final_due,final_total,discount,p_offer_id;
END; $$;
REVOKE ALL ON FUNCTION public.create_tenant_booking_with_offer(uuid,text,text,text,text,text,date,text,text,text,text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_tenant_booking_with_offer(uuid,text,text,text,text,text,date,text,text,text,text,uuid) TO anon,authenticated;
