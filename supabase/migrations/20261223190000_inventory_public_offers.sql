-- Tenant inventory audit trail, managed categories, reorder thresholds, and
-- public time-window offers independent from loyalty milestones.
CREATE TABLE IF NOT EXISTS public.retail_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 80),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id,id), UNIQUE(tenant_id,name)
);
INSERT INTO public.retail_categories(tenant_id,name)
SELECT t.id,c.name FROM public.salon_tenants t
CROSS JOIN (VALUES('Hair Care'),('Skin Care'),('Makeup'),('Nail Care'),('Tools & Equipment'),('Bridal'),('Other')) AS c(name)
ON CONFLICT(tenant_id,name) DO NOTHING;
ALTER TABLE public.retail_products ADD COLUMN IF NOT EXISTS category_id uuid;
DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.retail_products'::regclass AND conname='retail_products_category_tenant_fkey') THEN
    ALTER TABLE public.retail_products ADD CONSTRAINT retail_products_category_tenant_fkey
      FOREIGN KEY(tenant_id,category_id) REFERENCES public.retail_categories(tenant_id,id) ON DELETE RESTRICT;
  END IF;
END $$;
ALTER TABLE public.branch_product_batches ADD COLUMN IF NOT EXISTS reorder_level integer NOT NULL DEFAULT 2 CHECK(reorder_level>=0);

