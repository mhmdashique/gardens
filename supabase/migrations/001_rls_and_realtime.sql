-- ============================================================================
-- GreenNest: Supabase RLS Policies, Realtime Publication & Search Indexes
-- ============================================================================

-- Enable trigram extension for fast autocomplete product search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Full-text + trigram search indexes on products
CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON products USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_fts ON products USING gin (
  to_tsvector('english', coalesce(name, '') || ' ' || coalesce(short_desc, '') || ' ' || coalesce(description, ''))
);

-- ============================================================================
-- Enable Row Level Security (RLS) on ALL tables
-- Browser never uses service_role key; Next.js server uses Prisma/service_role
-- Admin browser subscribes to Realtime using a short-lived JWT with role = 'admin'
-- ============================================================================

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE attribute_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_attributes ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE abandoned_carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupon_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipping_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipping_pincodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipping_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE static_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE homepage_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE homepage_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE canned_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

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
    EXECUTE format('DROP POLICY IF EXISTS "admin_realtime_select_%s" ON %I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "admin_realtime_select_%s" ON %I FOR SELECT USING (is_admin_jwt());', tbl, tbl);
  END LOOP;
END $$;

-- ============================================================================
-- Supabase Realtime Publication
-- ============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE
  orders,
  order_items,
  payments,
  products,
  inventory,
  contact_messages,
  support_tickets,
  ticket_messages,
  reviews,
  notifications;
