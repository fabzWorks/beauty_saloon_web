-- Bring an existing loyalty_offers table up to date for admin editing and
-- public offer cards. Safe to run more than once.
ALTER TABLE public.loyalty_offers
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS terms text NOT NULL DEFAULT '';

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1                  
    FROM pg_constraint
    WHERE conrelid = 'public.loyalty_offers'::regclass
      AND conname = 'loyalty_offers_image_url_check'
  ) THEN
    ALTER TABLE public.loyalty_offers
      ADD CONSTRAINT loyalty_offers_image_url_check
      CHECK (image_url IS NULL OR image_url ~ '^https://');
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
