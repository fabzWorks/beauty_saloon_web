-- ============================================
-- LUSH BEAUTY SALON - MANAGEMENT TABLES
-- ============================================

-- 1. SERVICES TABLE
CREATE TABLE IF NOT EXISTS public.services (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  category_note TEXT,
  name TEXT NOT NULL,
  price TEXT NOT NULL,
  amount INTEGER NOT NULL DEFAULT 0,
  duration TEXT NOT NULL,
  image_key TEXT,
  summary TEXT NOT NULL DEFAULT '',
  includes TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. BRANCHES TABLE
CREATE TABLE IF NOT EXISTS public.branches (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  phone_href TEXT,
  map_directions TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. CUSTOMERS TABLE
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  email TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- 4. ENABLE ROW LEVEL SECURITY
-- ============================================

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 5. TABLE PERMISSIONS
-- ============================================

GRANT SELECT ON public.services TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.services TO authenticated;
GRANT ALL ON public.services TO service_role;

GRANT SELECT ON public.branches TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.branches TO authenticated;
GRANT ALL ON public.branches TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;

-- ============================================
-- 6. SERVICES POLICIES
-- ============================================

DROP POLICY IF EXISTS "Public can view active services"
ON public.services;

CREATE POLICY "Public can view active services"
ON public.services
FOR SELECT
TO anon, authenticated
USING (
  is_active = TRUE
  OR public.has_role(auth.uid(), 'admin')
);

DROP POLICY IF EXISTS "Admins can manage services"
ON public.services;

CREATE POLICY "Admins can manage services"
ON public.services
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============================================
-- 7. BRANCHES POLICIES
-- ============================================

DROP POLICY IF EXISTS "Public can view active branches"
ON public.branches;

CREATE POLICY "Public can view active branches"
ON public.branches
FOR SELECT
TO anon, authenticated
USING (
  is_active = TRUE
  OR public.has_role(auth.uid(), 'admin')
);

DROP POLICY IF EXISTS "Admins can manage branches"
ON public.branches;

CREATE POLICY "Admins can manage branches"
ON public.branches
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============================================
-- 8. CUSTOMERS POLICIES
-- ============================================

DROP POLICY IF EXISTS "Admins can manage customers"
ON public.customers;

CREATE POLICY "Admins can manage customers"
ON public.customers
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============================================
-- 9. UPDATED_AT TRIGGERS
-- ============================================

DROP TRIGGER IF EXISTS services_set_updated_at
ON public.services;

CREATE TRIGGER services_set_updated_at
BEFORE UPDATE ON public.services
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS branches_set_updated_at
ON public.branches;

CREATE TRIGGER branches_set_updated_at
BEFORE UPDATE ON public.branches
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS customers_set_updated_at
ON public.customers;

CREATE TRIGGER customers_set_updated_at
BEFORE UPDATE ON public.customers
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- ============================================
-- 10. INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS services_category_idx
ON public.services(category);

CREATE INDEX IF NOT EXISTS services_active_order_idx
ON public.services(is_active, display_order);

CREATE INDEX IF NOT EXISTS branches_active_order_idx
ON public.branches(is_active, display_order);

CREATE INDEX IF NOT EXISTS customers_name_idx
ON public.customers(name);

-- ============================================
-- 11. SEED EXISTING SERVICES
-- Existing service IDs are preserved.
-- ON CONFLICT DO NOTHING protects admin edits.
-- ============================================

INSERT INTO public.services
(id, category, category_note, name, price, amount, duration, image_key, summary, includes, display_order)
VALUES

(
  'signature-bridal',
  'Bridal Services',
  'Every bridal package includes trial, premium products and touch-up kit',
  'Lush Signature Bridal Makeup',
  'Rs.25,000',
  25000,
  '3–4 hours',
  'heroBride',
  'A complete bridal transformation for your special day.',
  ARRAY['Trial session', 'HD airbrush base', 'Hairstyling and dupatta setting', 'Lashes, jewellery and touch-up kit'],
  1
),

(
  'engagement',
  'Bridal Services',
  'Every bridal package includes trial, premium products and touch-up kit',
  'Engagement Makeup',
  'Rs.15,000',
  15000,
  '2–3 hours',
  'softGlam',
  'Luminous makeup for your engagement celebration.',
  ARRAY['Dewy HD base', 'Soft smokey or shimmer eyes', 'Hairstyle', 'Lashes'],
  2
),

(
  'walima',
  'Bridal Services',
  'Every bridal package includes trial, premium products and touch-up kit',
  'Walima Makeup',
  'Rs.18,000',
  18000,
  '3 hours',
  'walimaBride',
  'A refined and elegant evening bridal look.',
  ARRAY['Matte or satin HD base', 'Neutral glam', 'Bun or open hairstyle', 'Saree or gown draping'],
  3
),

(
  'mehndi',
  'Bridal Services',
  'Every bridal package includes trial, premium products and touch-up kit',
  'Mehndi Makeup',
  'Rs.12,000',
  12000,
  '2 hours',
  'mehndiBride',
  'Bright, colourful and sweat-resistant festive makeup.',
  ARRAY['Transfer-proof base', 'Outfit-matched eye makeup', 'Braid or floral hairstyle', 'Jewellery setting'],
  4
),

(
  'party',
  'Party & Event Makeup',
  NULL,
  'Party Makeup',
  'Rs.8,000–12,000',
  10000,
  '1.5 hours',
  'partyMakeup',
  'Glamorous makeup for parties and special events.',
  ARRAY['Skin preparation and base', 'Eye makeup', 'Blow-dry or simple styling', 'Lashes'],
  5
),

(
  'reception',
  'Party & Event Makeup',
  NULL,
  'Reception Makeup',
  'Rs.10,000',
  10000,
  '2 hours',
  'softGlam',
  'A polished evening look for your reception.',
  ARRAY['HD makeup', 'Contour and highlight', 'Styled hair', 'Lashes'],
  6
),

(
  'photoshoot',
  'Party & Event Makeup',
  NULL,
  'Photo Shoot Makeup',
  'Rs.15,000',
  15000,
  '2–3 hours',
  'teamWorking',
  'Camera-ready makeup designed for photography.',
  ARRAY['Flash-tested base', 'Two makeup looks', 'Hairstyling', 'On-set touch-ups'],
  7
),

(
  'bridal-hair',
  'Hair Services',
  NULL,
  'Hair Styling (Bridal)',
  'Rs.10,000',
  10000,
  '1.5 hours',
  'hairStyling',
  'Professional bridal hairstyling for your special day.',
  ARRAY['Wash and blow-dry', 'Bun, curls or braid', 'Extensions', 'Dupatta pinning'],
  8
),

(
  'treatments',
  'Hair Services',
  NULL,
  'Hair Treatments (Keratin, Botox)',
  'Rs.15,000–25,000',
  18000,
  '3–4 hours',
  'hairStyling',
  'Professional hair smoothing and treatment services.',
  ARRAY['Consultation and strand test', 'Keratin or Botox treatment', 'Sealing blow-dry', 'Aftercare guidance'],
  9
),

(
  'coloring',
  'Hair Services',
  NULL,
  'Hair Coloring',
  'Rs.8,000+',
  8000,
  '2–4 hours',
  'hairStyling',
  'Professional hair colouring tailored to your style.',
  ARRAY['Consultation', 'Colour application and processing', 'Toner', 'Blow-dry'],
  10
),

(
  'cuts',
  'Hair Services',
  NULL,
  'Cuts & Trims',
  'Rs.1,500',
  1500,
  '45 minutes',
  'salonInterior',
  'Haircuts, trims and layers with a polished finish.',
  ARRAY['Hair wash', 'Cut or layering', 'Blow-dry'],
  11
),

(
  'classic-facial',
  'Skincare & Facials',
  NULL,
  'Classic Facial',
  'Rs.3,500',
  3500,
  '1 hour',
  'salonInterior',
  'A refreshing facial for clean and healthy-looking skin.',
  ARRAY['Double cleanse', 'Steam and extraction', 'Face massage', 'Mask and moisturiser'],
  12
),

(
  'gold-facial',
  'Skincare & Facials',
  NULL,
  'Gold Facial',
  'Rs.5,000',
  5000,
  '1.25 hours',
  'softGlam',
  'A brightening facial with a luxurious gold treatment.',
  ARRAY['Gold serum and mask', 'Lymphatic massage', 'Brightening ampoule', 'SPF application'],
  13
),

(
  'diamond-facial',
  'Skincare & Facials',
  NULL,
  'Diamond Facial',
  'Rs.7,000',
  7000,
  '1.5 hours',
  'walimaBride',
  'A premium facial treatment for a refreshed appearance.',
  ARRAY['Diamond microdermabrasion', 'Serum infusion', 'Face and shoulder massage', 'Cooling mask'],
  14
),

(
  'acne',
  'Skincare & Facials',
  NULL,
  'Acne Treatment',
  'Rs.4,500',
  4500,
  '1 hour',
  'salonInterior',
  'A targeted skincare session for acne-prone skin.',
  ARRAY['Skin analysis', 'Safe extraction', 'Anti-bacterial mask', 'Home-care guidance'],
  15
),

(
  'mani-pedi',
  'Additional Services',
  NULL,
  'Manicure / Pedicure',
  'Rs.2,000',
  2000,
  '1 hour',
  'salonInterior',
  'Nail and foot care for a clean, polished finish.',
  ARRAY['Soak and scrub', 'Cuticle care', 'Massage', 'Nail polish'],
  16
),

(
  'waxing',
  'Additional Services',
  NULL,
  'Waxing (Full Body)',
  'Rs.3,500',
  3500,
  '1.5 hours',
  'salonInterior',
  'Full-body waxing with attention to comfort.',
  ARRAY['Arms, legs and underarms', 'Optional back waxing', 'Sensitive wax'],
  17
),

(
  'threading',
  'Additional Services',
  NULL,
  'Threading',
  'Rs.500',
  500,
  '20 minutes',
  'softGlam',
  'Precise threading for a neat and defined look.',
  ARRAY['Brow mapping', 'Upper lip or chin optional', 'Aloe finish'],
  18
),

(
  'lashes',
  'Additional Services',
  NULL,
  'Eyelash Extensions',
  'Rs.4,000',
  4000,
  '1.5 hours',
  'partyMakeup',
  'Beautiful lash extensions customised to your eyes.',
  ARRAY['Lash mapping', 'Classic or hybrid extensions', 'Aftercare kit'],
  19
)

ON CONFLICT (id) DO NOTHING;

-- ============================================
-- 12. SEED EXISTING BRANCHES
-- ============================================

INSERT INTO public.branches
(id, name, address, phone, phone_href, map_directions, display_order)
VALUES

(
  'commercial-market',
  'Commercial Market Branch',
  'Commercial Market Road, B-Block, Satellite Town, Rawalpindi',
  '+92 51 4850544',
  'tel:+92514850544',
  'https://www.google.com/maps/dir/?api=1&destination=Commercial+Market+Road%2C+B-Block%2C+Satellite+Town%2C+Rawalpindi',
  1
),

(
  'bahria-town',
  'Bahria Town Branch',
  'Civic Center, Phase 4, Bahria Town, Rawalpindi',
  '+92 51 5731690',
  'tel:+92515731690',
  'https://www.google.com/maps/dir/?api=1&destination=Civic+Center%2C+Phase+4%2C+Bahria+Town%2C+Rawalpindi',
  2
),

(
  'pwd',
  'PWD Branch',
  'Deen Plaza 7-A, Main PWD Road, Block A, Islamabad',
  '+92 51 5421085',
  'tel:+92515421085',
  'https://www.google.com/maps/dir/?api=1&destination=Deen+Plaza+7-A%2C+Main+PWD+Road%2C+Block+A%2C+Islamabad',
  3
)

ON CONFLICT (id) DO NOTHING;

-- ============================================
-- 13. IMPORT EXISTING CUSTOMERS FROM BOOKINGS
-- Existing bookings remain unchanged.
-- ============================================

INSERT INTO public.customers (name, phone)
SELECT DISTINCT ON (phone)
  customer_name,
  phone
FROM public.bookings
WHERE phone IS NOT NULL
  AND TRIM(phone) <> ''
ORDER BY phone, created_at DESC
ON CONFLICT (phone) DO NOTHING;