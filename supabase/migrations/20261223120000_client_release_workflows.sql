-- Final customer-pitch release: verified reviews, substitutions, price locks,
-- retail batches/restock, slot confirmation, cancellations and refunds.
-- Existing tenant foundation and booking_operating_hours migration must precede this.

ALTER TYPE public.booking_status ADD VALUE IF NOT EXISTS 'completed';
CREATE UNIQUE INDEX IF NOT EXISTS bookings_tenant_id_uidx ON public.bookings(tenant_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS bridal_packages_tenant_id_uidx ON public.bridal_packages(tenant_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS services_tenant_id_uidx ON public.services(tenant_id,id);

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS slot_confirmed_at timestamptz,
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'locked',
  ADD COLUMN IF NOT EXISTS whatsapp_confirmed_at timestamptz,
  ADD COLUMN IF NOT EXISTS whatsapp_attempted_at timestamptz,
  ADD COLUMN IF NOT EXISTS whatsapp_last_error text,
  ADD COLUMN IF NOT EXISTS cancelled_by_role text,
  ADD COLUMN IF NOT EXISTS cancelled_at timestamptz,
  ADD COLUMN IF NOT EXISTS cancellation_reason text,
  ADD COLUMN IF NOT EXISTS alternate_options jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS refund_amount integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS refund_status text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS refund_reason text,
  ADD COLUMN IF NOT EXISTS refund_reference text,
  ADD COLUMN IF NOT EXISTS refunded_at timestamptz,
  ADD COLUMN IF NOT EXISTS proof_image_url text,
  ADD COLUMN IF NOT EXISTS proof_captured_at timestamptz;

ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_payment_status_check;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_payment_status_check CHECK (payment_status IN ('locked','unpaid','submitted','verified','refund_pending','refunded','no_refund_needed'));
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_cancelled_by_role_check;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_cancelled_by_role_check CHECK (cancelled_by_role IS NULL OR cancelled_by_role IN ('admin','staff','customer'));
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_refund_status_check;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_refund_status_check CHECK (refund_status IN ('none','pending','processed','not_applicable'));
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_refund_amount_check;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_refund_amount_check CHECK (refund_amount >= 0 AND refund_amount <= total_amount);
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_alternate_options_check;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_alternate_options_check CHECK (jsonb_typeof(alternate_options) = 'array');
UPDATE public.bookings SET slot_confirmed_at=coalesce(slot_confirmed_at,created_at),
  payment_status=CASE WHEN coalesce(transaction_id,'')<>'' THEN 'submitted' ELSE 'unpaid' END
WHERE status='confirmed' AND payment_status='locked';

CREATE TABLE IF NOT EXISTS public.service_favorites (
  tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  service_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(tenant_id,service_id,user_id),
  CONSTRAINT service_favorites_service_tenant_fkey FOREIGN KEY(tenant_id,service_id) REFERENCES public.services(tenant_id,id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS public.service_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  service_id text NOT NULL, user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reviewer_name text NOT NULL DEFAULT 'Customer', rating smallint NOT NULL CHECK(rating BETWEEN 1 AND 5),
  comment text NOT NULL CHECK(char_length(trim(comment)) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id,service_id,user_id),
  CONSTRAINT service_reviews_service_tenant_fkey FOREIGN KEY(tenant_id,service_id) REFERENCES public.services(tenant_id,id) ON DELETE CASCADE
);
ALTER TABLE public.service_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_reviews ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,DELETE ON public.service_favorites TO authenticated;
DROP POLICY IF EXISTS "Customers read own service favorites" ON public.service_favorites;
CREATE POLICY "Customers read own service favorites" ON public.service_favorites FOR SELECT TO authenticated USING(user_id=auth.uid());
DROP POLICY IF EXISTS "Customers add own service favorites" ON public.service_favorites;
CREATE POLICY "Customers add own service favorites" ON public.service_favorites FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid());
DROP POLICY IF EXISTS "Customers remove own service favorites" ON public.service_favorites;
CREATE POLICY "Customers remove own service favorites" ON public.service_favorites FOR DELETE TO authenticated USING(user_id=auth.uid());
REVOKE ALL ON public.service_reviews FROM anon,authenticated;
ALTER TABLE public.service_reviews ADD COLUMN IF NOT EXISTS booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL;
ALTER TABLE public.service_reviews ADD COLUMN IF NOT EXISTS verified_visit boolean NOT NULL DEFAULT false;
ALTER TABLE public.service_reviews ADD COLUMN IF NOT EXISTS has_handover_proof boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS service_reviews_booking_service_uidx
  ON public.service_reviews (booking_id, service_id) WHERE booking_id IS NOT NULL;

DROP FUNCTION IF EXISTS public.get_public_service_reviews(uuid,text);
CREATE FUNCTION public.get_public_service_reviews(p_tenant_id uuid,p_service_id text)
RETURNS TABLE(id uuid,reviewer_name text,rating smallint,comment text,created_at timestamptz,verified_visit boolean,has_handover_proof boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
  SELECT r.id,r.reviewer_name,r.rating,r.comment,r.created_at,r.verified_visit,r.has_handover_proof
  FROM public.service_reviews r JOIN public.services s ON s.id=r.service_id AND s.tenant_id=r.tenant_id
  WHERE r.tenant_id=p_tenant_id AND r.service_id=p_service_id AND s.is_active=true
  ORDER BY r.created_at DESC LIMIT 50;
$$;

CREATE OR REPLACE FUNCTION public.submit_verified_service_review(p_tenant_id uuid,p_service_id text,p_reviewer_name text,p_rating smallint,p_comment text,p_booking_id uuid DEFAULT NULL)
RETURNS TABLE(id uuid,reviewer_name text,rating smallint,comment text,created_at timestamptz,verified_visit boolean,has_handover_proof boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE b public.bookings; result public.service_reviews;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
  IF p_booking_id IS NULL THEN RAISE EXCEPTION 'A completed booking is required for a verified review' USING ERRCODE='42501'; END IF;
  IF p_rating NOT BETWEEN 1 AND 5 OR char_length(trim(p_comment)) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Invalid rating or comment' USING ERRCODE='22023'; END IF;
  IF p_booking_id IS NOT NULL THEN
    SELECT * INTO b FROM public.bookings WHERE id=p_booking_id AND tenant_id=p_tenant_id AND service_id=p_service_id AND customer_user_id=auth.uid() AND status='completed';
    IF NOT FOUND THEN RAISE EXCEPTION 'A completed booking for this service is required' USING ERRCODE='42501'; END IF;
  END IF;
  INSERT INTO public.service_reviews(tenant_id,service_id,user_id,reviewer_name,rating,comment,booking_id,verified_visit,has_handover_proof,updated_at)
  VALUES(p_tenant_id,p_service_id,auth.uid(),coalesce(nullif(left(trim(p_reviewer_name),120),''),'Customer'),p_rating,trim(p_comment),p_booking_id,p_booking_id IS NOT NULL,coalesce(b.proof_image_url IS NOT NULL,false),now())
  ON CONFLICT (tenant_id,service_id,user_id) DO UPDATE SET reviewer_name=excluded.reviewer_name,rating=excluded.rating,comment=excluded.comment,booking_id=excluded.booking_id,verified_visit=excluded.verified_visit,has_handover_proof=excluded.has_handover_proof,updated_at=now()
  RETURNING * INTO result;
  RETURN QUERY SELECT result.id,result.reviewer_name,result.rating,result.comment,result.created_at,result.verified_visit,result.has_handover_proof;
END; $$;
REVOKE ALL ON FUNCTION public.get_public_service_reviews(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_service_reviews(uuid,text) TO anon,authenticated;
REVOKE ALL ON FUNCTION public.submit_verified_service_review(uuid,text,text,smallint,text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_verified_service_review(uuid,text,text,smallint,text,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.confirm_booking_slot(p_booking_id uuid,p_tenant_id uuid)
RETURNS public.bookings LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE result public.bookings;
  first_confirmation boolean;
BEGIN
  IF NOT public.is_salon_admin(p_tenant_id) THEN RAISE EXCEPTION 'Salon administrator access required' USING ERRCODE='42501'; END IF;
  SELECT slot_confirmed_at IS NULL INTO first_confirmation FROM public.bookings WHERE id=p_booking_id AND tenant_id=p_tenant_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking not found or cannot be confirmed' USING ERRCODE='P0002'; END IF;
  UPDATE public.bookings SET status='confirmed',slot_confirmed_at=coalesce(slot_confirmed_at,now()),payment_status=CASE WHEN payment_status='locked' AND plan='onplace' THEN 'no_refund_needed' WHEN payment_status='locked' THEN 'unpaid' ELSE payment_status END
  WHERE id=p_booking_id AND tenant_id=p_tenant_id AND status IN ('pending','confirmed') RETURNING * INTO result;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking not found or cannot be confirmed' USING ERRCODE='P0002'; END IF;
  IF first_confirmation AND result.customer_user_id IS NOT NULL THEN
    INSERT INTO public.notifications(recipient_id,title,message,type,booking_id,tenant_id)
    VALUES(result.customer_user_id,'Your slot is confirmed',format('%s at %s on %s, %s. Payment is now unlocked.',result.service_name,result.branch_name,result.booking_date,result.slot),'slot_confirmed',result.id,p_tenant_id);
  END IF;
  RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.confirm_booking_slot(uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.confirm_booking_slot(uuid,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.claim_booking_whatsapp(p_booking_id uuid,p_tenant_id uuid,p_retry boolean DEFAULT false)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE claimed uuid;
BEGIN
  IF NOT public.is_salon_admin(p_tenant_id) THEN RAISE EXCEPTION 'Salon administrator access required' USING ERRCODE='42501'; END IF;
  UPDATE public.bookings SET whatsapp_attempted_at=now(),whatsapp_last_error=NULL
  WHERE id=p_booking_id AND tenant_id=p_tenant_id AND slot_confirmed_at IS NOT NULL AND status='confirmed' AND whatsapp_sent=false
    AND (whatsapp_attempted_at IS NULL OR (p_retry AND whatsapp_last_error IS NOT NULL))
  RETURNING id INTO claimed;
  RETURN claimed IS NOT NULL;
END; $$;
REVOKE ALL ON FUNCTION public.claim_booking_whatsapp(uuid,uuid,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_booking_whatsapp(uuid,uuid,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_booking_payment(p_booking_id uuid,p_tenant_id uuid,p_method_id text,p_transaction_id text)
RETURNS public.bookings LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE result public.bookings;
BEGIN
  IF auth.uid() IS NULL OR char_length(trim(p_transaction_id)) NOT BETWEEN 4 AND 120 OR p_method_id NOT IN ('easypaisa','jazzcash','bank') THEN
    RAISE EXCEPTION 'Valid payment details and sign-in are required' USING ERRCODE='22023';
  END IF;
  UPDATE public.bookings SET method_id=p_method_id,transaction_id=trim(p_transaction_id),payment_status='submitted'
  WHERE id=p_booking_id AND tenant_id=p_tenant_id AND customer_user_id=auth.uid() AND status='confirmed' AND slot_confirmed_at IS NOT NULL AND plan IN ('advance50','full') AND payment_status IN ('unpaid','submitted')
  RETURNING * INTO result;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment opens once the branch confirms your slot' USING ERRCODE='P0001'; END IF;
  RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.submit_booking_payment(uuid,uuid,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_booking_payment(uuid,uuid,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.cancel_booking_with_reason(p_booking_id uuid,p_tenant_id uuid,p_reason text,p_role text,p_options jsonb DEFAULT '[]'::jsonb,p_override_full_refund boolean DEFAULT false)
RETURNS public.bookings LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE b public.bookings; hours text; paid integer; refund integer; cutoff timestamp;
BEGIN
  IF char_length(trim(p_reason)) NOT BETWEEN 1 AND 1000 OR p_role NOT IN ('admin','staff','customer') THEN RAISE EXCEPTION 'Cancellation reason is required' USING ERRCODE='22023'; END IF;
  SELECT * INTO b FROM public.bookings WHERE id=p_booking_id AND tenant_id=p_tenant_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking not found' USING ERRCODE='P0002'; END IF;
  IF p_role='customer' AND b.customer_user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Booking owner access required' USING ERRCODE='42501'; END IF;
  IF b.status IN ('cancelled','completed') THEN RAISE EXCEPTION 'This booking can no longer be cancelled' USING ERRCODE='22023'; END IF;
  IF p_role<>'customer' AND NOT public.is_salon_admin(p_tenant_id) THEN RAISE EXCEPTION 'Salon administrator access required' USING ERRCODE='42501'; END IF;
  paid:=CASE WHEN b.payment_status='verified' THEN b.total_amount ELSE greatest(0,b.total_amount-b.amount_due) END;
  refund:=0;
  IF b.payment_status IN ('submitted','verified') THEN
    cutoff:=((b.booking_date::text||' '||b.slot)::timestamp);
    IF p_role IN ('admin','staff') OR p_override_full_refund OR cutoff-(now() AT TIME ZONE 'Asia/Karachi')>=interval '6 hours' THEN refund:=paid; ELSE refund:=floor(paid*0.5); END IF;
  END IF;
  UPDATE public.bookings SET status='cancelled',cancelled_by_role=p_role,cancelled_at=now(),cancellation_reason=trim(p_reason),alternate_options=coalesce(p_options,'[]'::jsonb),
    refund_amount=least(refund,total_amount),refund_status=CASE WHEN refund>0 THEN 'pending' WHEN payment_status IN ('locked','unpaid') THEN 'not_applicable' ELSE 'none' END,
    refund_reason=CASE WHEN refund>0 THEN trim(p_reason) ELSE NULL END,
    payment_status=CASE WHEN refund>0 THEN 'refund_pending' WHEN payment_status IN ('locked','unpaid') THEN 'no_refund_needed' ELSE payment_status END
  WHERE id=p_booking_id AND tenant_id=p_tenant_id RETURNING * INTO b;
  IF b.customer_user_id IS NOT NULL THEN
    INSERT INTO public.notifications(recipient_id,title,message,type,booking_id,tenant_id)
    VALUES(b.customer_user_id,'Booking cancelled',trim(p_reason),'booking_cancelled_with_options',b.id,p_tenant_id);
  END IF;
  RETURN b;
END; $$;
REVOKE ALL ON FUNCTION public.cancel_booking_with_reason(uuid,uuid,text,text,jsonb,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_booking_with_reason(uuid,uuid,text,text,jsonb,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.lock_new_booking_payment()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
  NEW.status:='pending'; NEW.slot_confirmed_at:=NULL; NEW.payment_status:='locked'; NEW.transaction_id:=NULL;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS bookings_lock_initial_payment ON public.bookings;
CREATE TRIGGER bookings_lock_initial_payment BEFORE INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.lock_new_booking_payment();

CREATE OR REPLACE FUNCTION public.guard_booking_payment_updates()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
  IF NEW.transaction_id IS DISTINCT FROM OLD.transaction_id OR NEW.payment_status IS DISTINCT FROM OLD.payment_status THEN
    IF NOT (OLD.slot_confirmed_at IS NULL AND OLD.status<>'confirmed' AND NEW.status='confirmed' AND NEW.slot_confirmed_at IS NOT NULL AND NEW.transaction_id IS NOT DISTINCT FROM OLD.transaction_id)
       AND NOT (NEW.status='cancelled' AND NEW.payment_status='no_refund_needed' AND NEW.transaction_id IS NOT DISTINCT FROM OLD.transaction_id)
       AND (OLD.slot_confirmed_at IS NULL OR OLD.status<>'confirmed') THEN
      RAISE EXCEPTION 'Payment opens once the branch confirms your slot' USING ERRCODE='P0001';
    END IF;
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS bookings_guard_payment_updates ON public.bookings;
CREATE TRIGGER bookings_guard_payment_updates BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.guard_booking_payment_updates();

CREATE TABLE IF NOT EXISTS public.booking_substitutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  booking_id uuid NOT NULL, substitution_type text NOT NULL CHECK (substitution_type IN ('product','staff')),
  original_label text NOT NULL CHECK (length(trim(original_label)) BETWEEN 1 AND 160),
  suggested_label text NOT NULL CHECK (length(trim(suggested_label)) BETWEEN 1 AND 160),
  price_delta integer NOT NULL DEFAULT 0, reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','declined')),
  created_by uuid NOT NULL REFERENCES auth.users(id), responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT booking_substitutions_booking_tenant_fkey FOREIGN KEY (tenant_id, booking_id) REFERENCES public.bookings(tenant_id,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS booking_substitutions_booking_idx ON public.booking_substitutions(tenant_id,booking_id,status);
ALTER TABLE public.booking_substitutions ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.booking_substitutions TO authenticated;
REVOKE UPDATE ON public.booking_substitutions FROM authenticated;
DROP POLICY IF EXISTS "Tenant members view substitutions" ON public.booking_substitutions;
CREATE POLICY "Tenant members view substitutions" ON public.booking_substitutions FOR SELECT TO authenticated
USING (public.is_salon_member(booking_substitutions.tenant_id) OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.id=booking_substitutions.booking_id AND b.tenant_id=booking_substitutions.tenant_id AND b.customer_user_id=auth.uid()));
DROP POLICY IF EXISTS "Branch admins propose substitutions" ON public.booking_substitutions;
CREATE POLICY "Branch admins propose substitutions" ON public.booking_substitutions FOR INSERT TO authenticated
WITH CHECK (public.is_salon_member(tenant_id) AND created_by=auth.uid());
DROP POLICY IF EXISTS "Customers respond to substitutions" ON public.booking_substitutions;
DROP TRIGGER IF EXISTS booking_substitutions_touch_updated_at ON public.booking_substitutions;
CREATE TRIGGER booking_substitutions_touch_updated_at BEFORE UPDATE ON public.booking_substitutions FOR EACH ROW EXECUTE FUNCTION public.touch_saas_updated_at();

CREATE OR REPLACE FUNCTION public.notify_booking_substitution()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE b public.bookings;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id=NEW.booking_id AND tenant_id=NEW.tenant_id;
  IF b.customer_user_id IS NOT NULL THEN
    INSERT INTO public.notifications(recipient_id,title,message,type,booking_id,tenant_id)
    VALUES(b.customer_user_id,'Booking option needs your approval',format('%s can be replaced with %s.',NEW.original_label,NEW.suggested_label),'substitution_request',b.id,NEW.tenant_id);
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS booking_substitutions_notify_customer ON public.booking_substitutions;
CREATE TRIGGER booking_substitutions_notify_customer AFTER INSERT ON public.booking_substitutions FOR EACH ROW EXECUTE FUNCTION public.notify_booking_substitution();

CREATE TABLE IF NOT EXISTS public.price_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('service','bridal_package')),
  service_id text, package_id uuid, old_amount integer NOT NULL CHECK (old_amount >= 0), new_amount integer NOT NULL CHECK (new_amount >= 0),
  effective_at timestamptz NOT NULL, notified_at timestamptz, created_by uuid NOT NULL REFERENCES auth.users(id), created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT price_revisions_target_check CHECK ((target_type='service' AND service_id IS NOT NULL AND package_id IS NULL) OR (target_type='bridal_package' AND package_id IS NOT NULL AND service_id IS NULL)),
  CONSTRAINT price_revisions_service_tenant_fkey FOREIGN KEY (tenant_id,service_id) REFERENCES public.services(tenant_id,id) ON DELETE CASCADE,
  CONSTRAINT price_revisions_package_tenant_fkey FOREIGN KEY (tenant_id,package_id) REFERENCES public.bridal_packages(tenant_id,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS price_revisions_due_idx ON public.price_revisions(tenant_id,effective_at);
ALTER TABLE public.price_revisions ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.price_revisions TO authenticated;
DROP POLICY IF EXISTS "Tenant admins manage price revisions" ON public.price_revisions;
CREATE POLICY "Tenant admins manage price revisions" ON public.price_revisions FOR ALL TO authenticated USING (public.is_salon_admin(tenant_id)) WITH CHECK (public.is_salon_admin(tenant_id));

CREATE TABLE IF NOT EXISTS public.retail_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160), category text NOT NULL DEFAULT '', price integer NOT NULL CHECK (price >= 0),
  is_active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(tenant_id,id)
);
CREATE TABLE IF NOT EXISTS public.branch_product_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  branch_id text NOT NULL, product_id uuid NOT NULL, batch_no text NOT NULL, mfg_date date NOT NULL, expiry_date date NOT NULL CHECK(expiry_date>=mfg_date),
  stock_qty integer NOT NULL DEFAULT 0 CHECK(stock_qty>=0), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT branch_product_batches_branch_tenant_fkey FOREIGN KEY(tenant_id,branch_id) REFERENCES public.branches(tenant_id,id) ON DELETE CASCADE,
  CONSTRAINT branch_product_batches_product_tenant_fkey FOREIGN KEY(tenant_id,product_id) REFERENCES public.retail_products(tenant_id,id) ON DELETE CASCADE,
  UNIQUE(tenant_id,branch_id,product_id,batch_no)
);
CREATE TABLE IF NOT EXISTS public.product_wishlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, branch_id text NOT NULL, product_id uuid NOT NULL, notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(), CONSTRAINT product_wishlist_branch_tenant_fkey FOREIGN KEY(tenant_id,branch_id) REFERENCES public.branches(tenant_id,id) ON DELETE CASCADE,
  CONSTRAINT product_wishlist_product_tenant_fkey FOREIGN KEY(tenant_id,product_id) REFERENCES public.retail_products(tenant_id,id) ON DELETE CASCADE,
  UNIQUE(tenant_id,user_id,branch_id,product_id)
);
ALTER TABLE public.retail_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branch_product_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_wishlist ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.retail_products,public.branch_product_batches TO anon,authenticated;
GRANT ALL ON public.retail_products,public.branch_product_batches TO authenticated;
GRANT SELECT,INSERT,DELETE ON public.product_wishlist TO authenticated;
DROP POLICY IF EXISTS "Public view active retail stock" ON public.retail_products;
CREATE POLICY "Public view active retail stock" ON public.retail_products FOR SELECT TO anon,authenticated USING(is_active);
DROP POLICY IF EXISTS "Salon admins manage retail products" ON public.retail_products;
CREATE POLICY "Salon admins manage retail products" ON public.retail_products FOR ALL TO authenticated USING(public.is_salon_admin(tenant_id)) WITH CHECK(public.is_salon_admin(tenant_id));
DROP POLICY IF EXISTS "Public view branch retail stock" ON public.branch_product_batches;
CREATE POLICY "Public view branch retail stock" ON public.branch_product_batches FOR SELECT TO anon,authenticated USING(expiry_date >= (now() AT TIME ZONE 'Asia/Karachi')::date AND EXISTS(SELECT 1 FROM public.retail_products p WHERE p.tenant_id=branch_product_batches.tenant_id AND p.id=branch_product_batches.product_id AND p.is_active));
DROP POLICY IF EXISTS "Salon admins manage branch retail stock" ON public.branch_product_batches;
CREATE POLICY "Salon admins manage branch retail stock" ON public.branch_product_batches FOR ALL TO authenticated USING(public.is_salon_admin(tenant_id)) WITH CHECK(public.is_salon_admin(tenant_id));
DROP POLICY IF EXISTS "Customers manage own product wishlist" ON public.product_wishlist;
CREATE POLICY "Customers manage own product wishlist" ON public.product_wishlist FOR ALL TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());

CREATE OR REPLACE FUNCTION public.respond_booking_substitution(p_id uuid,p_approve boolean)
RETURNS public.booking_substitutions LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE result public.booking_substitutions;
BEGIN
  UPDATE public.booking_substitutions s SET status=CASE WHEN p_approve THEN 'approved' ELSE 'declined' END, responded_at=now(),updated_at=now()
  WHERE s.id=p_id AND s.status='pending' AND EXISTS(SELECT 1 FROM public.bookings b WHERE b.id=s.booking_id AND b.tenant_id=s.tenant_id AND b.customer_user_id=auth.uid())
  RETURNING s.* INTO result;
  IF NOT FOUND THEN RAISE EXCEPTION 'Substitution was already answered or is unavailable' USING ERRCODE='P0002'; END IF;
  RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.respond_booking_substitution(uuid,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.respond_booking_substitution(uuid,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.notify_processed_refund()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
  IF OLD.refund_status='pending' AND NEW.refund_status='processed' AND NEW.customer_user_id IS NOT NULL THEN
    INSERT INTO public.notifications(recipient_id,title,message,type,booking_id,tenant_id)
    VALUES(NEW.customer_user_id,'Refund processed',format('Rs. %s refund for booking %s was processed. Reference: %s',NEW.refund_amount,NEW.reference,NEW.refund_reference),'refund_processed',NEW.id,NEW.tenant_id);
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS bookings_notify_processed_refund ON public.bookings;
CREATE TRIGGER bookings_notify_processed_refund AFTER UPDATE OF refund_status ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.notify_processed_refund();

-- Customer-facing stock can be listed publicly; waitlist mutations remain auth scoped.
CREATE OR REPLACE FUNCTION public.set_product_wishlist(p_tenant_id uuid,p_branch_id text,p_product_id uuid,p_want boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
  IF p_want THEN
    INSERT INTO public.product_wishlist(tenant_id,user_id,branch_id,product_id) VALUES(p_tenant_id,auth.uid(),p_branch_id,p_product_id) ON CONFLICT(tenant_id,user_id,branch_id,product_id) DO UPDATE SET notified_at=NULL;
  ELSE
    DELETE FROM public.product_wishlist WHERE tenant_id=p_tenant_id AND user_id=auth.uid() AND branch_id=p_branch_id AND product_id=p_product_id;
  END IF;
  RETURN p_want;
END; $$;
REVOKE ALL ON FUNCTION public.set_product_wishlist(uuid,text,uuid,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_product_wishlist(uuid,text,uuid,boolean) TO authenticated;

-- RLS on notifications is already tenant-scoped by the SaaS migration. Customer
-- recipients remain scoped to their own auth user through the existing policy.
CREATE INDEX IF NOT EXISTS bookings_tenant_customer_created_idx ON public.bookings(tenant_id,customer_user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS bookings_tenant_refund_status_idx ON public.bookings(tenant_id,refund_status) WHERE refund_status IN ('pending','processed');

DROP FUNCTION IF EXISTS public.get_tenant_salon_bookings(uuid);
CREATE FUNCTION public.get_tenant_salon_bookings(p_tenant_id uuid)
RETURNS TABLE(id uuid,reference text,service_id text,service_name text,booking_date date,slot text,plan text,method_id text,method_name text,transaction_id text,amount_due integer,total_amount integer,status public.booking_status,branch_name text,branch_address text,created_at timestamptz,slot_confirmed_at timestamptz,payment_status text,proof_image_url text,proof_captured_at timestamptz,cancelled_at timestamptz,cancellation_reason text,alternate_options jsonb,refund_amount integer,refund_status text,refund_reason text,refund_reference text,refunded_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
  SELECT b.id,b.reference,b.service_id,b.service_name,b.booking_date,b.slot,b.plan,b.method_id,b.method_name,b.transaction_id,b.amount_due,b.total_amount,b.status,b.branch_name,b.branch_address,b.created_at,b.slot_confirmed_at,b.payment_status,b.proof_image_url,b.proof_captured_at,b.cancelled_at,b.cancellation_reason,b.alternate_options,b.refund_amount,b.refund_status,b.refund_reason,b.refund_reference,b.refunded_at
  FROM public.bookings b WHERE b.tenant_id=p_tenant_id AND b.customer_user_id=auth.uid() ORDER BY b.booking_date DESC LIMIT 100;
$$;
REVOKE ALL ON FUNCTION public.get_tenant_salon_bookings(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_tenant_salon_bookings(uuid) TO authenticated;

ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
UPDATE public.customers c SET user_id=u.id FROM auth.users u
WHERE c.user_id IS NULL AND c.phone<>'' AND (u.phone=c.phone OR right(regexp_replace(u.phone,'\D','','g'),10)=right(regexp_replace(c.phone,'\D','','g'),10));

CREATE OR REPLACE FUNCTION public.notify_restock_wishlist()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
  IF NEW.stock_qty>0 AND (TG_OP='INSERT' OR OLD.stock_qty=0) THEN
    INSERT INTO public.notifications(recipient_id,title,message,type,tenant_id)
    SELECT DISTINCT w.user_id,'Product restocked',format('%s is back in stock at %s (batch %s).',p.name,b.name,NEW.batch_no),'restock_alert',NEW.tenant_id
    FROM public.product_wishlist w JOIN public.retail_products p ON p.id=w.product_id AND p.tenant_id=w.tenant_id
    JOIN public.branches b ON b.id=w.branch_id AND b.tenant_id=w.tenant_id
    WHERE w.tenant_id=NEW.tenant_id AND w.branch_id=NEW.branch_id AND w.product_id=NEW.product_id AND w.notified_at IS NULL;
    UPDATE public.product_wishlist SET notified_at=now() WHERE tenant_id=NEW.tenant_id AND branch_id=NEW.branch_id AND product_id=NEW.product_id AND notified_at IS NULL;
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS branch_product_batches_notify_restock ON public.branch_product_batches;
CREATE TRIGGER branch_product_batches_notify_restock AFTER INSERT OR UPDATE OF stock_qty ON public.branch_product_batches FOR EACH ROW EXECUTE FUNCTION public.notify_restock_wishlist();

CREATE OR REPLACE FUNCTION public.notify_price_revision()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE item_name text;
BEGIN
  IF NEW.target_type='service' THEN
    SELECT name INTO item_name FROM public.services WHERE tenant_id=NEW.tenant_id AND id=NEW.service_id;
    INSERT INTO public.notifications(recipient_id,title,message,type,tenant_id)
    SELECT DISTINCT f.user_id,'Service price update scheduled',format('%s price updates on %s. Book now at the current rate.',item_name,to_char(NEW.effective_at AT TIME ZONE 'Asia/Karachi','DD Mon YYYY HH12:MI AM')),'price_revision',NEW.tenant_id
    FROM public.service_favorites f
    WHERE f.tenant_id=NEW.tenant_id AND f.service_id=NEW.service_id;
  ELSE
    SELECT title INTO item_name FROM public.bridal_packages WHERE tenant_id=NEW.tenant_id AND id=NEW.package_id;
    INSERT INTO public.notifications(recipient_id,title,message,type,tenant_id)
    SELECT DISTINCT b.customer_user_id,'Package price update scheduled',format('%s price updates on %s. Book now at the current rate.',item_name,to_char(NEW.effective_at AT TIME ZONE 'Asia/Karachi','DD Mon YYYY HH12:MI AM')),'price_revision',NEW.tenant_id
    FROM public.bookings b
    WHERE b.tenant_id=NEW.tenant_id AND b.service_id=NEW.package_id::text AND b.customer_user_id IS NOT NULL;
  END IF;
  NEW.notified_at:=now();
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS price_revisions_notify_customers ON public.price_revisions;
CREATE TRIGGER price_revisions_notify_customers BEFORE INSERT ON public.price_revisions FOR EACH ROW EXECUTE FUNCTION public.notify_price_revision();

CREATE INDEX IF NOT EXISTS notifications_tenant_type_created_idx ON public.notifications(tenant_id,type,created_at DESC);

CREATE OR REPLACE FUNCTION public.apply_due_price_revisions(p_tenant_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE revision public.price_revisions; applied integer:=0;
BEGIN
  IF NOT public.is_salon_admin(p_tenant_id) THEN RAISE EXCEPTION 'Salon administrator access required' USING ERRCODE='42501'; END IF;
  FOR revision IN SELECT * FROM public.price_revisions WHERE tenant_id=p_tenant_id AND effective_at<=now() ORDER BY effective_at FOR UPDATE LOOP
    IF revision.target_type='service' THEN
      UPDATE public.services SET amount=revision.new_amount,price='Rs. '||revision.new_amount::text WHERE tenant_id=p_tenant_id AND id=revision.service_id;
    ELSE
      UPDATE public.bridal_packages SET price=revision.new_amount WHERE tenant_id=p_tenant_id AND id=revision.package_id;
    END IF;
    applied:=applied+1;
  END LOOP;
  RETURN applied;
END; $$;
CREATE OR REPLACE FUNCTION public.get_upcoming_price_revisions(p_tenant_id uuid)
RETURNS TABLE(target_type text,service_id text,package_id uuid,old_amount integer,new_amount integer,effective_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
  SELECT r.target_type,r.service_id,r.package_id,r.old_amount,r.new_amount,r.effective_at FROM public.price_revisions r
  WHERE r.tenant_id=p_tenant_id AND r.effective_at>now() ORDER BY r.effective_at;
$$;
REVOKE ALL ON FUNCTION public.apply_due_price_revisions(uuid),public.get_upcoming_price_revisions(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.apply_due_price_revisions(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_upcoming_price_revisions(uuid) TO anon,authenticated;

DROP TRIGGER IF EXISTS retail_products_touch_updated_at ON public.retail_products;
CREATE TRIGGER retail_products_touch_updated_at BEFORE UPDATE ON public.retail_products FOR EACH ROW EXECUTE FUNCTION public.touch_saas_updated_at();
DROP TRIGGER IF EXISTS branch_product_batches_touch_updated_at ON public.branch_product_batches;
CREATE TRIGGER branch_product_batches_touch_updated_at BEFORE UPDATE ON public.branch_product_batches FOR EACH ROW EXECUTE FUNCTION public.touch_saas_updated_at();

