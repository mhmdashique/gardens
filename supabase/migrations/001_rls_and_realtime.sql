-- ============================================================================
-- GreenNest: Supabase RLS Policies, Realtime Publication & Search Indexes
-- ============================================================================

-- Enable trigram extension for fast autocomplete product search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Full-text + trigram search indexes on products (if columns exist)
DO $$
BEGIN
  IF to_regclass('public.products') IS NULL THEN
    RAISE NOTICE 'Skipping product search indexes: public.products does not exist. Apply the base schema first.';
  ELSIF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'short_desc'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'description'
  ) THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'name'
    ) THEN
      EXECUTE 'CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON public.products USING gin (name gin_trgm_ops)';
      EXECUTE 'CREATE INDEX IF NOT EXISTS idx_products_fts ON public.products USING gin (to_tsvector(''english'', coalesce(name, '''') || '' '' || coalesce(short_desc, '''') || '' '' || coalesce(description, '''')))';
    END IF;
  ELSIF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'name'
  ) THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON public.products USING gin (name gin_trgm_ops)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_products_fts ON public.products USING gin (to_tsvector(''english'', coalesce(name, '''')))';
  END IF;
END $$;

-- ============================================================================
-- Enable Row Level Security (RLS) on all listed tables that exist
-- Browser never uses service_role key; Next.js server uses Prisma/service_role
-- Admin browser subscribes to Realtime using a short-lived JWT with role = 'admin'
-- ============================================================================

DO $$
DECLARE
  tbl text;
  rls_tables text[] := ARRAY[
    'roles', 'permissions', 'role_permissions', 'admins', 'admin_sessions',
    'audit_logs', 'customers', 'categories', 'products', 'product_images',
    'product_variants', 'attribute_definitions', 'product_attributes',
    'product_faqs', 'inventory', 'inventory_batches', 'stock_movements',
    'stock_reservations', 'orders', 'order_items', 'order_status_history',
    'order_notes', 'abandoned_carts', 'payments', 'refunds', 'webhook_events',
    'coupons', 'coupon_usage', 'newsletter_subscribers', 'reviews',
    'review_tokens', 'shipping_zones', 'shipping_pincodes', 'shipping_methods',
    'shipments', 'blog_categories', 'blog_posts', 'faqs', 'static_pages',
    'homepage_banners', 'homepage_sections', 'testimonials', 'store_settings',
    'contact_messages', 'support_tickets', 'ticket_messages',
    'ticket_attachments', 'canned_replies', 'notifications',
    'notification_preferences'
  ];
BEGIN
  FOREACH tbl IN ARRAY rls_tables LOOP
    IF to_regclass(format('public.%I', tbl)) IS NULL THEN
      RAISE NOTICE 'Skipping RLS for missing table public.%', tbl;
    ELSE
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    END IF;
  END LOOP;
END $$;


-- Admin-only Realtime read policies (JWT claim: app_role = 'admin')
CREATE OR REPLACE FUNCTION is_admin_jwt() RETURNS boolean AS $$
BEGIN
  RETURN coalesce(current_setting('request.jwt.claims', true)::jsonb ->> 'app_role', '') = 'admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DO $$
DECLARE
  tbl text;
  realtime_tables text[] := ARRAY[
    'orders', 'order_items', 'payments', 'products', 'inventory',
    'contact_messages', 'support_tickets', 'ticket_messages', 'reviews', 'notifications'
  ];
BEGIN
  FOREACH tbl IN ARRAY realtime_tables LOOP
    IF to_regclass(format('public.%I', tbl)) IS NULL THEN
      RAISE NOTICE 'Skipping Realtime policy for missing table public.%', tbl;
    ELSE
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'admin_realtime_select_' || tbl, tbl);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR SELECT USING (is_admin_jwt())',
        'admin_realtime_select_' || tbl,
        tbl
      );
    END IF;
  END LOOP;
END $$;

-- ============================================================================
-- Supabase Realtime Publication
-- ============================================================================
DO $$
DECLARE
  tbl text;
  realtime_tables text[] := ARRAY[
    'orders', 'order_items', 'payments', 'products', 'inventory',
    'contact_messages', 'support_tickets', 'ticket_messages', 'reviews', 'notifications'
  ];
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
  ) THEN
    RAISE NOTICE 'Skipping Realtime publication setup: publication supabase_realtime does not exist.';
    RETURN;
  END IF;

  FOREACH tbl IN ARRAY realtime_tables LOOP
    IF to_regclass(format('public.%I', tbl)) IS NULL THEN
      RAISE NOTICE 'Skipping Realtime publication for missing table public.%', tbl;
    ELSIF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;
-- End of the optional RLS and Realtime setup.
