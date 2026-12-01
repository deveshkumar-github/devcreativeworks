-- Payment Completion Screenshot Uploads for Client Portal
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS payment_proofs jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE OR REPLACE FUNCTION public.client_submit_payment_proof(p_portal_uid text, p_proof jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_row public.payments%ROWTYPE;
  v_notes jsonb;
  v_meta jsonb := '{}'::jsonb;
  v_proofs jsonb := '[]'::jsonb;
  v_new_proof jsonb;
  v_new_notes jsonb := '[]'::jsonb;
  v_elem jsonb;
BEGIN
  IF COALESCE(p_proof->>'screenshot_url', '') = '' THEN
    RAISE EXCEPTION 'Payment screenshot URL is required';
  END IF;

  SELECT * INTO v_row
  FROM public.payments p
  WHERE p.status = 'active'
    AND (p.portal_uid = p_portal_uid OR p.id::text = p_portal_uid OR p.slug = p_portal_uid)
  LIMIT 1;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Client portal not found';
  END IF;

  v_notes := COALESCE(v_row.dashboard_notes, '[]'::jsonb);

  SELECT (elem->>'body')::jsonb INTO v_meta
  FROM jsonb_array_elements(v_notes) elem
  WHERE elem->>'title' = '__dcw_portal_meta__'
  LIMIT 1;
  v_meta := COALESCE(v_meta, '{}'::jsonb);

  IF jsonb_array_length(COALESCE(v_row.payment_proofs, '[]'::jsonb)) > 0 THEN
    v_proofs := v_row.payment_proofs;
  ELSE
    v_proofs := COALESCE(v_meta->'payment_proofs', '[]'::jsonb);
  END IF;

  v_new_proof := jsonb_build_object(
    'id', COALESCE(NULLIF(p_proof->>'id', ''), gen_random_uuid()::text),
    'installment_id', NULLIF(p_proof->>'installment_id', ''),
    'installment_label', COALESCE(NULLIF(p_proof->>'installment_label', ''), 'Payment Transfer'),
    'amount', COALESCE((p_proof->>'amount')::numeric, 0),
    'screenshot_url', p_proof->>'screenshot_url',
    'utr_ref', COALESCE(p_proof->>'utr_ref', ''),
    'note', COALESCE(p_proof->>'note', ''),
    'status', 'pending',
    'admin_note', '',
    'submitted_at', COALESCE(NULLIF(p_proof->>'submitted_at', ''), now()::text),
    'verified_at', NULL
  );

  v_proofs := jsonb_build_array(v_new_proof) || v_proofs;
  v_meta := jsonb_set(v_meta, '{payment_proofs}', v_proofs, true);

  FOR v_elem IN SELECT * FROM jsonb_array_elements(v_notes) LOOP
    IF COALESCE(v_elem->>'title', '') <> '__dcw_portal_meta__' THEN
      v_new_notes := v_new_notes || jsonb_build_array(v_elem);
    END IF;
  END LOOP;

  v_new_notes := v_new_notes || jsonb_build_array(
    jsonb_build_object('title', '__dcw_portal_meta__', 'body', v_meta::text, 'tone', 'info')
  );

  UPDATE public.payments
  SET payment_proofs = v_proofs,
      dashboard_notes = v_new_notes
  WHERE id = v_row.id;

  RETURN v_proofs;
END; $$;

GRANT EXECUTE ON FUNCTION public.client_submit_payment_proof(text, jsonb) TO anon, authenticated;