CREATE TABLE IF NOT EXISTS public.retail_stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  branch_id text NOT NULL, product_id uuid NOT NULL, batch_id uuid,
  movement_type text NOT NULL CHECK(movement_type IN ('purchase','restock','adjustment','sale','writeoff')),
  quantity integer NOT NULL CHECK(quantity>0), direction smallint NOT NULL DEFAULT 1 CHECK(direction IN (-1,1)), unit_cost integer NOT NULL DEFAULT 0 CHECK(unit_cost>=0),
  supplier text NOT NULL DEFAULT '', reference text NOT NULL DEFAULT '', notes text NOT NULL DEFAULT '',
  movement_date date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Karachi')::date,
  created_by uuid REFERENCES auth.users(id), created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT retail_stock_movements_branch_fkey FOREIGN KEY(tenant_id,branch_id) REFERENCES public.branches(tenant_id,id) ON DELETE CASCADE,
  CONSTRAINT retail_stock_movements_product_fkey FOREIGN KEY(tenant_id,product_id) REFERENCES public.retail_products(tenant_id,id) ON DELETE CASCADE,
  CONSTRAINT retail_stock_movements_batch_fkey FOREIGN KEY(batch_id) REFERENCES public.branch_product_batches(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS retail_stock_movements_month_idx ON public.retail_stock_movements(tenant_id,movement_date DESC);
ALTER TABLE public.retail_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retail_stock_movements ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.retail_categories TO anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.retail_categories TO authenticated;
GRANT SELECT ON public.retail_stock_movements TO authenticated;
GRANT INSERT ON public.retail_stock_movements TO authenticated;
DROP POLICY IF EXISTS "Public view retail categories" ON public.retail_categories;
CREATE POLICY "Public view retail categories" ON public.retail_categories FOR SELECT TO anon,authenticated USING(is_active);
DROP POLICY IF EXISTS "Salon admins manage retail categories" ON public.retail_categories;
CREATE POLICY "Salon admins manage retail categories" ON public.retail_categories FOR ALL TO authenticated USING(public.is_salon_admin(tenant_id)) WITH CHECK(public.is_salon_admin(tenant_id));
DROP POLICY IF EXISTS "Salon admins view stock movements" ON public.retail_stock_movements;
CREATE POLICY "Salon admins view stock movements" ON public.retail_stock_movements FOR SELECT TO authenticated USING(public.is_salon_admin(tenant_id));
DROP POLICY IF EXISTS "Salon admins add stock movements" ON public.retail_stock_movements;
CREATE POLICY "Salon admins add stock movements" ON public.retail_stock_movements FOR INSERT TO authenticated WITH CHECK(public.is_salon_admin(tenant_id));

CREATE OR REPLACE FUNCTION public.record_retail_purchase(
  p_tenant_id uuid,p_branch_id text,p_product_id uuid,p_batch_no text,p_mfg_date date,p_expiry_date date,
  p_stock_qty integer,p_reorder_level integer,p_unit_cost integer,p_supplier text,p_notes text
) RETURNS public.branch_product_batches LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE batch_row public.branch_product_batches;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_salon_admin(p_tenant_id) THEN RAISE EXCEPTION 'Salon administrator access required' USING ERRCODE='42501'; END IF;
  IF p_stock_qty<1 OR p_reorder_level<0 OR p_unit_cost<0 OR p_expiry_date<p_mfg_date THEN RAISE EXCEPTION 'Invalid purchase details' USING ERRCODE='22023'; END IF;
  INSERT INTO public.branch_product_batches(tenant_id,branch_id,product_id,batch_no,mfg_date,expiry_date,stock_qty,reorder_level)
    VALUES(p_tenant_id,p_branch_id,p_product_id,p_batch_no,p_mfg_date,p_expiry_date,p_stock_qty,p_reorder_level)
    RETURNING * INTO batch_row;
  INSERT INTO public.retail_stock_movements(tenant_id,branch_id,product_id,batch_id,movement_type,quantity,unit_cost,supplier,notes,created_by)
    VALUES(p_tenant_id,p_branch_id,p_product_id,batch_row.id,'purchase',p_stock_qty,p_unit_cost,coalesce(p_supplier,''),coalesce(p_notes,''),auth.uid());
  RETURN batch_row;
END; $$;
CREATE OR REPLACE FUNCTION public.adjust_retail_batch_stock(
  p_tenant_id uuid,p_batch_id uuid,p_stock_qty integer,p_reorder_level integer
) RETURNS public.branch_product_batches LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE batch_row public.branch_product_batches; old_qty integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_salon_admin(p_tenant_id) THEN RAISE EXCEPTION 'Salon administrator access required' USING ERRCODE='42501'; END IF;
  IF p_stock_qty<0 OR p_reorder_level<0 THEN RAISE EXCEPTION 'Invalid stock quantity or alert level' USING ERRCODE='22023'; END IF;
  SELECT * INTO batch_row FROM public.branch_product_batches WHERE tenant_id=p_tenant_id AND id=p_batch_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product batch not found' USING ERRCODE='P0002'; END IF;
  old_qty:=batch_row.stock_qty;
  UPDATE public.branch_product_batches SET stock_qty=p_stock_qty,reorder_level=coalesce(p_reorder_level,batch_row.reorder_level) WHERE id=p_batch_id RETURNING * INTO batch_row;
  IF old_qty<>p_stock_qty THEN
    INSERT INTO public.retail_stock_movements(tenant_id,branch_id,product_id,batch_id,movement_type,quantity,direction,notes,created_by)
      VALUES(p_tenant_id,batch_row.branch_id,batch_row.product_id,batch_row.id,'adjustment',abs(p_stock_qty-old_qty),CASE WHEN p_stock_qty>old_qty THEN 1 ELSE -1 END,'Manual admin stock adjustment',auth.uid());
  END IF;
  RETURN batch_row;
END; $$;
REVOKE ALL ON FUNCTION public.record_retail_purchase(uuid,text,uuid,text,date,date,integer,integer,integer,text,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.adjust_retail_batch_stock(uuid,uuid,integer,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_retail_purchase(uuid,text,uuid,text,date,date,integer,integer,integer,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.adjust_retail_batch_stock(uuid,uuid,integer,integer) TO authenticated;

-- Existing timed offers are now public to every customer during their window;
-- loyalty rewards remain separate and continue to use visit milestones.
ALTER TABLE public.loyalty_offers DROP CONSTRAINT IF EXISTS loyalty_offers_min_visits_check;
ALTER TABLE public.loyalty_offers ALTER COLUMN min_visits SET DEFAULT 0;
UPDATE public.loyalty_offers SET min_visits=0 WHERE min_visits<>0;
DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.loyalty_offers'::regclass AND conname='loyalty_offers_min_visits_check') THEN
    ALTER TABLE public.loyalty_offers ADD CONSTRAINT loyalty_offers_min_visits_check CHECK(min_visits>=0);
  END IF;
END $$;
CREATE OR REPLACE FUNCTION public.issue_customer_loyalty_reward()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE visit_count integer; reward_row public.loyalty_rewards;
BEGIN
  IF NEW.status='completed' AND OLD.status IS DISTINCT FROM 'completed' AND NEW.customer_user_id IS NOT NULL THEN
    SELECT count(*) INTO visit_count FROM public.bookings WHERE tenant_id=NEW.tenant_id AND customer_user_id=NEW.customer_user_id AND status='completed';
    IF visit_count>=10 AND visit_count%10=0 THEN
      INSERT INTO public.loyalty_rewards(tenant_id,user_id,milestone_visits,reward_title,gift)
      VALUES(NEW.tenant_id,NEW.customer_user_id,visit_count,'Regular customer gift','A complimentary salon gift')
      ON CONFLICT(tenant_id,user_id,milestone_visits) DO NOTHING RETURNING * INTO reward_row;
      IF FOUND THEN INSERT INTO public.notifications(recipient_id,title,message,type,booking_id,tenant_id)
        VALUES(NEW.customer_user_id,'You unlocked a salon reward',format('%s: %s',reward_row.reward_title,reward_row.gift),'loyalty_reward',NEW.id,NEW.tenant_id); END IF;
    END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE OR REPLACE FUNCTION public.ensure_customer_loyalty_rewards(p_tenant_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE visit_count integer; milestone integer; reward_row public.loyalty_rewards;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
  SELECT count(*) INTO visit_count FROM public.bookings WHERE tenant_id=p_tenant_id AND customer_user_id=auth.uid() AND status='completed';
  IF visit_count<10 THEN RETURN; END IF;
  FOR milestone IN SELECT generate_series(10,(visit_count/10)*10,10) LOOP
    INSERT INTO public.loyalty_rewards(tenant_id,user_id,milestone_visits,reward_title,gift)
      VALUES(p_tenant_id,auth.uid(),milestone,'Regular customer gift','A complimentary salon gift')
      ON CONFLICT(tenant_id,user_id,milestone_visits) DO NOTHING RETURNING * INTO reward_row;
    IF FOUND THEN INSERT INTO public.notifications(recipient_id,title,message,type,tenant_id)
      VALUES(auth.uid(),'You unlocked a salon reward',format('%s: %s',reward_row.reward_title,reward_row.gift),'loyalty_reward',p_tenant_id); END IF;
  END LOOP;
END; $$;
