DO $migration$
BEGIN
  IF to_regclass('public.oauth_client_resource') IS NOT NULL THEN
    IF to_regclass('public.oauth_binding') IS NOT NULL THEN
      RAISE EXCEPTION 'both_oauth_binding_tables_exist';
    END IF;
    ALTER TABLE public.oauth_client_resource RENAME TO oauth_binding;
  ELSIF to_regclass('public.oauth_binding') IS NULL THEN
    RAISE EXCEPTION 'oauth_binding_table_missing';
  END IF;
END;
$migration$;

ALTER INDEX IF EXISTS public.oauth_client_resource_client_id_idx
  RENAME TO oauth_binding_client_id_idx;
ALTER INDEX IF EXISTS public.oauth_client_resource_resource_id_idx
  RENAME TO oauth_binding_resource_id_idx;
ALTER INDEX IF EXISTS public.oauth_client_resource_client_resource_key
  RENAME TO oauth_binding_client_resource_key;
