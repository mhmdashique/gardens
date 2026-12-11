-- Additive schema for the full-page admin experience.
-- Safe to run more than once.

-- Customer + contact-message notes
CREATE TABLE IF NOT EXISTS public.customer_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  admin_id UUID REFERENCES public.admins(id) ON DELETE SET NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.contact_message_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.contact_messages(id) ON DELETE CASCADE,
  admin_id UUID REFERENCES public.admins(id) ON DELETE SET NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Category hierarchy + artwork
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS parent_id TEXT REFERENCES public.categories(id) ON DELETE SET NULL;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS banner_url TEXT;

-- Homepage banner extras
ALTER TABLE public.homepage_banners ADD COLUMN IF NOT EXISTS mobile_image_url TEXT;
ALTER TABLE public.homepage_banners ADD COLUMN IF NOT EXISTS button_label TEXT;

-- Merchandising flags
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_new_arrival BOOLEAN NOT NULL DEFAULT false;

-- Coupon conditions
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS first_order_only BOOLEAN NOT NULL DEFAULT false;

-- Support assignment
ALTER TABLE public.support_tickets ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES public.admins(id) ON DELETE SET NULL;

DO $$
BEGIN
  IF to_regclass('public.customer_notes') IS NOT NULL THEN
    ALTER TABLE public.customer_notes ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON public.customer_notes FROM PUBLIC, anon, authenticated;
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_notes TO service_role;
  END IF;
  IF to_regclass('public.contact_message_notes') IS NOT NULL THEN
    ALTER TABLE public.contact_message_notes ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON public.contact_message_notes FROM PUBLIC, anon, authenticated;
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.contact_message_notes TO service_role;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS customer_notes_customer_id_idx ON public.customer_notes (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS contact_message_notes_message_id_idx ON public.contact_message_notes (message_id, created_at DESC);

NOTIFY pgrst, 'reload schema';
