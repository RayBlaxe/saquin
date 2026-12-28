-- ==============================================================================
-- SaquIn — Kuota AI harian, profil privat, dan INSERT accounts ikut paywall.
--
-- Deploy kode aplikasinya bersama migrasi ini: akun default kini dibuat oleh
-- POST /api/auth/register dengan service role, bukan lagi oleh browser user.
-- ==============================================================================

-- profiles: hanya pemiliknya yang boleh membaca -----------------------------------
DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON public.profiles;
-- Nama policy yang sama dari migrasi lama (20261222); policy SELECT digabung dengan OR.
DROP POLICY IF EXISTS "Public profiles are viewable by authenticated users." ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);

-- accounts: INSERT kini juga mensyaratkan entitlement -----------------------------
DROP POLICY IF EXISTS "Users can insert their own accounts." ON public.accounts;
CREATE POLICY "Users can insert their own accounts." ON public.accounts FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_entitled());

-- ai_usage: pemakaian AI per user, per hari (WIB), per jenis ----------------------
CREATE TABLE IF NOT EXISTS public.ai_usage (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day date NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Jakarta')::date),
  kind text NOT NULL,
  count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day, kind)
);
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ai_usage FROM anon, authenticated;
GRANT ALL ON TABLE public.ai_usage TO service_role;

-- Catat satu pemakaian. True selama jumlah hari ini belum melewati p_limit.
CREATE OR REPLACE FUNCTION public.consume_ai_quota(p_user_id uuid, p_kind text, p_limit integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_day date := (pg_catalog.now() AT TIME ZONE 'Asia/Jakarta')::date;
  v_count integer;
BEGIN
  IF p_user_id IS NULL OR p_limit <= 0 THEN
    RETURN false;
  END IF;

  INSERT INTO public.ai_usage(user_id, day, kind, count)
  VALUES (p_user_id, v_day, p_kind, 1)
  ON CONFLICT (user_id, day, kind) DO UPDATE SET count = public.ai_usage.count + 1
  RETURNING count INTO v_count;

  RETURN v_count <= p_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_ai_quota(uuid, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_quota(uuid, text, integer) TO service_role;
