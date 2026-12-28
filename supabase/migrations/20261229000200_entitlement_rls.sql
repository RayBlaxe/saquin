-- ==============================================================================
-- SaquIn — Tutup celah paywall di level database.
-- User yang sudah login tapi belum membayar tetap bisa memanggil Supabase REST
-- langsung dengan JWT miliknya. Semua policy data kini mensyaratkan
-- `public.is_entitled()` (true bila ada entitlement aktif untuk auth.uid()).
--
-- Pengecualian:
--  - profiles: SELECT/INSERT/UPDATE own tetap (dibutuhkan saat login/daftar).
--  - entitlements & payment_orders: SELECT own tetap (dibutuhkan halaman billing).
--  - accounts INSERT: tetap boleh tanpa entitlement agar seed akun saat daftar jalan;
--    SELECT/UPDATE/DELETE tetap digate. Data tidak berguna sebelum bayar.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.is_entitled()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.entitlements e
    WHERE e.user_id = auth.uid()
      AND (e.expires_at IS NULL OR e.expires_at > now())
  );
$$;

REVOKE ALL ON FUNCTION public.is_entitled() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_entitled() TO authenticated;

-- Helper: recreate a policy with the entitlement gate.
-- accounts ---------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view their own accounts." ON public.accounts;
CREATE POLICY "Users can view their own accounts." ON public.accounts FOR SELECT USING (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can insert their own accounts." ON public.accounts;
CREATE POLICY "Users can insert their own accounts." ON public.accounts FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update their own accounts." ON public.accounts;
CREATE POLICY "Users can update their own accounts." ON public.accounts FOR UPDATE USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can delete their own accounts." ON public.accounts;
CREATE POLICY "Users can delete their own accounts." ON public.accounts FOR DELETE USING (auth.uid() = user_id AND public.is_entitled());

-- transactions -----------------------------------------------------------
DROP POLICY IF EXISTS "Users can view their own transactions." ON public.transactions;
CREATE POLICY "Users can view their own transactions." ON public.transactions FOR SELECT USING (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can insert their own transactions." ON public.transactions;
CREATE POLICY "Users can insert their own transactions." ON public.transactions FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can update their own transactions." ON public.transactions;
CREATE POLICY "Users can update their own transactions." ON public.transactions FOR UPDATE USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can delete their own transactions." ON public.transactions;
CREATE POLICY "Users can delete their own transactions." ON public.transactions FOR DELETE USING (auth.uid() = user_id AND public.is_entitled());

-- budgets ----------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view their own budgets." ON public.budgets;
CREATE POLICY "Users can view their own budgets." ON public.budgets FOR SELECT USING (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can insert their own budgets." ON public.budgets;
CREATE POLICY "Users can insert their own budgets." ON public.budgets FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can update their own budgets." ON public.budgets;
CREATE POLICY "Users can update their own budgets." ON public.budgets FOR UPDATE USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can delete their own budgets." ON public.budgets;
CREATE POLICY "Users can delete their own budgets." ON public.budgets FOR DELETE USING (auth.uid() = user_id AND public.is_entitled());

-- goals ------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view their own goals." ON public.goals;
CREATE POLICY "Users can view their own goals." ON public.goals FOR SELECT USING (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can insert their own goals." ON public.goals;
CREATE POLICY "Users can insert their own goals." ON public.goals FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can update their own goals." ON public.goals;
CREATE POLICY "Users can update their own goals." ON public.goals FOR UPDATE USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can delete their own goals." ON public.goals;
CREATE POLICY "Users can delete their own goals." ON public.goals FOR DELETE USING (auth.uid() = user_id AND public.is_entitled());

-- assets -----------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view their own assets." ON public.assets;
CREATE POLICY "Users can view their own assets." ON public.assets FOR SELECT USING (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can insert their own assets." ON public.assets;
CREATE POLICY "Users can insert their own assets." ON public.assets FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can update their own assets." ON public.assets;
CREATE POLICY "Users can update their own assets." ON public.assets FOR UPDATE USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can delete their own assets." ON public.assets;
CREATE POLICY "Users can delete their own assets." ON public.assets FOR DELETE USING (auth.uid() = user_id AND public.is_entitled());

-- table-level FOR ALL tables ---------------------------------------------
DROP POLICY IF EXISTS "Users can manage their own chat messages" ON public.chat_messages;
CREATE POLICY "Users can manage their own chat messages" ON public.chat_messages FOR ALL USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());

DROP POLICY IF EXISTS "Users can manage their own AI rules" ON public.user_ai_rules;
CREATE POLICY "Users can manage their own AI rules" ON public.user_ai_rules FOR ALL USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());

DROP POLICY IF EXISTS "Users can manage their own categories" ON public.user_categories;
CREATE POLICY "Users can manage their own categories" ON public.user_categories FOR ALL USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());

DROP POLICY IF EXISTS "Users can manage their own personal liabilities" ON public.personal_liabilities;
CREATE POLICY "Users can manage their own personal liabilities" ON public.personal_liabilities FOR ALL USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());

DROP POLICY IF EXISTS "Users can manage their own recurring bills" ON public.recurring_bills;
CREATE POLICY "Users can manage their own recurring bills" ON public.recurring_bills FOR ALL USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());

DROP POLICY IF EXISTS "Users can manage their own bill payments" ON public.bill_payments;
CREATE POLICY "Users can manage their own bill payments" ON public.bill_payments FOR ALL USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());

DROP POLICY IF EXISTS "Users can view their own settings" ON public.user_settings;
CREATE POLICY "Users can view their own settings" ON public.user_settings FOR SELECT USING (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can insert their own settings" ON public.user_settings;
CREATE POLICY "Users can insert their own settings" ON public.user_settings FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_entitled());
DROP POLICY IF EXISTS "Users can update their own settings" ON public.user_settings;
CREATE POLICY "Users can update their own settings" ON public.user_settings FOR UPDATE USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());

-- split bill -------------------------------------------------------------
DROP POLICY IF EXISTS "Users can manage their own split bills" ON public.split_bills;
CREATE POLICY "Users can manage their own split bills" ON public.split_bills FOR ALL USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());

DROP POLICY IF EXISTS "Users can manage their own split bill participants" ON public.split_bill_participants;
CREATE POLICY "Users can manage their own split bill participants" ON public.split_bill_participants FOR ALL USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());

DROP POLICY IF EXISTS "Users can manage their own split bill items" ON public.split_bill_items;
CREATE POLICY "Users can manage their own split bill items" ON public.split_bill_items FOR ALL USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());

DROP POLICY IF EXISTS "Users can manage their own split bill shares" ON public.split_bill_item_shares;
CREATE POLICY "Users can manage their own split bill shares" ON public.split_bill_item_shares FOR ALL USING (auth.uid() = user_id AND public.is_entitled()) WITH CHECK (auth.uid() = user_id AND public.is_entitled());
