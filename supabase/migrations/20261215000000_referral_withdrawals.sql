-- Atomic Referral Wallet Withdrawal Request RPC
-- Reserves requested amount on public.payments.dashboard_notes (__dcw_portal_meta__)
-- inside a row-locked transaction to prevent concurrent / duplicate withdrawals.

CREATE OR REPLACE FUNCTION public.client_submit_withdrawal_request(
  p_portal_uid text,
  p_request jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.payments%ROWTYPE;
  v_notes jsonb;
  v_elem jsonb;
  v_idx int;
  v_meta_idx int := -1;
  v_meta jsonb := '{}'::jsonb;
  v_earnings jsonb := '{}'::jsonb;
  v_withdrawals jsonb := '[]'::jsonb;
  v_redeemable numeric := 0;
  v_amount numeric := COALESCE((p_request->>'amount')::numeric, 0);
  v_has_active boolean := false;
  v_next_notes jsonb := '[]'::jsonb;
BEGIN
  IF v_amount < 100 THEN
    RAISE EXCEPTION 'Minimum withdrawal amount is 100';
  END IF;

  -- Lock the matching active portal row to prevent concurrent double-spend
  SELECT *
  INTO v_row
  FROM public.payments
  WHERE status = 'active'
    AND (portal_uid = p_portal_uid OR id::text = p_portal_uid OR slug = p_portal_uid)
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Client portal not found';
  END IF;

  v_notes := COALESCE(v_row.dashboard_notes, '[]'::jsonb);

  FOR v_idx IN 0 .. GREATEST(jsonb_array_length(v_notes) - 1, -1) LOOP
    v_elem := v_notes -> v_idx;
    IF v_elem->>'title' = '__dcw_portal_meta__' THEN
      v_meta_idx := v_idx;
      BEGIN
        v_meta := COALESCE((v_elem->>'body')::jsonb, '{}'::jsonb);
      EXCEPTION WHEN OTHERS THEN
        v_meta := '{}'::jsonb;
      END;
    END IF;
  END LOOP;

  v_earnings := COALESCE(v_meta->'referral_earnings', '{}'::jsonb);
  v_redeemable := COALESCE((v_earnings->>'redeemable_amount')::numeric, 0);
  v_withdrawals := COALESCE(v_earnings->'withdrawals', '[]'::jsonb);

  IF v_amount > v_redeemable THEN
    RAISE EXCEPTION 'Requested amount exceeds available balance';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(v_withdrawals) AS w
    WHERE upper(COALESCE(w->>'status', '')) IN ('PENDING', 'APPROVED', 'PROCESSING')
  ) INTO v_has_active;

  IF v_has_active THEN
    RAISE EXCEPTION 'An active withdrawal request is already in progress';
  END IF;

  -- Reserve amount & prepend new PENDING withdrawal request
  v_earnings := jsonb_set(v_earnings, '{redeemable_amount}', to_jsonb(v_redeemable - v_amount), true);
  v_earnings := jsonb_set(v_earnings, '{withdrawals}', jsonb_build_array(p_request) || v_withdrawals, true);
  v_meta := jsonb_set(v_meta, '{referral_earnings}', v_earnings, true);

  IF v_meta_idx >= 0 THEN
    v_next_notes := jsonb_set(
      v_notes,
      ARRAY[v_meta_idx::text, 'body'],
      to_jsonb(v_meta::text),
      true
    );
  ELSE
    v_next_notes := v_notes || jsonb_build_array(
      jsonb_build_object(
        'title', '__dcw_portal_meta__',
        'body', v_meta::text,
        'tone', 'info'
      )
    );
  END IF;

  UPDATE public.payments
  SET dashboard_notes = v_next_notes,
      updated_at = now()
  WHERE id = v_row.id;

  RETURN v_earnings;
END;
$$;

REVOKE ALL ON FUNCTION public.client_submit_withdrawal_request(text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.client_submit_withdrawal_request(text, jsonb) TO anon, authenticated, service_role;
