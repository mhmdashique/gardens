-- ============================================================================
-- GreenNest: Paid plant care tips purchases
-- One-time care-plan purchases. Only the Next.js server (service_role) reads
-- and writes this table, so RLS is enabled with no public policies.
-- ============================================================================

CREATE TABLE IF NOT EXISTS care_tip_purchases (
  order_id             TEXT PRIMARY KEY,
  plan_id              TEXT NOT NULL,
  plan_name            TEXT NOT NULL,
  amount               NUMERIC(10, 2) NOT NULL DEFAULT 0,
  customer_name        TEXT NOT NULL,
  customer_phone       TEXT NOT NULL,
  customer_email       TEXT,
  payment_status       TEXT NOT NULL DEFAULT 'PENDING'
                       CHECK (payment_status IN ('PENDING', 'PAID', 'FAILED', 'REFUNDED')),
  cashfree_order_id    TEXT,
  cashfree_session_id  TEXT,
  paid_at              TIMESTAMPTZ,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_care_tip_purchases_status
  ON care_tip_purchases (payment_status);
CREATE INDEX IF NOT EXISTS idx_care_tip_purchases_phone
  ON care_tip_purchases (customer_phone);

ALTER TABLE care_tip_purchases ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION set_care_tip_purchases_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_care_tip_purchases_updated_at ON care_tip_purchases;
CREATE TRIGGER trg_care_tip_purchases_updated_at
  BEFORE UPDATE ON care_tip_purchases
  FOR EACH ROW
  EXECUTE FUNCTION set_care_tip_purchases_updated_at();
