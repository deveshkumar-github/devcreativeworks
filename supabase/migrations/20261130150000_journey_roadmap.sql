-- Project Journey Roadmap & Client Video Upload Support
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS journey_roadmap jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Ensure media storage bucket supports video uploads alongside images (up to 50MB)
UPDATE storage.buckets
SET
  file_size_limit = GREATEST(COALESCE(file_size_limit, 0), 52428800),
  allowed_mime_types = NULL
WHERE id = 'media';

-- Allow clients with an unlocked Feedback & Video Submission stage to obtain an upload ticket
CREATE OR REPLACE FUNCTION public.client_create_video_upload(p_portal_uid text, p_path text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_row public.payments%ROWTYPE;
  v_meta jsonb := '{}'::jsonb;
  v_stages jsonb := '[]'::jsonb;
  v_stage jsonb;
  v_locked boolean := true;
BEGIN
  IF p_path !~ '^uploads/[A-Za-z0-9._-]+$' THEN
    RAISE EXCEPTION 'Invalid upload path';
  END IF;

  SELECT * INTO v_row
  FROM public.payments p
  WHERE p.status = 'active'
    AND (p.portal_uid = p_portal_uid OR p.id::text = p_portal_uid OR p.slug = p_portal_uid)
  LIMIT 1;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Client portal not found';
  END IF;

  IF jsonb_array_length(COALESCE(v_row.journey_roadmap, '[]'::jsonb)) > 0 THEN
    v_stages := v_row.journey_roadmap;
  ELSE
    SELECT (elem->>'body')::jsonb INTO v_meta
    FROM jsonb_array_elements(COALESCE(v_row.dashboard_notes, '[]'::jsonb)) elem
    WHERE elem->>'title' = '__dcw_portal_meta__'
    LIMIT 1;
    v_stages := COALESCE(v_meta->'journey_stages', '[]'::jsonb);
  END IF;

  SELECT s INTO v_stage
  FROM jsonb_array_elements(v_stages) s
  WHERE s->>'key' = 'feedback_video'
  LIMIT 1;

  IF v_stage IS NOT NULL THEN
    v_locked := COALESCE((v_stage->>'locked')::boolean, true);
  END IF;

  IF v_locked THEN
    RAISE EXCEPTION 'Feedback & Video Submission stage is currently locked';
  END IF;

  DELETE FROM public.upload_tickets WHERE expires_at < now();
  INSERT INTO public.upload_tickets (path) VALUES (p_path) ON CONFLICT (path) DO NOTHING;
  RETURN true;
END; $$;

-- Allow clients to submit unlocked Journey Roadmap stages (Feedback & Video, Agreement & Approval)
CREATE OR REPLACE FUNCTION public.client_submit_journey_stage(p_portal_uid text, p_stage_key text, p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_row public.payments%ROWTYPE;
  v_notes jsonb;
  v_meta jsonb := '{}'::jsonb;
  v_stages jsonb := '[]'::jsonb;
  v_new_stages jsonb := '[]'::jsonb;
  v_stage jsonb;
  v_found boolean := false;
  v_locked boolean := true;
  v_new_notes jsonb := '[]'::jsonb;
  v_elem jsonb;
BEGIN
  IF p_stage_key NOT IN ('feedback_video', 'agreement_approval') THEN
    RAISE EXCEPTION 'Stage cannot be modified by client';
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

  IF jsonb_array_length(COALESCE(v_row.journey_roadmap, '[]'::jsonb)) > 0 THEN
    v_stages := v_row.journey_roadmap;
  ELSE
    v_stages := COALESCE(v_meta->'journey_stages', '[]'::jsonb);
  END IF;

  FOR v_stage IN SELECT * FROM jsonb_array_elements(v_stages)
  LOOP
    IF v_stage->>'key' = p_stage_key THEN
      v_found := true;
      v_locked := COALESCE((v_stage->>'locked')::boolean, true);
      IF v_locked THEN
        RAISE EXCEPTION 'This stage is currently locked by the admin';
      END IF;
      v_stage := v_stage || p_payload || jsonb_build_object(
        'status', 'completed',
        'completed_at', now(),
        'updated_at', now()
      );
    END IF;
    v_new_stages := v_new_stages || jsonb_build_array(v_stage);
  END LOOP;

  IF NOT v_found THEN
    RAISE EXCEPTION 'Stage not initialized';
  END IF;

  v_meta := COALESCE(v_meta, '{}'::jsonb) || jsonb_build_object('journey_stages', v_new_stages);

  FOR v_elem IN SELECT * FROM jsonb_array_elements(v_notes)
  LOOP
    IF v_elem->>'title' <> '__dcw_portal_meta__' THEN
      v_new_notes := v_new_notes || jsonb_build_array(v_elem);
    END IF;
  END LOOP;
  v_new_notes := v_new_notes || jsonb_build_array(jsonb_build_object(
    'title', '__dcw_portal_meta__',
    'body', v_meta::text,
    'tone', 'info'
  ));

  UPDATE public.payments
  SET journey_roadmap = v_new_stages,
      dashboard_notes = v_new_notes
  WHERE id = v_row.id;

  RETURN v_new_stages;
END; $$;

REVOKE ALL ON FUNCTION public.client_create_video_upload(text, text), public.client_submit_journey_stage(text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.client_create_video_upload(text, text), public.client_submit_journey_stage(text, text, jsonb) TO anon, authenticated, service_role;
