-- Client Referral Management System Migration
-- Extends existing referrals & payments tables and adds referral_codes, referral_notes, and secure RPCs.

-- 1. Extend payments with native referral code tracking (optional lookup acceleration)
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS portal_uid text UNIQUE,
  ADD COLUMN IF NOT EXISTS client_phone text,
  ADD COLUMN IF NOT EXISTS referral_code text UNIQUE,
  ADD COLUMN IF NOT EXISTS referral_created_at timestamptz DEFAULT now();

-- 2. Dedicated referral_codes table linked to client portals (payments)
CREATE TABLE IF NOT EXISTS public.referral_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  referral_code text NOT NULL UNIQUE,
  referral_url text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.referral_codes TO anon, authenticated;
GRANT ALL ON public.referral_codes TO service_role;
ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public read active referral codes" ON public.referral_codes;
CREATE POLICY "public read active referral codes"
  ON public.referral_codes FOR SELECT
  USING (is_active = true);

-- 3. Extend existing referrals table with all required business & attribution fields
ALTER TABLE public.referrals
  ADD COLUMN IF NOT EXISTS enquiry_id text UNIQUE,
  ADD COLUMN IF NOT EXISTS referrer_client_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS referrer_client_name text,
  ADD COLUMN IF NOT EXISTS business_category text,
  ADD COLUMN IF NOT EXISTS contact_person text,
  ADD COLUMN IF NOT EXISTS mobile_number text,
  ADD COLUMN IF NOT EXISTS whatsapp_number text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS state text,
  ADD COLUMN IF NOT EXISTS interested_services text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS expected_budget text,
  ADD COLUMN IF NOT EXISTS preferred_contact_method text,
  ADD COLUMN IF NOT EXISTS referral_link text,
  ADD COLUMN IF NOT EXISTS landing_page_url text,
  ADD COLUMN IF NOT EXISTS assigned_to text,
  ADD COLUMN IF NOT EXISTS otp_verified boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_referrals_enquiry_id ON public.referrals(enquiry_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referrer_client_id ON public.referrals(referrer_client_id);
CREATE INDEX IF NOT EXISTS idx_referrals_mobile_number ON public.referrals(mobile_number);

-- 4. Dedicated referral_notes table for internal admin notes timeline
CREATE TABLE IF NOT EXISTS public.referral_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referral_id uuid NOT NULL REFERENCES public.referrals(id) ON DELETE CASCADE,
  admin_id text NOT NULL DEFAULT 'admin',
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.referral_notes TO service_role;
ALTER TABLE public.referral_notes ENABLE ROW LEVEL SECURITY;

-- 5. Update _admin_guard allowlist to include referral_codes & referral_notes
CREATE OR REPLACE FUNCTION public._admin_guard(p_password text, p_table text)
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.admin_check(p_password) THEN RAISE EXCEPTION 'Invalid admin password'; END IF;
  IF p_table IS NOT NULL AND p_table NOT IN (
    'projects','services','testimonials','contacts','client_logos',
    'payments','sessions','referrals','referrers','referral_codes','referral_notes'
  ) THEN
    RAISE EXCEPTION 'Table not allowed';
  END IF;
END; $$;

-- 6. Secure RPC for Client Portal to read ONLY its own referrals (never another client's)
CREATE OR REPLACE FUNCTION public.client_portal_referrals(p_portal_uid text, p_referral_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_payment_id uuid;
  v_res jsonb;
BEGIN
  SELECT p.id INTO v_payment_id
  FROM public.payments p
  WHERE p.status = 'active'
    AND (p.portal_uid = p_portal_uid OR p.id::text = p_portal_uid OR p.slug = p_portal_uid)
  LIMIT 1;

  IF v_payment_id IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(r.*) ORDER BY r.created_at DESC), '[]'::jsonb)
  INTO v_res
  FROM public.referrals r
  WHERE r.referrer_client_id = v_payment_id
     OR (p_referral_code IS NOT NULL AND p_referral_code <> '' AND upper(r.referrer_code) = upper(p_referral_code));

  RETURN v_res;
END; $$;

-- 7. Secure RPC for Public Referral submission with duplicate guard
CREATE OR REPLACE FUNCTION public.check_referral_duplicate(p_mobile text, p_email text DEFAULT NULL)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.referrals r
    WHERE r.created_at > now() - interval '30 days'
      AND (
        (p_mobile IS NOT NULL AND p_mobile <> '' AND regexp_replace(coalesce(r.mobile_number, r.whatsapp, ''), '\D', '', 'g') = regexp_replace(p_mobile, '\D', '', 'g'))
        OR (p_email IS NOT NULL AND p_email <> '' AND lower(coalesce(r.email, '')) = lower(p_email))
      )
  );
$$;

REVOKE ALL ON FUNCTION public.client_portal_referrals(text, text), public.check_referral_duplicate(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.client_portal_referrals(text, text), public.check_referral_duplicate(text, text) TO anon, authenticated, service_role;
