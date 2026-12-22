-- Multi-tenant foundation for a hosted salon SaaS.
-- The existing Lush Beauty Salon data is retained as the first tenant.

CREATE TABLE IF NOT EXISTS public.salon_tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug = lower(slug) AND slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 160),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'closed')),
  owner_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.salon_memberships (
  tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'staff')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'invited', 'disabled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, user_id)
);
CREATE INDEX IF NOT EXISTS salon_memberships_user_idx ON public.salon_memberships(user_id, status);

CREATE TABLE IF NOT EXISTS public.salon_plans (
  code text PRIMARY KEY,
  name text NOT NULL,
  monthly_price integer CHECK (monthly_price >= 0),
  branch_limit integer NOT NULL CHECK (branch_limit > 0),
  staff_limit integer NOT NULL CHECK (staff_limit > 0),
  features jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_public boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0
);
INSERT INTO public.salon_plans (code, name, monthly_price, branch_limit, staff_limit, features, is_public, sort_order)
VALUES
  ('starter', 'Starter', NULL, 1, 3, '{"bookings":true,"catalog":true,"reports":false}', true, 1),
  ('growth', 'Growth', NULL, 5, 15, '{"bookings":true,"catalog":true,"reports":true}', true, 2),
  ('legacy', 'Legacy', NULL, 50, 200, '{"bookings":true,"catalog":true,"reports":true}', false, 99)
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.salon_subscriptions (
  tenant_id uuid PRIMARY KEY REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  plan_code text NOT NULL REFERENCES public.salon_plans(code),
  status text NOT NULL CHECK (status IN ('trialing', 'active', 'past_due', 'paused', 'cancelled', 'grandfathered')),
  trial_ends_at timestamptz,
  current_period_ends_at timestamptz,
  provider text,
  provider_customer_id text,
  provider_subscription_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.salon_tenant_settings (
  tenant_id uuid PRIMARY KEY REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.get_public_salon_settings(p_slug text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT jsonb_strip_nulls(jsonb_build_object(
    'name', s.settings -> 'name',
    'logo_url', s.settings -> 'logo_url',
    'social', s.settings -> 'social',
    'staff', s.settings -> 'staff',
    'bookingSlots', s.settings -> 'bookingSlots',
    'tour', s.settings -> 'tour'
  ))
  FROM public.salon_tenants t
  JOIN public.salon_tenant_settings s ON s.tenant_id = t.id
  WHERE t.slug = lower(p_slug) AND t.status = 'active'
$$;

-- Existing salon becomes tenant 1; IDs are stable across repeated migration runs.
INSERT INTO public.salon_tenants (id, slug, name, status, owner_user_id)
VALUES (
  '11111111-1111-4111-8111-111111111111',
  'lush-beauty-salon',
  'Lush Beauty Salon',
  'active',
  (SELECT user_id FROM public.user_roles WHERE role::text = 'admin' ORDER BY created_at LIMIT 1)
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.salon_memberships (tenant_id, user_id, role, status)
SELECT t.id, r.user_id, 'owner', 'active'
FROM public.salon_tenants t
JOIN public.user_roles r ON r.role::text = 'admin'
WHERE t.slug = 'lush-beauty-salon'
ON CONFLICT (tenant_id, user_id) DO NOTHING;

INSERT INTO public.salon_subscriptions (tenant_id, plan_code, status)
SELECT id, 'legacy', 'grandfathered'
FROM public.salon_tenants WHERE slug = 'lush-beauty-salon'
ON CONFLICT (tenant_id) DO NOTHING;

-- Add tenant ownership and backfill all current rows before requiring it.
DO $$
DECLARE
  table_name text;
  tenant uuid;
BEGIN
  SELECT id INTO tenant FROM public.salon_tenants WHERE slug = 'lush-beauty-salon';
  FOREACH table_name IN ARRAY ARRAY[
    'services', 'branches', 'bookings', 'bridal_packages', 'salon_events',
    'event_branches', 'customers', 'salon_expenses', 'notifications'
  ] LOOP
    IF to_regclass(format('public.%I', table_name)) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS tenant_id uuid', table_name);
      EXECUTE format('UPDATE public.%I SET tenant_id = $1 WHERE tenant_id IS NULL', table_name) USING tenant;
      EXECUTE format('ALTER TABLE public.%I ALTER COLUMN tenant_id SET NOT NULL', table_name);
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = to_regclass(format('public.%I', table_name))
          AND conname = table_name || '_tenant_id_fkey'
      ) THEN
        EXECUTE format('ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (tenant_id) REFERENCES public.salon_tenants(id)', table_name, table_name || '_tenant_id_fkey');
      END IF;
      EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I (tenant_id)', table_name || '_tenant_id_idx', table_name);
    END IF;
  END LOOP;
END;
$$;

-- Salon settings used to be a single id=1 row. Preserve it as tenant settings.
INSERT INTO public.salon_tenant_settings (tenant_id, settings)
SELECT t.id, COALESCE(s.settings, '{}'::jsonb)
FROM public.salon_tenants t
LEFT JOIN public.salon_settings s ON s.id = 1
WHERE t.slug = 'lush-beauty-salon'
ON CONFLICT (tenant_id) DO NOTHING;

-- IDs stay globally unique to preserve existing foreign keys; tenant-scoped clients
-- may use any local ID because the API prefixes new IDs with the tenant slug.
CREATE UNIQUE INDEX IF NOT EXISTS services_tenant_id_uidx ON public.services (tenant_id, id);
CREATE UNIQUE INDEX IF NOT EXISTS branches_tenant_id_uidx ON public.branches (tenant_id, id);

-- Customer phone numbers are unique inside a salon, not across the SaaS.
ALTER TABLE public.customers DROP CONSTRAINT IF EXISTS customers_phone_key;
CREATE UNIQUE INDEX IF NOT EXISTS customers_tenant_phone_uidx ON public.customers (tenant_id, phone);

-- Branch-assigned salon staff live in a tenant-scoped relational table.
CREATE TABLE IF NOT EXISTS public.salon_staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  branch_id text NOT NULL,
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
  image_url text,
  phone text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT salon_staff_branch_tenant_fkey
    FOREIGN KEY (tenant_id, branch_id)
    REFERENCES public.branches (tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS salon_staff_tenant_branch_idx
  ON public.salon_staff (tenant_id, branch_id, is_active, sort_order);

CREATE TABLE IF NOT EXISTS public.salon_gallery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.salon_tenants(id) ON DELETE CASCADE,
  branch_id text,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
  category text NOT NULL CHECK (length(trim(category)) BETWEEN 1 AND 80),
  alt_text text NOT NULL DEFAULT '',
  image_url text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT salon_gallery_branch_tenant_fkey
    FOREIGN KEY (tenant_id, branch_id)
    REFERENCES public.branches (tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS salon_gallery_tenant_branch_idx
  ON public.salon_gallery (tenant_id, branch_id, is_active, sort_order);

-- Migrate the older settings JSON staff directory, matching its branch name
-- to the branch row so those existing profiles remain branch-scoped.
INSERT INTO public.salon_staff (id, tenant_id, branch_id, name, title, phone, is_active, sort_order)
SELECT
  CASE WHEN (entry.staff ->> 'id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    THEN (entry.staff ->> 'id')::uuid
    ELSE md5(settings.tenant_id::text || ':' || coalesce(entry.staff ->> 'id', branch.id || ':' || entry.position::text))::uuid
  END,
  settings.tenant_id,
  branch.id,
  trim(entry.staff ->> 'name'),
  trim(entry.staff ->> 'title'),
  coalesce(entry.staff ->> 'phone', ''),
  CASE WHEN lower(entry.staff ->> 'active') IN ('true', 'false')
    THEN (entry.staff ->> 'active')::boolean ELSE true END,
  entry.position::integer
FROM public.salon_tenant_settings settings
CROSS JOIN LATERAL jsonb_array_elements(
  CASE WHEN jsonb_typeof(settings.settings -> 'staff') = 'array'
    THEN settings.settings -> 'staff' ELSE '[]'::jsonb END
) WITH ORDINALITY AS entry(staff, position)
JOIN public.branches branch ON branch.tenant_id = settings.tenant_id
  AND (
    branch.id = entry.staff ->> 'branch_id'
    OR lower(trim(branch.name)) = lower(trim(coalesce(entry.staff ->> 'branch', '')))
  )
WHERE jsonb_typeof(entry.staff) = 'object'
  AND nullif(trim(entry.staff ->> 'name'), '') IS NOT NULL
  AND nullif(trim(entry.staff ->> 'title'), '') IS NOT NULL
ON CONFLICT (id) DO NOTHING;

-- Ensure every online booking appears in the salon's customer directory.
CREATE OR REPLACE FUNCTION public.add_booking_customer_to_directory()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.tenant_id IS NOT NULL
    AND NEW.phone IS NOT NULL AND length(trim(NEW.phone)) > 0
    AND NEW.customer_name IS NOT NULL AND length(trim(NEW.customer_name)) > 0
  THEN
    INSERT INTO public.customers (tenant_id, name, phone)
    VALUES (NEW.tenant_id, trim(NEW.customer_name), trim(NEW.phone))
    ON CONFLICT (tenant_id, phone) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS bookings_add_customer_to_directory ON public.bookings;
CREATE TRIGGER bookings_add_customer_to_directory
AFTER INSERT ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.add_booking_customer_to_directory();

INSERT INTO public.customers (tenant_id, name, phone)
SELECT DISTINCT ON (tenant_id, phone) tenant_id, trim(customer_name), trim(phone)
FROM public.bookings
WHERE tenant_id IS NOT NULL
  AND phone IS NOT NULL AND length(trim(phone)) > 0
  AND customer_name IS NOT NULL AND length(trim(customer_name)) > 0
ORDER BY tenant_id, phone, created_at DESC
ON CONFLICT (tenant_id, phone) DO NOTHING;

CREATE OR REPLACE FUNCTION public.assign_booking_tenant()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE branch_tenant uuid;
BEGIN
  SELECT tenant_id INTO branch_tenant FROM public.branches WHERE id = NEW.branch_id;
  IF branch_tenant IS NULL THEN RAISE EXCEPTION 'Branch is not available' USING ERRCODE = 'P0002'; END IF;
  IF NEW.tenant_id IS NOT NULL AND NEW.tenant_id <> branch_tenant THEN
    RAISE EXCEPTION 'Booking tenant does not match branch' USING ERRCODE = '42501';
  END IF;
  NEW.tenant_id := branch_tenant;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS bookings_assign_tenant ON public.bookings;
CREATE TRIGGER bookings_assign_tenant BEFORE INSERT ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.assign_booking_tenant();

-- Legacy booking notification triggers omit tenant_id. Infer it from their
-- booking/customer relation before the NOT NULL constraint is checked.
CREATE OR REPLACE FUNCTION public.assign_notification_tenant()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE inferred_tenant uuid;
BEGIN
  IF NEW.booking_id IS NOT NULL THEN
    SELECT tenant_id INTO inferred_tenant
    FROM public.bookings WHERE id = NEW.booking_id;
  END IF;
  IF inferred_tenant IS NULL AND NEW.customer_id IS NOT NULL THEN
    SELECT tenant_id INTO inferred_tenant
    FROM public.customers WHERE id = NEW.customer_id;
  END IF;
  IF inferred_tenant IS NULL THEN
    SELECT tenant_id INTO inferred_tenant
    FROM public.salon_memberships
    WHERE user_id = NEW.recipient_id AND status = 'active'
    ORDER BY created_at DESC LIMIT 1;
  END IF;
  IF inferred_tenant IS NULL THEN
    RAISE EXCEPTION 'Unable to determine notification salon' USING ERRCODE = '23502';
  END IF;
  IF NEW.tenant_id IS NOT NULL AND NEW.tenant_id <> inferred_tenant THEN
    RAISE EXCEPTION 'Notification salon does not match its booking/customer' USING ERRCODE = '42501';
  END IF;
  NEW.tenant_id := inferred_tenant;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS notifications_assign_tenant ON public.notifications;
CREATE TRIGGER notifications_assign_tenant BEFORE INSERT ON public.notifications
FOR EACH ROW EXECUTE FUNCTION public.assign_notification_tenant();

-- Replace the global branch foreign key with a tenant-aware one.
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_branch_id_fkey;
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_branch_tenant_fkey;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_branch_tenant_fkey
  FOREIGN KEY (tenant_id, branch_id) REFERENCES public.branches(tenant_id, id);

CREATE OR REPLACE FUNCTION public.is_salon_member(p_tenant_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.salon_memberships m
    WHERE m.tenant_id = p_tenant_id AND m.user_id = auth.uid() AND m.status = 'active'
  )
$$;

CREATE OR REPLACE FUNCTION public.is_salon_admin(p_tenant_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.salon_memberships m
    WHERE m.tenant_id = p_tenant_id AND m.user_id = auth.uid()
      AND m.status = 'active' AND m.role IN ('owner', 'admin')
  )
$$;

CREATE OR REPLACE FUNCTION public.create_salon_workspace(p_name text, p_slug text)
RETURNS TABLE(id uuid, name text, slug text, subscription_status text, trial_ends_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  new_tenant public.salon_tenants;
  trial_end timestamptz := now() + interval '14 days';
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in before creating a salon workspace' USING ERRCODE = '28000';
  END IF;
  IF p_name IS NULL OR length(trim(p_name)) NOT BETWEEN 2 AND 160
    OR p_slug IS NULL OR lower(p_slug) !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    OR length(p_slug) NOT BETWEEN 3 AND 48
  THEN
    RAISE EXCEPTION 'Enter a valid salon name and URL slug' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.salon_tenants (name, slug, owner_user_id)
  VALUES (trim(p_name), lower(p_slug), auth.uid())
  RETURNING * INTO new_tenant;

  INSERT INTO public.salon_memberships (tenant_id, user_id, role)
  VALUES (new_tenant.id, auth.uid(), 'owner');
  INSERT INTO public.salon_subscriptions (tenant_id, plan_code, status, trial_ends_at)
  VALUES (new_tenant.id, 'growth', 'trialing', trial_end);
  INSERT INTO public.salon_tenant_settings (tenant_id, settings)
  VALUES (new_tenant.id, jsonb_build_object('name', new_tenant.name));

  RETURN QUERY SELECT new_tenant.id, new_tenant.name, new_tenant.slug, 'trialing'::text, trial_end;
END;
$$;

CREATE OR REPLACE FUNCTION public.touch_saas_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public
AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
DROP TRIGGER IF EXISTS salon_tenants_touch_updated_at ON public.salon_tenants;
CREATE TRIGGER salon_tenants_touch_updated_at BEFORE UPDATE ON public.salon_tenants
FOR EACH ROW EXECUTE FUNCTION public.touch_saas_updated_at();
DROP TRIGGER IF EXISTS salon_subscriptions_touch_updated_at ON public.salon_subscriptions;
CREATE TRIGGER salon_subscriptions_touch_updated_at BEFORE UPDATE ON public.salon_subscriptions
FOR EACH ROW EXECUTE FUNCTION public.touch_saas_updated_at();
DROP TRIGGER IF EXISTS salon_staff_touch_updated_at ON public.salon_staff;
CREATE TRIGGER salon_staff_touch_updated_at BEFORE UPDATE ON public.salon_staff
FOR EACH ROW EXECUTE FUNCTION public.touch_saas_updated_at();
DROP TRIGGER IF EXISTS salon_gallery_touch_updated_at ON public.salon_gallery;
CREATE TRIGGER salon_gallery_touch_updated_at BEFORE UPDATE ON public.salon_gallery
FOR EACH ROW EXECUTE FUNCTION public.touch_saas_updated_at();

ALTER TABLE public.salon_tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salon_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salon_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salon_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salon_tenant_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salon_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salon_gallery ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.salon_tenants TO anon, authenticated;
GRANT SELECT ON public.salon_plans TO anon, authenticated;
GRANT SELECT ON public.salon_memberships, public.salon_subscriptions TO authenticated;
GRANT SELECT ON public.salon_tenant_settings TO anon, authenticated;
GRANT SELECT ON public.salon_staff TO anon, authenticated;
GRANT SELECT ON public.salon_gallery TO anon, authenticated;
GRANT ALL ON public.salon_tenants, public.salon_memberships, public.salon_subscriptions, public.salon_tenant_settings TO service_role;
GRANT ALL ON public.salon_staff TO service_role;
GRANT ALL ON public.salon_gallery TO service_role;
GRANT EXECUTE ON FUNCTION public.is_salon_member(uuid), public.is_salon_admin(uuid), public.create_salon_workspace(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_salon_settings(text) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.create_salon_workspace(text, text) FROM PUBLIC, anon;

-- Per-salon public logo assets. Object paths begin with the tenant slug.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('salon-branding', 'salon-branding', true, 5242880,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('salon-media', 'salon-media', true, 8388608,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view salon branding" ON storage.objects;
CREATE POLICY "Public can view salon branding" ON storage.objects
FOR SELECT TO anon, authenticated USING (bucket_id = 'salon-branding');
DROP POLICY IF EXISTS "Salon admins upload own branding" ON storage.objects;
CREATE POLICY "Salon admins upload own branding" ON storage.objects
FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'salon-branding' AND EXISTS (
    SELECT 1 FROM public.salon_tenants t
    WHERE t.slug = (storage.foldername(name))[1]
      AND public.is_salon_admin(t.id)
  )
);
DROP POLICY IF EXISTS "Salon admins update own branding" ON storage.objects;
CREATE POLICY "Salon admins update own branding" ON storage.objects
FOR UPDATE TO authenticated USING (
  bucket_id = 'salon-branding' AND EXISTS (
    SELECT 1 FROM public.salon_tenants t
    WHERE t.slug = (storage.foldername(name))[1]
      AND public.is_salon_admin(t.id)
  )
) WITH CHECK (
  bucket_id = 'salon-branding' AND EXISTS (
    SELECT 1 FROM public.salon_tenants t
    WHERE t.slug = (storage.foldername(name))[1]
      AND public.is_salon_admin(t.id)
  )
);
DROP POLICY IF EXISTS "Salon admins delete own branding" ON storage.objects;
CREATE POLICY "Salon admins delete own branding" ON storage.objects
FOR DELETE TO authenticated USING (
  bucket_id = 'salon-branding' AND EXISTS (
    SELECT 1 FROM public.salon_tenants t
    WHERE t.slug = (storage.foldername(name))[1]
      AND public.is_salon_admin(t.id)
  )
);

DROP POLICY IF EXISTS "Public can view salon media" ON storage.objects;
CREATE POLICY "Public can view salon media" ON storage.objects
FOR SELECT TO anon, authenticated USING (bucket_id = 'salon-media');
DROP POLICY IF EXISTS "Salon admins upload own media" ON storage.objects;
CREATE POLICY "Salon admins upload own media" ON storage.objects
FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'salon-media' AND EXISTS (
    SELECT 1 FROM public.salon_tenants t
    WHERE t.slug = (storage.foldername(name))[1] AND public.is_salon_admin(t.id)
  )
);
DROP POLICY IF EXISTS "Salon admins update own media" ON storage.objects;
CREATE POLICY "Salon admins update own media" ON storage.objects
FOR UPDATE TO authenticated USING (
  bucket_id = 'salon-media' AND EXISTS (
    SELECT 1 FROM public.salon_tenants t
    WHERE t.slug = (storage.foldername(name))[1] AND public.is_salon_admin(t.id)
  )
) WITH CHECK (
  bucket_id = 'salon-media' AND EXISTS (
    SELECT 1 FROM public.salon_tenants t
    WHERE t.slug = (storage.foldername(name))[1] AND public.is_salon_admin(t.id)
  )
);
DROP POLICY IF EXISTS "Salon admins delete own media" ON storage.objects;
CREATE POLICY "Salon admins delete own media" ON storage.objects
FOR DELETE TO authenticated USING (
  bucket_id = 'salon-media' AND EXISTS (
    SELECT 1 FROM public.salon_tenants t
    WHERE t.slug = (storage.foldername(name))[1] AND public.is_salon_admin(t.id)
  )
);

DROP POLICY IF EXISTS "Public can view active tenants" ON public.salon_tenants;
CREATE POLICY "Public can view active tenants" ON public.salon_tenants
FOR SELECT TO anon, authenticated USING (status = 'active');
DROP POLICY IF EXISTS "Members can view own memberships" ON public.salon_memberships;
CREATE POLICY "Members can view own memberships" ON public.salon_memberships
FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_salon_admin(tenant_id));
DROP POLICY IF EXISTS "Public can view plans" ON public.salon_plans;
CREATE POLICY "Public can view plans" ON public.salon_plans
FOR SELECT TO anon, authenticated USING (is_public = true);
DROP POLICY IF EXISTS "Members can view own subscription" ON public.salon_subscriptions;
CREATE POLICY "Members can view own subscription" ON public.salon_subscriptions
FOR SELECT TO authenticated USING (public.is_salon_member(tenant_id));
DROP POLICY IF EXISTS "Salon admins manage own tenant settings" ON public.salon_tenant_settings;
CREATE POLICY "Salon admins manage own tenant settings" ON public.salon_tenant_settings
FOR ALL TO authenticated USING (public.is_salon_admin(tenant_id))
WITH CHECK (public.is_salon_admin(tenant_id));
DROP POLICY IF EXISTS "Public can view active salon staff" ON public.salon_staff;
CREATE POLICY "Public can view active salon staff" ON public.salon_staff
FOR SELECT TO anon, authenticated USING (is_active = true);
DROP POLICY IF EXISTS "Salon admins manage own staff" ON public.salon_staff;
CREATE POLICY "Salon admins manage own staff" ON public.salon_staff
FOR ALL TO authenticated USING (public.is_salon_admin(tenant_id))
WITH CHECK (public.is_salon_admin(tenant_id));
DROP POLICY IF EXISTS "Public can view active salon gallery" ON public.salon_gallery;
CREATE POLICY "Public can view active salon gallery" ON public.salon_gallery
FOR SELECT TO anon, authenticated USING (is_active = true);
DROP POLICY IF EXISTS "Salon admins manage own gallery" ON public.salon_gallery;
CREATE POLICY "Salon admins manage own gallery" ON public.salon_gallery
FOR ALL TO authenticated USING (public.is_salon_admin(tenant_id))
WITH CHECK (public.is_salon_admin(tenant_id));

-- Remove old global admin policies, then install tenant-aware access rules.
DROP POLICY IF EXISTS "Admins can manage services" ON public.services;
DROP POLICY IF EXISTS "Public can view active services" ON public.services;
DROP POLICY IF EXISTS "Salon admins manage own services" ON public.services;
CREATE POLICY "Public can view active services" ON public.services
FOR SELECT TO anon, authenticated USING (is_active AND EXISTS (
  SELECT 1 FROM public.salon_tenants t WHERE t.id = tenant_id AND t.status = 'active'
));
CREATE POLICY "Salon admins manage own services" ON public.services
FOR ALL TO authenticated USING (public.is_salon_admin(tenant_id))
WITH CHECK (public.is_salon_admin(tenant_id));

DROP POLICY IF EXISTS "Admins can manage branches" ON public.branches;
DROP POLICY IF EXISTS "Public can view active branches" ON public.branches;
DROP POLICY IF EXISTS "Salon admins manage own branches" ON public.branches;
CREATE POLICY "Public can view active branches" ON public.branches
FOR SELECT TO anon, authenticated USING (is_active AND EXISTS (
  SELECT 1 FROM public.salon_tenants t WHERE t.id = tenant_id AND t.status = 'active'
));
CREATE POLICY "Salon admins manage own branches" ON public.branches
FOR ALL TO authenticated USING (public.is_salon_admin(tenant_id))
WITH CHECK (public.is_salon_admin(tenant_id));

DROP POLICY IF EXISTS "Anyone can create a booking" ON public.bookings;
DROP POLICY IF EXISTS "Admins can view bookings" ON public.bookings;
DROP POLICY IF EXISTS "Admins can update bookings" ON public.bookings;
DROP POLICY IF EXISTS "Admins can delete bookings" ON public.bookings;
DROP POLICY IF EXISTS "Salon admins view own bookings" ON public.bookings;
CREATE POLICY "Salon admins view own bookings" ON public.bookings
FOR SELECT TO authenticated USING (public.is_salon_admin(tenant_id));
DROP POLICY IF EXISTS "Salon admins update own bookings" ON public.bookings;
CREATE POLICY "Salon admins update own bookings" ON public.bookings
FOR UPDATE TO authenticated USING (public.is_salon_admin(tenant_id))
WITH CHECK (public.is_salon_admin(tenant_id));
DROP POLICY IF EXISTS "Salon admins delete own bookings" ON public.bookings;
CREATE POLICY "Salon admins delete own bookings" ON public.bookings
FOR DELETE TO authenticated USING (public.is_salon_admin(tenant_id));
REVOKE INSERT ON public.bookings FROM anon, authenticated;

DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['bridal_packages', 'salon_events'] LOOP
    IF to_regclass(format('public.%I', table_name)) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Admins can manage ' || table_name, table_name);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Public can view tenant ' || table_name, table_name);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Salon admins manage ' || table_name, table_name);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO anon, authenticated USING (is_active AND EXISTS (SELECT 1 FROM public.salon_tenants t WHERE t.id = tenant_id AND t.status = ''active''))', 'Public can view tenant ' || table_name, table_name);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_salon_admin(tenant_id)) WITH CHECK (public.is_salon_admin(tenant_id))', 'Salon admins manage ' || table_name, table_name);
    END IF;
  END LOOP;
END;
$$;

DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['customers', 'event_branches', 'salon_expenses', 'notifications'] LOOP
    IF to_regclass(format('public.%I', table_name)) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Admins can manage ' || table_name, table_name);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Salon admins manage ' || table_name, table_name);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_salon_admin(tenant_id)) WITH CHECK (public.is_salon_admin(tenant_id))', 'Salon admins manage ' || table_name, table_name);
    END IF;
  END LOOP;
END;
$$;

-- Platform admins retain access for support, but salon-level roles are tenant-scoped.
-- Plan prices are deliberately NULL until the business chooses a billing model/provider.

-- Tenant-aware customer booking and availability RPCs.
CREATE OR REPLACE FUNCTION public.get_tenant_booking_availability(
  p_tenant_id UUID,
  p_booking_date DATE,
  p_branch_id TEXT
)
RETURNS TABLE(slot TEXT, is_booked BOOLEAN)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_branch_name TEXT;
  v_slots JSONB;
BEGIN
  IF p_booking_date < (now() AT TIME ZONE 'Asia/Karachi')::DATE THEN
    RAISE EXCEPTION 'Choose today or a future date' USING ERRCODE = '22023';
  END IF;
  SELECT name INTO v_branch_name FROM public.branches
    WHERE id = p_branch_id AND tenant_id = p_tenant_id AND is_active = TRUE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Branch is not available' USING ERRCODE = 'P0002'; END IF;
  SELECT settings -> 'bookingSlots' INTO v_slots FROM public.salon_tenant_settings WHERE tenant_id = p_tenant_id;
  IF v_slots IS NULL OR jsonb_typeof(v_slots) <> 'array' THEN
    v_slots := '["10:00 AM", "11:30 AM", "01:00 PM", "02:30 PM", "04:00 PM", "05:30 PM"]'::jsonb;
  END IF;
  RETURN QUERY
  SELECT configured.slot,
    EXISTS (
      SELECT 1 FROM public.bookings booking
      WHERE booking.tenant_id = p_tenant_id
        AND booking.booking_date = p_booking_date AND booking.slot = configured.slot
        AND (booking.branch_id = p_branch_id OR
          (booking.branch_id IS NULL AND lower(trim(booking.branch_name)) = lower(trim(v_branch_name))))
        AND (booking.status = 'confirmed' OR
          (booking.status = 'pending' AND (booking.plan <> 'onplace' OR booking.created_at > now() - interval '24 hours')))
    ) AS is_booked
  FROM jsonb_array_elements_text(v_slots) WITH ORDINALITY configured(slot, position)
  WHERE configured.slot ~ '^(0?[1-9]|1[0-2]):[0-5][0-9] ?(AM|PM)$'
  ORDER BY configured.position;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_tenant_salon_bookings(p_tenant_id UUID)
RETURNS TABLE(
  id UUID, reference TEXT, service_name TEXT, booking_date DATE, slot TEXT,
  plan TEXT, method_name TEXT, amount_due INTEGER, total_amount INTEGER,
  status public.booking_status, branch_name TEXT, branch_address TEXT, created_at TIMESTAMPTZ
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT b.id, b.reference, b.service_name, b.booking_date, b.slot,
         b.plan, b.method_name, b.amount_due, b.total_amount, b.status,
         b.branch_name, b.branch_address, b.created_at
  FROM public.bookings b
  WHERE b.tenant_id = p_tenant_id AND b.customer_user_id = auth.uid()
  ORDER BY b.booking_date DESC LIMIT 100;
$$;

CREATE OR REPLACE FUNCTION public.cancel_my_tenant_booking(p_booking_id UUID, p_tenant_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE affected integer;
BEGIN
  UPDATE public.bookings SET status = 'cancelled'
  WHERE id = p_booking_id AND tenant_id = p_tenant_id
    AND customer_user_id = auth.uid() AND status = 'pending';
  GET DIAGNOSTICS affected = ROW_COUNT;
  RETURN affected > 0;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_tenant_booking_availability(uuid,date,text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_tenant_salon_bookings(uuid), public.cancel_my_tenant_booking(uuid,uuid) TO authenticated;
-- Older projects may have no legacy RPCs (or may have a different overload).
-- Revoke every existing public overload without making migration depend on one signature.
DO $$
DECLARE legacy_rpc regprocedure;
BEGIN
  FOR legacy_rpc IN
    SELECT p.oid::regprocedure
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('create_salon_booking', 'get_salon_booking_availability')
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', legacy_rpc);
  END LOOP;
END;
$$;


-- Tenant-aware customer booking and availability RPCs.
CREATE OR REPLACE FUNCTION public.create_tenant_booking(
  p_tenant_id UUID,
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
  v_subscription_status TEXT;
  v_trial_ends_at TIMESTAMPTZ;
  v_total INTEGER;
  v_due INTEGER;
  v_branch_name TEXT;
  v_branch_address TEXT;
  v_branch_phone TEXT;
  v_method_name TEXT;
  v_slots JSON;
  v_reference TEXT;
BEGIN
  SELECT s.status, s.trial_ends_at INTO v_subscription_status, v_trial_ends_at
  FROM public.salon_subscriptions s WHERE s.tenant_id = p_tenant_id;
  IF NOT FOUND OR NOT (
    v_subscription_status IN ('active', 'grandfathered') OR
    (v_subscription_status = 'trialing' AND v_trial_ends_at > now())
  ) THEN
    RAISE EXCEPTION 'Salon subscription is not active' USING ERRCODE = 'P0002';
  END IF;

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
  WHERE id = p_service_id AND tenant_id = p_tenant_id AND is_active = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Service is not available' USING ERRCODE = 'P0002';
  END IF;

  SELECT name, address, phone INTO v_branch_name, v_branch_address, v_branch_phone
  FROM public.branches
  WHERE id = p_branch_id AND tenant_id = p_tenant_id AND is_active = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Branch is not available' USING ERRCODE = 'P0002';
  END IF;

  SELECT settings -> 'bookingSlots' INTO v_slots
  FROM public.salon_tenant_settings
  WHERE tenant_id = p_tenant_id;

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
    hashtextextended(p_tenant_id::TEXT || '|' || p_booking_date::TEXT || '|' || p_branch_id || '|' || p_slot, 0)
  );

  -- Pay-on-place bookings hold a slot for 24 hours, as described in the UI.
  UPDATE public.bookings
  SET status = 'cancelled'
  WHERE tenant_id = p_tenant_id
    AND status = 'pending'
    AND plan = 'onplace'
    AND created_at <= now() - INTERVAL '24 hours';

  IF EXISTS (
    SELECT 1
    FROM public.bookings AS booking
    WHERE booking.tenant_id = p_tenant_id
      AND booking.booking_date = p_booking_date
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
    branch_id, branch_name, branch_address, branch_phone, customer_user_id, tenant_id
  ) VALUES (
    v_reference, trim(p_customer_name), trim(p_phone), p_service_id, v_service_name,
    p_booking_date, p_slot, p_plan, p_method_id, v_method_name,
    nullif(trim(coalesce(p_transaction_id, '')), ''), v_due, v_total,
    p_branch_id, v_branch_name, v_branch_address, v_branch_phone, auth.uid(), p_tenant_id
  )
  RETURNING bookings.reference INTO v_reference;

  RETURN QUERY SELECT v_reference, v_due, v_total;
END;
$$;
CREATE OR REPLACE FUNCTION public.get_tenant_booking_availability(
  p_tenant_id UUID,
  p_booking_date DATE,
  p_branch_id TEXT
)
RETURNS TABLE(slot TEXT, is_booked BOOLEAN)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_branch_name TEXT;
  v_slots JSONB;
BEGIN
  IF p_booking_date < (now() AT TIME ZONE 'Asia/Karachi')::DATE THEN
    RAISE EXCEPTION 'Choose today or a future date' USING ERRCODE = '22023';
  END IF;
  SELECT name INTO v_branch_name FROM public.branches
    WHERE id = p_branch_id AND tenant_id = p_tenant_id AND is_active = TRUE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Branch is not available' USING ERRCODE = 'P0002'; END IF;
  SELECT settings -> 'bookingSlots' INTO v_slots FROM public.salon_tenant_settings WHERE tenant_id = p_tenant_id;
  IF v_slots IS NULL OR jsonb_typeof(v_slots) <> 'array' THEN
    v_slots := '["10:00 AM", "11:30 AM", "01:00 PM", "02:30 PM", "04:00 PM", "05:30 PM"]'::jsonb;
  END IF;
  RETURN QUERY
  SELECT configured.slot,
    EXISTS (
      SELECT 1 FROM public.bookings booking
      WHERE booking.tenant_id = p_tenant_id
        AND booking.booking_date = p_booking_date AND booking.slot = configured.slot
        AND (booking.branch_id = p_branch_id OR
          (booking.branch_id IS NULL AND lower(trim(booking.branch_name)) = lower(trim(v_branch_name))))
        AND (booking.status = 'confirmed' OR
          (booking.status = 'pending' AND (booking.plan <> 'onplace' OR booking.created_at > now() - interval '24 hours')))
    ) AS is_booked
  FROM jsonb_array_elements_text(v_slots) WITH ORDINALITY configured(slot, position)
  WHERE configured.slot ~ '^(0?[1-9]|1[0-2]):[0-5][0-9] ?(AM|PM)$'
  ORDER BY configured.position;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_tenant_salon_bookings(p_tenant_id UUID)
RETURNS TABLE(
  id UUID, reference TEXT, service_name TEXT, booking_date DATE, slot TEXT,
  plan TEXT, method_name TEXT, amount_due INTEGER, total_amount INTEGER,
  status public.booking_status, branch_name TEXT, branch_address TEXT, created_at TIMESTAMPTZ
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT b.id, b.reference, b.service_name, b.booking_date, b.slot,
         b.plan, b.method_name, b.amount_due, b.total_amount, b.status,
         b.branch_name, b.branch_address, b.created_at
  FROM public.bookings b
  WHERE b.tenant_id = p_tenant_id AND b.customer_user_id = auth.uid()
  ORDER BY b.booking_date DESC LIMIT 100;
$$;

CREATE OR REPLACE FUNCTION public.cancel_my_tenant_booking(p_booking_id UUID, p_tenant_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE affected integer;
BEGIN
  UPDATE public.bookings SET status = 'cancelled'
  WHERE id = p_booking_id AND tenant_id = p_tenant_id
    AND customer_user_id = auth.uid() AND status = 'pending';
  GET DIAGNOSTICS affected = ROW_COUNT;
  RETURN affected > 0;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_tenant_booking(uuid,text,text,text,text,text,date,text,text,text,text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_tenant_booking_availability(uuid,date,text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_tenant_salon_bookings(uuid), public.cancel_my_tenant_booking(uuid,uuid) TO authenticated;
