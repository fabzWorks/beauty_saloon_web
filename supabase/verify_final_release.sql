-- Run after 20261223120000_client_release_workflows.sql, 20261223180000_loyalty_offers.sql, 20261223190000_inventory_public_offers.sql, 20261223200000_service_offers.sql, 20261223210000_offer_images.sql, 20261223220000_offer_terms.sql and 20261223230000_offer_schema_sync.sql in Supabase SQL Editor.
-- Returns one row per release prerequisite; every `ok` column should be true.
WITH checks AS (
  SELECT 'booking workflow columns' AS item,
    count(*)=16 AS ok
  FROM information_schema.columns WHERE table_schema='public' AND table_name='bookings'
    AND column_name = ANY(ARRAY['slot_confirmed_at','payment_status','whatsapp_confirmed_at','whatsapp_attempted_at','whatsapp_last_error','cancelled_by_role','cancelled_at','cancellation_reason','alternate_options','refund_amount','refund_status','refund_reason','refund_reference','refunded_at','proof_image_url','proof_captured_at'])
  UNION ALL SELECT 'service reviews verification columns', count(*)=3 FROM information_schema.columns WHERE table_schema='public' AND table_name='service_reviews' AND column_name IN ('booking_id','verified_visit','has_handover_proof')
  UNION ALL SELECT 'booking substitutions table', to_regclass('public.booking_substitutions') IS NOT NULL
  UNION ALL SELECT 'price revisions table', to_regclass('public.price_revisions') IS NOT NULL
  UNION ALL SELECT 'retail products table', to_regclass('public.retail_products') IS NOT NULL
  UNION ALL SELECT 'branch product batches table', to_regclass('public.branch_product_batches') IS NOT NULL
  UNION ALL SELECT 'product wishlist table', to_regclass('public.product_wishlist') IS NOT NULL
  UNION ALL SELECT 'retail categories table', to_regclass('public.retail_categories') IS NOT NULL
  UNION ALL SELECT 'retail stock movement ledger', to_regclass('public.retail_stock_movements') IS NOT NULL
  UNION ALL SELECT 'atomic retail purchase RPC', to_regprocedure('public.record_retail_purchase(uuid,text,uuid,text,date,date,integer,integer,integer,text,text)') IS NOT NULL
  UNION ALL SELECT 'atomic retail adjustment RPC', to_regprocedure('public.adjust_retail_batch_stock(uuid,uuid,integer,integer)') IS NOT NULL
  UNION ALL SELECT 'batch low-stock threshold', EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='branch_product_batches' AND column_name='reorder_level')
  UNION ALL SELECT 'loyalty offers table', to_regclass('public.loyalty_offers') IS NOT NULL
  UNION ALL SELECT 'timed service discount fields', (SELECT count(*)=3 FROM information_schema.columns WHERE table_schema='public' AND table_name='loyalty_offers' AND column_name IN ('discount_type','discount_value','service_id'))
  UNION ALL SELECT 'offer image URL field', EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='loyalty_offers' AND column_name='image_url')
  UNION ALL SELECT 'offer terms field', EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='loyalty_offers' AND column_name='terms')
  UNION ALL SELECT 'booking offer snapshot fields', (SELECT count(*)=2 FROM information_schema.columns WHERE table_schema='public' AND table_name='bookings' AND column_name IN ('offer_id','discount_amount'))
  UNION ALL SELECT 'authoritative offer booking RPC', to_regprocedure('public.create_tenant_booking_with_offer(uuid,text,text,text,text,text,date,text,text,text,text,uuid)') IS NOT NULL
  UNION ALL SELECT 'loyalty rewards table', to_regclass('public.loyalty_rewards') IS NOT NULL
  UNION ALL SELECT 'branch closures table', to_regclass('public.branch_closures') IS NOT NULL
  UNION ALL SELECT 'loyalty milestone trigger', EXISTS(SELECT 1 FROM pg_trigger WHERE tgname='bookings_issue_loyalty_reward' AND NOT tgisinternal)
  UNION ALL SELECT 'existing-customer loyalty backfill RPC', to_regprocedure('public.ensure_customer_loyalty_rewards(uuid)') IS NOT NULL
  UNION ALL SELECT 'branch closure booking guard', EXISTS(SELECT 1 FROM pg_trigger WHERE tgname='bookings_block_branch_closure' AND NOT tgisinternal)
  UNION ALL SELECT 'slot confirmation RPC', to_regprocedure('public.confirm_booking_slot(uuid,uuid)') IS NOT NULL
  UNION ALL SELECT 'payment submission RPC', to_regprocedure('public.submit_booking_payment(uuid,uuid,text,text)') IS NOT NULL
  UNION ALL SELECT 'WhatsApp idempotency claim RPC', to_regprocedure('public.claim_booking_whatsapp(uuid,uuid,boolean)') IS NOT NULL
  UNION ALL SELECT 'booking cancellation/refund RPC', to_regprocedure('public.cancel_booking_with_reason(uuid,uuid,text,text,jsonb,boolean)') IS NOT NULL
  UNION ALL SELECT 'review RPC', to_regprocedure('public.submit_verified_service_review(uuid,text,text,smallint,text,uuid)') IS NOT NULL
  UNION ALL SELECT 'customer booking history RPC', to_regprocedure('public.get_tenant_salon_bookings(uuid)') IS NOT NULL
  UNION ALL SELECT 'scheduled price RPC', to_regprocedure('public.get_upcoming_price_revisions(uuid)') IS NOT NULL
  UNION ALL SELECT 'Asia/Karachi branch-hours trigger', EXISTS(SELECT 1 FROM pg_trigger WHERE tgname='bookings_enforce_branch_hours' AND NOT tgisinternal)
  UNION ALL SELECT 'salon media bucket', EXISTS(SELECT 1 FROM storage.buckets WHERE id='salon-media')
)
SELECT item, ok FROM checks ORDER BY item;

-- Inspect supported payment/status values and ensure every active booking has
-- a tenant and branch. This is informational and should return zero rows.
SELECT id, reference, tenant_id, branch_id, status, payment_status
FROM public.bookings
WHERE tenant_id IS NULL OR (status='confirmed' AND slot_confirmed_at IS NULL) OR (status='confirmed' AND payment_status='locked');
