-- Time-bounded offers and milestone rewards. Expiry is enforced in reads and
-- claims by comparing timestamps; no scheduled cleanup job is required.
CREATE TABLE IF NOT EXISTS public.loyalty_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 120),
  description text NOT NULL DEFAULT '',
  gift text NOT NULL CHECK (length(trim(gift)) BETWEEN 1 AND 240),
  min_visits integer NOT NULL DEFAULT 10 CHECK (min_visits >= 10),
  starts_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id,id),
  CHECK (expires_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.loyalty_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  milestone_visits integer NOT NULL CHECK (milestone_visits >= 10),
  offer_id uuid,
  reward_title text NOT NULL,
  gift text NOT NULL,
  expires_at timestamptz,
  redeemed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id,user_id,milestone_visits),
  CONSTRAINT loyalty_rewards_offer_tenant_fkey FOREIGN KEY (tenant_id,offer_id) REFERENCES public.loyalty_offers(tenant_id,id) ON DELETE RESTRICT
);

ALTER TABLE public.loyalty_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_rewards ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.loyalty_offers TO anon,authenticated;
GRANT INSERT,UPDATE ON public.loyalty_offers TO authenticated;
GRANT SELECT,UPDATE ON public.loyalty_rewards TO authenticated;
DROP POLICY IF EXISTS "Customers see current tenant offers" ON public.loyalty_offers;
CREATE POLICY "Customers see current tenant offers" ON public.loyalty_offers FOR SELECT TO anon,authenticated
  USING (is_active AND starts_at <= now() AND expires_at > now());
DROP POLICY IF EXISTS "Salon admins manage loyalty offers" ON public.loyalty_offers;
CREATE POLICY "Salon admins manage loyalty offers" ON public.loyalty_offers FOR ALL TO authenticated
  USING (public.is_salon_admin(tenant_id)) WITH CHECK (public.is_salon_admin(tenant_id));
DROP POLICY IF EXISTS "Customers see own loyalty rewards" ON public.loyalty_rewards;
CREATE POLICY "Customers see own loyalty rewards" ON public.loyalty_rewards FOR SELECT TO authenticated USING (user_id=auth.uid());
DROP POLICY IF EXISTS "Salon admins manage loyalty reward redemption" ON public.loyalty_rewards;
CREATE POLICY "Salon admins manage loyalty reward redemption" ON public.loyalty_rewards FOR ALL TO authenticated USING (public.is_salon_admin(tenant_id)) WITH CHECK (public.is_salon_admin(tenant_id));

CREATE OR REPLACE FUNCTION public.issue_customer_loyalty_reward()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE visit_count integer; chosen public.loyalty_offers; reward_row public.loyalty_rewards;
BEGIN
  IF NEW.status='completed' AND OLD.status IS DISTINCT FROM 'completed' AND NEW.customer_user_id IS NOT NULL THEN
    SELECT count(*) INTO visit_count FROM public.bookings
      WHERE tenant_id=NEW.tenant_id AND customer_user_id=NEW.customer_user_id AND status='completed';
    IF visit_count >= 10 AND visit_count % 10 = 0 THEN
      SELECT * INTO chosen FROM public.loyalty_offers
        WHERE tenant_id=NEW.tenant_id AND is_active AND starts_at<=now() AND expires_at>now() AND min_visits<=visit_count
        ORDER BY min_visits DESC,created_at DESC LIMIT 1;
      INSERT INTO public.loyalty_rewards(tenant_id,user_id,milestone_visits,offer_id,reward_title,gift,expires_at)
        VALUES(NEW.tenant_id,NEW.customer_user_id,visit_count,chosen.id,
          coalesce(chosen.title,'Regular customer gift'),coalesce(chosen.gift,'A complimentary salon gift'),chosen.expires_at)
        ON CONFLICT (tenant_id,user_id,milestone_visits) DO NOTHING RETURNING * INTO reward_row;
      IF FOUND THEN
        INSERT INTO public.notifications(recipient_id,title,message,type,booking_id,tenant_id)
          VALUES(NEW.customer_user_id,'You unlocked a salon reward',format('%s: %s',reward_row.reward_title,reward_row.gift),'loyalty_reward',NEW.id,NEW.tenant_id);
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS bookings_issue_loyalty_reward ON public.bookings;
CREATE TRIGGER bookings_issue_loyalty_reward AFTER UPDATE OF status ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.issue_customer_loyalty_reward();

