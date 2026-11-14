-- Run in a transaction. Preserve array values, ordering, NULLs and empty arrays.
DO $$
DECLARE
  column_name text;
  current_type oid;
  expected_type text;
BEGIN
  FOREACH column_name IN ARRAY ARRAY['grant_types', 'response_types'] LOOP
    SELECT a.atttypid INTO current_type
    FROM pg_attribute a
    WHERE a.attrelid = 'public.oauth_client'::regclass
      AND a.attname = column_name AND NOT a.attisdropped;
    IF current_type IS NULL THEN
      RAISE EXCEPTION 'oauth_client_column_missing';
    END IF;
    expected_type := CASE column_name
      WHEN 'grant_types' THEN 'public.oauth_grant_type_enum[]'
      ELSE 'public.oauth_response_type_enum[]' END;
    IF current_type = 'text[]'::regtype THEN
      CONTINUE;
    ELSIF current_type = to_regtype(expected_type) THEN
      EXECUTE format(
        'ALTER TABLE public.oauth_client ALTER COLUMN %I TYPE text[] USING %I::text[]',
        column_name, column_name
      );
    ELSE
      RAISE EXCEPTION 'unexpected_oauth_client_array_type';
    END IF;
  END LOOP;
END $$;

-- RESTRICT is intentional: abort if another live object still depends on an enum.
DROP TYPE IF EXISTS public.oauth_grant_type_enum RESTRICT;
DROP TYPE IF EXISTS public.oauth_response_type_enum RESTRICT;
