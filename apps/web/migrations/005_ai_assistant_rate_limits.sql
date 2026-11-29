-- Per-user assistant counters are updated atomically by the authenticated API.
-- RLS binds every row to the verified Clerk subject installed by rlsSql.ts.
CREATE TABLE IF NOT EXISTS public.assistant_rate_limits (
  clerk_user_id TEXT PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  minute_started_at TIMESTAMPTZ NOT NULL,
  minute_count INTEGER NOT NULL DEFAULT 0 CHECK (minute_count >= 0),
  day_started_at DATE NOT NULL,
  day_count INTEGER NOT NULL DEFAULT 0 CHECK (day_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.assistant_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assistant_rate_limits FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS assistant_rate_limits_user_access ON public.assistant_rate_limits;
CREATE POLICY assistant_rate_limits_user_access ON public.assistant_rate_limits
  FOR ALL TO livestocka_app
  USING (clerk_user_id = (SELECT app_private.current_clerk_user_id()))
  WITH CHECK (clerk_user_id = (SELECT app_private.current_clerk_user_id()));

REVOKE ALL ON public.assistant_rate_limits FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.assistant_rate_limits TO livestocka_app;
