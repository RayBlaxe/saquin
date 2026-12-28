-- ==============================================================================
-- SaquIn — Billing (Fintar QRIS) + Split Bill tables
-- ==============================================================================

-- ── Billing ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.payment_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'fintar',
  provider_ref text,
  external_id text NOT NULL UNIQUE,
  customer_email text,
  amount integer NOT NULL CHECK (amount > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','expired','failed')),
  qr_string text,
  checkout_url text,
  expires_at timestamptz,
  paid_at timestamptz,
  provider_payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_payment_orders_user_created ON public.payment_orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_orders_provider_ref ON public.payment_orders(provider_ref);

CREATE TABLE IF NOT EXISTS public.entitlements (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan text NOT NULL DEFAULT 'starter',
  purchase_type text NOT NULL DEFAULT 'lifetime' CHECK (purchase_type IN ('lifetime','monthly','trial','grant')),
  source text NOT NULL DEFAULT 'purchase' CHECK (source IN ('purchase','promo','admin','grant')),
  order_id uuid REFERENCES public.payment_orders(id) ON DELETE SET NULL,
  granted_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  note text
);

CREATE TABLE IF NOT EXISTS public.payment_events (
  id text PRIMARY KEY,
  type text,
  payload jsonb NOT NULL,
  provider text NOT NULL DEFAULT 'fintar',
  received_at timestamptz NOT NULL DEFAULT now()
);

-- Trigger updated_at for payment_orders (uses fn_set_updated_at from base schema)
DROP TRIGGER IF EXISTS trg_payment_orders_updated_at ON public.payment_orders;
CREATE TRIGGER trg_payment_orders_updated_at
BEFORE UPDATE ON public.payment_orders
FOR EACH ROW EXECUTE FUNCTION public.fn_set_updated_at();

ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own payment orders" ON public.payment_orders;
CREATE POLICY "Users can view their own payment orders" ON public.payment_orders FOR SELECT USING (auth.uid() = user_id);

ALTER TABLE public.entitlements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own entitlement" ON public.entitlements;
CREATE POLICY "Users can view their own entitlement" ON public.entitlements FOR SELECT USING (auth.uid() = user_id);

ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;

-- Write access to billing tables is service-role only (no INSERT/UPDATE/DELETE policies).
REVOKE ALL ON TABLE public.payment_events FROM anon, authenticated;
GRANT SELECT ON TABLE public.payment_orders TO authenticated;
GRANT SELECT ON TABLE public.entitlements TO authenticated;
GRANT ALL ON TABLE public.payment_orders TO service_role;
GRANT ALL ON TABLE public.entitlements TO service_role;
GRANT ALL ON TABLE public.payment_events TO service_role;

-- ── Split Bill ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.split_bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  merchant_name text,
  receipt_date date,
  subtotal numeric(15,2) NOT NULL DEFAULT 0,
  tax_amount numeric(15,2) NOT NULL DEFAULT 0,
  service_amount numeric(15,2) NOT NULL DEFAULT 0,
  discount_amount numeric(15,2) NOT NULL DEFAULT 0,
  other_fee numeric(15,2) NOT NULL DEFAULT 0,
  total numeric(15,2) NOT NULL DEFAULT 0,
  payer_participant_id uuid,
  notes text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('draft','active','settled')),
  recorded_transaction_id uuid REFERENCES public.transactions(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_split_bills_user_created ON public.split_bills(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.split_bill_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  split_bill_id uuid NOT NULL REFERENCES public.split_bills(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  contact text,
  contact_type text CHECK (contact_type IN ('whatsapp','email')),
  is_owner boolean NOT NULL DEFAULT false,
  paid boolean NOT NULL DEFAULT false,
  paid_at timestamptz,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_split_bill_participants_bill ON public.split_bill_participants(split_bill_id);

CREATE TABLE IF NOT EXISTS public.split_bill_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  split_bill_id uuid NOT NULL REFERENCES public.split_bills(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  quantity numeric(10,2) NOT NULL DEFAULT 1,
  unit_price numeric(15,2) NOT NULL DEFAULT 0,
  total_price numeric(15,2) NOT NULL DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_split_bill_items_bill ON public.split_bill_items(split_bill_id);

CREATE TABLE IF NOT EXISTS public.split_bill_item_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  split_bill_id uuid NOT NULL REFERENCES public.split_bills(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.split_bill_items(id) ON DELETE CASCADE,
  participant_id uuid NOT NULL REFERENCES public.split_bill_participants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (item_id, participant_id)
);
CREATE INDEX IF NOT EXISTS idx_split_bill_shares_bill ON public.split_bill_item_shares(split_bill_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'split_bills_payer_participant_fk'
  ) THEN
    ALTER TABLE public.split_bills
      ADD CONSTRAINT split_bills_payer_participant_fk
      FOREIGN KEY (payer_participant_id) REFERENCES public.split_bill_participants(id) ON DELETE SET NULL;
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_split_bills_updated_at ON public.split_bills;
CREATE TRIGGER trg_split_bills_updated_at
BEFORE UPDATE ON public.split_bills
FOR EACH ROW EXECUTE FUNCTION public.fn_set_updated_at();

ALTER TABLE public.split_bills ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage their own split bills" ON public.split_bills;
CREATE POLICY "Users can manage their own split bills" ON public.split_bills FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.split_bill_participants ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage their own split bill participants" ON public.split_bill_participants;
CREATE POLICY "Users can manage their own split bill participants" ON public.split_bill_participants FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.split_bill_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage their own split bill items" ON public.split_bill_items;
CREATE POLICY "Users can manage their own split bill items" ON public.split_bill_items FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.split_bill_item_shares ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage their own split bill shares" ON public.split_bill_item_shares;
CREATE POLICY "Users can manage their own split bill shares" ON public.split_bill_item_shares FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.split_bills TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.split_bill_participants TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.split_bill_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.split_bill_item_shares TO authenticated;
GRANT ALL ON TABLE public.split_bills, public.split_bill_participants, public.split_bill_items, public.split_bill_item_shares TO service_role;
REVOKE ALL ON TABLE public.split_bills, public.split_bill_participants, public.split_bill_items, public.split_bill_item_shares FROM anon;
