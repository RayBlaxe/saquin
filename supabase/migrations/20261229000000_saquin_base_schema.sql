-- ==============================================================================
-- SaquIn — Base schema (consolidated from the previous production schema + all
-- earlier incremental migrations, cleaned up for a fresh project).
-- Safe to run once on a brand-new project; every statement is idempotent.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ── profiles ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username varchar(50) NOT NULL UNIQUE,
  email varchar(255),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ── accounts ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  account_name varchar(50) NOT NULL,
  current_balance numeric(15,2) NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT accounts_user_id_account_name_key UNIQUE (user_id, account_name)
);

-- ── transactions ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  transaction_date date NOT NULL,
  source_account text NOT NULL,
  destination_account text,
  flow_type text CHECK (flow_type IN ('EXPENSE','INCOME','TRANSFER_INTERNAL')),
  category text NOT NULL,
  subcategory text,
  amount numeric(15,2) NOT NULL,
  merchant_name text,
  description text,
  raw_prompt text,
  transaction_id text,
  audit_flow_type text,
  payment_channel text,
  status varchar(50) DEFAULT 'SUCCESS',
  needs_clarification varchar(50) DEFAULT 'NO',
  audit_note text
);

-- ── budgets ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  month_year varchar(7) NOT NULL,
  category text NOT NULL,
  limit_amount numeric(15,2) NOT NULL,
  CONSTRAINT budgets_user_id_month_year_category_key UNIQUE (user_id, month_year, category)
);

-- ── goals ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title varchar(100) NOT NULL,
  target_amount numeric(15,2) NOT NULL,
  current_amount numeric(15,2) NOT NULL DEFAULT 0,
  deadline date,
  category varchar(50) NOT NULL DEFAULT 'DREAM' CHECK (category IN ('EMERGENCY','ASSET','DREAM','EDUCATION','TRAVEL','OTHER')),
  icon varchar(50) NOT NULL DEFAULT '🎯',
  is_achieved boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ── assets ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  asset_name varchar(100) NOT NULL,
  asset_type varchar(20) NOT NULL CHECK (asset_type IN ('LIKUID','TETAP','INVESTASI','SAHAM')),
  value numeric(15,2) NOT NULL DEFAULT 0,
  account_id uuid REFERENCES public.accounts(id) ON DELETE SET NULL,
  notes text,
  status text NOT NULL DEFAULT 'AKTIF' CHECK (status IN ('AKTIF','TERJUAL','DILIKUIDASI')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ── chat_messages ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user','assistant','system')),
  type text DEFAULT 'TEXT',
  content text NOT NULL,
  draft jsonb,
  saved boolean DEFAULT false,
  drafts jsonb,
  drafts_saved jsonb,
  created_at timestamptz DEFAULT now()
);

-- ── user_ai_rules ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_ai_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  rules_text text NOT NULL DEFAULT '',
  updated_at timestamptz DEFAULT now()
);

-- ── user_categories ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  emoji text NOT NULL DEFAULT '📦',
  color text NOT NULL DEFAULT '#6B7280',
  parent_category text,
  budget_bucket text CHECK (budget_bucket IN ('needs','wants','savings')),
  sort_order int DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, name)
);

-- ── personal_liabilities ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.personal_liabilities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  creditor_name text NOT NULL,
  title text NOT NULL,
  principal_amount numeric(15,2) NOT NULL,
  remaining_amount numeric(15,2) NOT NULL,
  due_date_label text,
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','PAID')),
  source_account text DEFAULT 'BCA',
  notes text,
  settled_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ── recurring_bills ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.recurring_bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  provider text NOT NULL,
  bill_type text NOT NULL CHECK (bill_type IN ('UTILITY','TELECOM','SUBSCRIPTION','CREDIT_CARD','PAY_LATER','INSURANCE','LOAN','OTHER')),
  amount numeric(15,2) NOT NULL CHECK (amount >= 0),
  cycle text NOT NULL DEFAULT 'MONTHLY' CHECK (cycle IN ('WEEKLY','MONTHLY','QUARTERLY','SEMIANNUAL','YEARLY','ONE_TIME')),
  due_date date NOT NULL,
  reminder_days_before integer NOT NULL DEFAULT 3,
  autopay boolean NOT NULL DEFAULT false,
  source_account text,
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','PAUSED','DONE')),
  notes text,
  last_paid_at timestamptz,
  last_paid_amount numeric(15,2),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ── bill_payments ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.bill_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  bill_id uuid NOT NULL REFERENCES public.recurring_bills(id) ON DELETE CASCADE,
  period date NOT NULL,
  amount numeric(15,2) NOT NULL CHECK (amount >= 0),
  paid_at timestamptz NOT NULL DEFAULT now(),
  transaction_id uuid,
  notes text,
  created_at timestamptz DEFAULT now()
);

