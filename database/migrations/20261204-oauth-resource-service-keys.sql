BEGIN;

-- Run before deploying the metadata-driven Application Directory.
WITH legacy(application, service_key) AS (
  VALUES
    ('shared-notification-center', 'notify'),
    ('shared-resource-interaction', 'resource'),
    ('shared-discovery-engine', 'discovery'),
    ('shared-payment-gateway', 'payment'),
    ('shared-billing-subscription', 'billing'),
    ('shared-media-storage', 'media'),
    ('shared-insight-governance', 'insight'),
    ('commerce', 'commerce'),
    ('shared-commerce-business', 'commerce')
)
UPDATE oauth_resource AS resource
SET metadata = resource.metadata
  || CASE WHEN NOT (resource.metadata ? 'serviceKey')
    THEN jsonb_build_object('serviceKey', legacy.service_key)
    ELSE '{}'::jsonb END
  || CASE WHEN NOT (resource.metadata ? 'environment')
    THEN jsonb_build_object('environment',
      CASE WHEN resource.identifier ~* '^https?://(localhost|127[.]0[.]0[.]1|\[::1\])(:[0-9]+)?$'
        THEN 'local' ELSE 'production' END)
    ELSE '{}'::jsonb END,
  updated_at = NOW()
FROM legacy
WHERE resource.metadata->>'application' = legacy.application
  AND resource.identifier ~* '^https?://[^/?#@]+$'
  AND (
    NOT (resource.metadata ? 'serviceKey')
    OR NOT (resource.metadata ? 'environment')
  );

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM oauth_resource
    WHERE NOT disabled
      AND metadata->>'serviceKey' ~ '^[a-z][a-z0-9-]{0,63}$'
      AND metadata->>'environment' IN ('local', 'production')
    GROUP BY metadata->>'serviceKey', metadata->>'environment'
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate enabled OAuth resource service keys in one environment';
  END IF;
END
$$;

COMMIT;
