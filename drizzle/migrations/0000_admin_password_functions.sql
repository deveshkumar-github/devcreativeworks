CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE TABLE public.admin_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  password_hash text NOT NULL
);
GRANT ALL ON public.admin_settings TO service_role;
ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;
INSERT INTO public.admin_settings (id, password_hash) VALUES (1, extensions.crypt('1234', extensions.gen_salt('bf')));

CREATE TABLE public.upload_tickets (
  path text PRIMARY KEY,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '10 minutes'
);
GRANT ALL ON public.upload_tickets TO service_role;
ALTER TABLE public.upload_tickets ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.admin_check(p_password text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_settings WHERE password_hash = extensions.crypt(p_password, password_hash));
$$;

CREATE OR REPLACE FUNCTION public._admin_guard(p_password text, p_table text)
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.admin_check(p_password) THEN RAISE EXCEPTION 'Invalid admin password'; END IF;
  IF p_table IS NOT NULL AND p_table NOT IN ('projects','services','testimonials','contacts','client_logos','payments','sessions','referrals','referrers') THEN
    RAISE EXCEPTION 'Table not allowed';
  END IF;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_list(p_password text, p_table text, p_order text DEFAULT 'created_at', p_asc boolean DEFAULT false, p_filter_col text DEFAULT NULL, p_filter_val text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE res jsonb; where_sql text := ''; order_sql text := '';
BEGIN
  PERFORM public._admin_guard(p_password, p_table);
  IF p_order IS NOT NULL AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name=p_table AND column_name=p_order) THEN
    order_sql := format(' ORDER BY %I %s', p_order, CASE WHEN p_asc THEN 'ASC' ELSE 'DESC' END);
  END IF;
  IF p_filter_col IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name=p_table AND column_name=p_filter_col) THEN
      RAISE EXCEPTION 'Unknown column';
    END IF;
    where_sql := format(' WHERE %I::text = $1', p_filter_col);
  END IF;
  EXECUTE format('SELECT COALESCE(jsonb_agg(to_jsonb(t.*)), ''[]''::jsonb) FROM (SELECT * FROM public.%I%s%s) t', p_table, where_sql, order_sql)
    INTO res USING p_filter_val;
  RETURN res;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_upsert(p_password text, p_table text, p_row jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cols text; upd text; res jsonb;
BEGIN
  PERFORM public._admin_guard(p_password, p_table);
  SELECT string_agg(quote_ident(k), ','), string_agg(CASE WHEN k <> 'id' THEN format('%I = EXCLUDED.%I', k, k) END, ',')
    INTO cols, upd
  FROM jsonb_object_keys(p_row) k
  WHERE EXISTS (SELECT 1 FROM information_schema.columns c WHERE c.table_schema='public' AND c.table_name=p_table AND c.column_name=k);
  IF cols IS NULL THEN RAISE EXCEPTION 'No valid columns'; END IF;
  IF upd IS NULL THEN upd := 'id = EXCLUDED.id'; END IF;
  EXECUTE format('INSERT INTO public.%I AS t (%s) SELECT %s FROM jsonb_populate_record(NULL::public.%I, $1) ON CONFLICT (id) DO UPDATE SET %s RETURNING to_jsonb(t.*)',
    p_table, cols, cols, p_table, upd) INTO res USING p_row;
  RETURN res;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_delete(p_password text, p_table text, p_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._admin_guard(p_password, p_table);
  EXECUTE format('DELETE FROM public.%I WHERE id = $1', p_table) USING p_id;
  RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_create_upload(p_password text, p_path text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._admin_guard(p_password, NULL);
  IF p_path !~ '^uploads/[A-Za-z0-9._-]+$' THEN RAISE EXCEPTION 'Invalid path'; END IF;
  DELETE FROM public.upload_tickets WHERE expires_at < now();
  INSERT INTO public.upload_tickets (path) VALUES (p_path) ON CONFLICT (path) DO NOTHING;
  RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public.media_upload_allowed(p_name text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.upload_tickets WHERE path = p_name AND expires_at > now());
$$;

REVOKE ALL ON FUNCTION public.admin_check(text), public._admin_guard(text, text), public.admin_list(text, text, text, boolean, text, text),
  public.admin_upsert(text, text, jsonb), public.admin_delete(text, text, uuid), public.admin_create_upload(text, text), public.media_upload_allowed(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_check(text), public.admin_list(text, text, text, boolean, text, text),
  public.admin_upsert(text, text, jsonb), public.admin_delete(text, text, uuid), public.admin_create_upload(text, text), public.media_upload_allowed(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public._admin_guard(text, text) TO service_role;

CREATE POLICY "Ticketed media uploads" ON storage.objects FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'media' AND public.media_upload_allowed(name));