-- ── user_settings ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  custom_baseline bigint CHECK (custom_baseline IS NULL OR custom_baseline > 0),
  daily_food_limit bigint CHECK (daily_food_limit IS NULL OR daily_food_limit >= 0),
  last_used_account text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ── Indexes ───────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON public.transactions(user_id, transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_budgets_user ON public.budgets(user_id);
CREATE INDEX IF NOT EXISTS idx_goals_user ON public.goals(user_id);
CREATE INDEX IF NOT EXISTS idx_assets_user ON public.assets(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user_created ON public.chat_messages(user_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_user_categories_user ON public.user_categories(user_id, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_personal_liabilities_user ON public.personal_liabilities(user_id, status);
CREATE INDEX IF NOT EXISTS idx_recurring_bills_user_status_due ON public.recurring_bills(user_id, status, due_date);
CREATE INDEX IF NOT EXISTS idx_bill_payments_user_paid_at ON public.bill_payments(user_id, paid_at DESC);
CREATE INDEX IF NOT EXISTS idx_bill_payments_bill_id ON public.bill_payments(bill_id);

-- ── Functions ─────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.mutate_balance_for_user(p_user_id uuid, p_account_name character varying, p_delta numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    UPDATE public.accounts
    SET current_balance = current_balance + p_delta,
        updated_at = pg_catalog.now()
    WHERE account_name = p_account_name
      AND (user_id = p_user_id OR (p_user_id IS NULL AND user_id IS NULL));
END;
$$;

CREATE OR REPLACE FUNCTION public.mutate_balance(p_account_name character varying, p_delta numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    PERFORM public.mutate_balance_for_user(auth.uid(), p_account_name, p_delta);
END;
$$;

CREATE OR REPLACE FUNCTION public.mutate_balance(p_account_name character varying, p_delta numeric, p_user_id uuid DEFAULT auth.uid())
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    UPDATE public.accounts
    SET current_balance = current_balance + p_delta,
        updated_at      = pg_catalog.now()
    WHERE account_name = p_account_name
      AND (user_id = p_user_id OR (p_user_id IS NULL AND user_id = auth.uid()));
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_sync_account_balance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    -- Rollback previous balance effect on UPDATE or DELETE
    IF (TG_OP = 'DELETE' OR TG_OP = 'UPDATE') THEN
        IF OLD.flow_type = 'EXPENSE' THEN
            PERFORM public.mutate_balance_for_user(OLD.user_id, OLD.source_account, OLD.amount);
        ELSIF OLD.flow_type = 'INCOME' THEN
            PERFORM public.mutate_balance_for_user(OLD.user_id, OLD.source_account, -OLD.amount);
        ELSIF OLD.flow_type = 'TRANSFER_INTERNAL' THEN
            PERFORM public.mutate_balance_for_user(OLD.user_id, OLD.source_account, OLD.amount);
            IF OLD.destination_account IS NOT NULL THEN
                PERFORM public.mutate_balance_for_user(OLD.user_id, OLD.destination_account, -OLD.amount);
            END IF;
        END IF;
    END IF;

    -- Apply new balance effect on INSERT or UPDATE
    IF (TG_OP = 'INSERT' OR TG_OP = 'UPDATE') THEN
        IF NEW.flow_type = 'EXPENSE' THEN
            PERFORM public.mutate_balance_for_user(NEW.user_id, NEW.source_account, -NEW.amount);
        ELSIF NEW.flow_type = 'INCOME' THEN
            PERFORM public.mutate_balance_for_user(NEW.user_id, NEW.source_account, NEW.amount);
        ELSIF NEW.flow_type = 'TRANSFER_INTERNAL' THEN
            PERFORM public.mutate_balance_for_user(NEW.user_id, NEW.source_account, -NEW.amount);
            IF NEW.destination_account IS NOT NULL THEN
                PERFORM public.mutate_balance_for_user(NEW.user_id, NEW.destination_account, NEW.amount);
            END IF;
        END IF;
    END IF;

    IF (TG_OP = 'DELETE') THEN
        RETURN OLD;
    ELSE
        RETURN NEW;
    END IF;
END;
$$;

-- ── Triggers ──────────────────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_sync_account_balance ON public.transactions;
CREATE TRIGGER trg_sync_account_balance
AFTER INSERT OR UPDATE OR DELETE ON public.transactions
FOR EACH ROW EXECUTE FUNCTION public.fn_sync_account_balance();

DROP TRIGGER IF EXISTS trg_recurring_bills_updated_at ON public.recurring_bills;
CREATE TRIGGER trg_recurring_bills_updated_at
BEFORE UPDATE ON public.recurring_bills
FOR EACH ROW EXECUTE FUNCTION public.fn_set_updated_at();

DROP TRIGGER IF EXISTS trg_user_settings_updated_at ON public.user_settings;
CREATE TRIGGER trg_user_settings_updated_at
BEFORE UPDATE ON public.user_settings
FOR EACH ROW EXECUTE FUNCTION public.fn_set_updated_at();

-- ── Function privileges (hardening) ───────────────────────────────────────────
REVOKE EXECUTE ON FUNCTION public.mutate_balance_for_user(uuid, character varying, numeric) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mutate_balance(character varying, numeric) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mutate_balance(character varying, numeric, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.fn_sync_account_balance() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.fn_set_updated_at() FROM PUBLIC, anon, authenticated;

-- ── Row Level Security ────────────────────────────────────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON public.profiles;
CREATE POLICY "Profiles are viewable by authenticated users" ON public.profiles FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own accounts." ON public.accounts;
CREATE POLICY "Users can view their own accounts." ON public.accounts FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert their own accounts." ON public.accounts;
CREATE POLICY "Users can insert their own accounts." ON public.accounts FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update their own accounts." ON public.accounts;
CREATE POLICY "Users can update their own accounts." ON public.accounts FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete their own accounts." ON public.accounts;
CREATE POLICY "Users can delete their own accounts." ON public.accounts FOR DELETE USING (auth.uid() = user_id);

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own transactions." ON public.transactions;
CREATE POLICY "Users can view their own transactions." ON public.transactions FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert their own transactions." ON public.transactions;
CREATE POLICY "Users can insert their own transactions." ON public.transactions FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update their own transactions." ON public.transactions;
CREATE POLICY "Users can update their own transactions." ON public.transactions FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete their own transactions." ON public.transactions;
CREATE POLICY "Users can delete their own transactions." ON public.transactions FOR DELETE USING (auth.uid() = user_id);

ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own budgets." ON public.budgets;
CREATE POLICY "Users can view their own budgets." ON public.budgets FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert their own budgets." ON public.budgets;
CREATE POLICY "Users can insert their own budgets." ON public.budgets FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update their own budgets." ON public.budgets;
CREATE POLICY "Users can update their own budgets." ON public.budgets FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete their own budgets." ON public.budgets;
CREATE POLICY "Users can delete their own budgets." ON public.budgets FOR DELETE USING (auth.uid() = user_id);

ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own goals." ON public.goals;
CREATE POLICY "Users can view their own goals." ON public.goals FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert their own goals." ON public.goals;
CREATE POLICY "Users can insert their own goals." ON public.goals FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update their own goals." ON public.goals;
CREATE POLICY "Users can update their own goals." ON public.goals FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete their own goals." ON public.goals;
CREATE POLICY "Users can delete their own goals." ON public.goals FOR DELETE USING (auth.uid() = user_id);

ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own assets." ON public.assets;
CREATE POLICY "Users can view their own assets." ON public.assets FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert their own assets." ON public.assets;
CREATE POLICY "Users can insert their own assets." ON public.assets FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update their own assets." ON public.assets;
CREATE POLICY "Users can update their own assets." ON public.assets FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete their own assets." ON public.assets;
CREATE POLICY "Users can delete their own assets." ON public.assets FOR DELETE USING (auth.uid() = user_id);

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage their own chat messages" ON public.chat_messages;
CREATE POLICY "Users can manage their own chat messages" ON public.chat_messages FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.user_ai_rules ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage their own AI rules" ON public.user_ai_rules;
CREATE POLICY "Users can manage their own AI rules" ON public.user_ai_rules FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.user_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage their own categories" ON public.user_categories;
CREATE POLICY "Users can manage their own categories" ON public.user_categories FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.personal_liabilities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage their own personal liabilities" ON public.personal_liabilities;
CREATE POLICY "Users can manage their own personal liabilities" ON public.personal_liabilities FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.recurring_bills ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage their own recurring bills" ON public.recurring_bills;
CREATE POLICY "Users can manage their own recurring bills" ON public.recurring_bills FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.bill_payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage their own bill payments" ON public.bill_payments;
CREATE POLICY "Users can manage their own bill payments" ON public.bill_payments FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own settings" ON public.user_settings;
CREATE POLICY "Users can view their own settings" ON public.user_settings FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert their own settings" ON public.user_settings;
CREATE POLICY "Users can insert their own settings" ON public.user_settings FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update their own settings" ON public.user_settings;
CREATE POLICY "Users can update their own settings" ON public.user_settings FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── Table privileges ──────────────────────────────────────────────────────────
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.user_settings TO authenticated;
