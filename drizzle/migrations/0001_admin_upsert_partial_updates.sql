CREATE OR REPLACE FUNCTION public.admin_upsert(p_password text, p_table text, p_row jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cols text; upd text; res jsonb; exists_row boolean := false;
BEGIN
  PERFORM public._admin_guard(p_password, p_table);
  SELECT string_agg(quote_ident(k), ','), string_agg(CASE WHEN k <> 'id' THEN format('%I = r.%I', k, k) END, ',')
    INTO cols, upd
  FROM jsonb_object_keys(p_row) k
  WHERE EXISTS (SELECT 1 FROM information_schema.columns c WHERE c.table_schema='public' AND c.table_name=p_table AND c.column_name=k);
  IF cols IS NULL THEN RAISE EXCEPTION 'No valid columns'; END IF;
  IF p_row ? 'id' AND p_row->>'id' IS NOT NULL THEN
    EXECUTE format('SELECT EXISTS (SELECT 1 FROM public.%I WHERE id = ($1->>''id'')::uuid)', p_table) INTO exists_row USING p_row;
  END IF;
  IF exists_row THEN
    IF upd IS NULL THEN
      EXECUTE format('SELECT to_jsonb(t.*) FROM public.%I t WHERE id = ($1->>''id'')::uuid', p_table) INTO res USING p_row;
    ELSE
      EXECUTE format('UPDATE public.%I AS t SET %s FROM jsonb_populate_record(NULL::public.%I, $1) r WHERE t.id = r.id RETURNING to_jsonb(t.*)',
        p_table, upd, p_table) INTO res USING p_row;
    END IF;
  ELSE
    EXECUTE format('INSERT INTO public.%I AS t (%s) SELECT %s FROM jsonb_populate_record(NULL::public.%I, $1) RETURNING to_jsonb(t.*)',
      p_table, cols, cols, p_table) INTO res USING p_row;
  END IF;
  RETURN res;
END; $$;