CREATE OR REPLACE FUNCTION public.ensure_customer_loyalty_rewards(p_tenant_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE visit_count integer; milestone integer; chosen public.loyalty_offers; reward_row public.loyalty_rewards;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
  SELECT count(*) INTO visit_count FROM public.bookings WHERE tenant_id=p_tenant_id AND customer_user_id=auth.uid() AND status='completed';
  IF visit_count<10 THEN RETURN; END IF;
  FOR milestone IN SELECT generate_series(10,(visit_count/10)*10,10) LOOP
    SELECT * INTO chosen FROM public.loyalty_offers WHERE tenant_id=p_tenant_id AND is_active AND starts_at<=now() AND expires_at>now() AND min_visits<=milestone ORDER BY min_visits DESC,created_at DESC LIMIT 1;
    INSERT INTO public.loyalty_rewards(tenant_id,user_id,milestone_visits,offer_id,reward_title,gift,expires_at)
      VALUES(p_tenant_id,auth.uid(),milestone,chosen.id,coalesce(chosen.title,'Regular customer gift'),coalesce(chosen.gift,'A complimentary salon gift'),chosen.expires_at)
      ON CONFLICT (tenant_id,user_id,milestone_visits) DO NOTHING RETURNING * INTO reward_row;
    IF FOUND THEN INSERT INTO public.notifications(recipient_id,title,message,type,tenant_id)
      VALUES(auth.uid(),'You unlocked a salon reward',format('%s: %s',reward_row.reward_title,reward_row.gift),'loyalty_reward',p_tenant_id); END IF;
  END LOOP;
END; $$;
REVOKE ALL ON FUNCTION public.ensure_customer_loyalty_rewards(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ensure_customer_loyalty_rewards(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.touch_loyalty_offer_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN NEW.updated_at=now(); RETURN NEW; END; $$;
DROP TRIGGER IF EXISTS loyalty_offers_touch_updated_at ON public.loyalty_offers;
CREATE TRIGGER loyalty_offers_touch_updated_at BEFORE UPDATE ON public.loyalty_offers
  FOR EACH ROW EXECUTE FUNCTION public.touch_loyalty_offer_updated_at();

CREATE TABLE IF NOT EXISTS public.branch_closures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  branch_id text NOT NULL,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 1 AND 1000),
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_on >= starts_on),
  CONSTRAINT branch_closures_branch_tenant_fkey FOREIGN KEY (tenant_id,branch_id) REFERENCES public.branches(tenant_id,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS branch_closures_lookup_idx ON public.branch_closures(tenant_id,branch_id,starts_on,ends_on) WHERE is_active;
ALTER TABLE public.branch_closures ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.branch_closures TO anon,authenticated;
GRANT INSERT,UPDATE ON public.branch_closures TO authenticated;
DROP POLICY IF EXISTS "Public can see active branch closures" ON public.branch_closures;
CREATE POLICY "Public can see active branch closures" ON public.branch_closures FOR SELECT TO anon,authenticated USING(is_active AND ends_on >= (now() AT TIME ZONE 'Asia/Karachi')::date);
DROP POLICY IF EXISTS "Salon admins manage branch closures" ON public.branch_closures;
CREATE POLICY "Salon admins manage branch closures" ON public.branch_closures FOR ALL TO authenticated USING(public.is_salon_admin(tenant_id)) WITH CHECK(public.is_salon_admin(tenant_id));

CREATE OR REPLACE FUNCTION public.block_bookings_during_branch_closure()
RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
  IF EXISTS(SELECT 1 FROM public.branch_closures c WHERE c.tenant_id=NEW.tenant_id AND c.branch_id=NEW.branch_id AND c.is_active AND c.ends_on >= (now() AT TIME ZONE 'Asia/Karachi')::date AND NEW.booking_date BETWEEN c.starts_on AND c.ends_on) THEN
    RAISE EXCEPTION 'This branch is temporarily closed for the selected date. Choose a nearby branch or another day.' USING ERRCODE='P0001';
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS bookings_block_branch_closure ON public.bookings;
CREATE TRIGGER bookings_block_branch_closure BEFORE INSERT OR UPDATE OF branch_id,booking_date ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.block_bookings_during_branch_closure();
