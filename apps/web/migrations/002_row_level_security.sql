-- RLS applies only to requests made as livestocka_app with the verified Clerk
-- identity installed in request.jwt.claims by server/utils/rlsSql.ts.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'livestocka_app') THEN
    CREATE ROLE livestocka_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  ELSE
    ALTER ROLE livestocka_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
END $$;

CREATE SCHEMA IF NOT EXISTS app_private;
REVOKE ALL ON SCHEMA app_private FROM PUBLIC;
GRANT USAGE ON SCHEMA app_private TO livestocka_app;

CREATE OR REPLACE FUNCTION app_private.current_clerk_user_id()
RETURNS TEXT
LANGUAGE SQL
STABLE
SET search_path = ''
AS $$
  SELECT NULLIF(
    (NULLIF(current_setting('request.jwt.claims', TRUE), '')::jsonb ->> 'sub'),
    ''
  )
$$;
REVOKE ALL ON FUNCTION app_private.current_clerk_user_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app_private.current_clerk_user_id() TO livestocka_app;

GRANT USAGE ON SCHEMA public TO livestocka_app;
GRANT SELECT, INSERT, UPDATE ON users TO livestocka_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON farms, cows, health_records, milk_production,
  heat_events, breeding_attempts, pregnancy_checks, breeding_alerts TO livestocka_app;

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS users_self_access ON users;
CREATE POLICY users_self_access ON users
  FOR ALL TO livestocka_app
  USING (id = (SELECT app_private.current_clerk_user_id()))
  WITH CHECK (id = (SELECT app_private.current_clerk_user_id()));

ALTER TABLE farms ENABLE ROW LEVEL SECURITY;
ALTER TABLE farms FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS farms_owner_access ON farms;
CREATE POLICY farms_owner_access ON farms
  FOR ALL TO livestocka_app
  USING (owner_id = (SELECT app_private.current_clerk_user_id()))
  WITH CHECK (owner_id = (SELECT app_private.current_clerk_user_id()));

DO $$
DECLARE table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'cows', 'health_records', 'milk_production', 'heat_events',
    'breeding_attempts', 'pregnancy_checks', 'breeding_alerts'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', table_name);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', table_name || '_farm_access', table_name);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO livestocka_app USING (farm_id IN (SELECT f.id FROM public.farms f WHERE f.owner_id = (SELECT app_private.current_clerk_user_id()))) WITH CHECK (farm_id IN (SELECT f.id FROM public.farms f WHERE f.owner_id = (SELECT app_private.current_clerk_user_id())))',
      table_name || '_farm_access', table_name
    );
  END LOOP;
END $$;

-- These legacy views were created without invoker security and are unused by
-- the application. Remove them so they cannot become an RLS bypass surface.
DROP VIEW IF EXISTS public.v_active_breeding_windows;
DROP VIEW IF EXISTS public.v_expected_heats;
DROP VIEW IF EXISTS public.v_pending_pregnancy_checks;
DROP VIEW IF EXISTS public.v_breeding_success_rates;
