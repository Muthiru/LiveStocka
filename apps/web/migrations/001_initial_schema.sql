-- LiveStocka canonical Neon baseline. Safe to apply to an empty database or
-- to the current partially-created schema; existing application rows remain.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT,
  first_name TEXT,
  last_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS farms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id TEXT NOT NULL,
  name TEXT NOT NULL,
  location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Clerk user IDs are text (for example, user_abc), never PostgreSQL UUIDs.
-- Remove any legacy external-identity FK before converting Clerk IDs to text.
DO $$
DECLARE constraint_name TEXT;
BEGIN
  FOR constraint_name IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_attribute attr
      ON attr.attrelid = con.conrelid AND attr.attnum = ANY(con.conkey)
    WHERE con.conrelid = 'public.farms'::regclass
      AND con.contype = 'f'
      AND attr.attname = 'owner_id'
  LOOP
    EXECUTE format('ALTER TABLE public.farms DROP CONSTRAINT %I', constraint_name);
  END LOOP;
END $$;

ALTER TABLE farms ALTER COLUMN owner_id TYPE TEXT USING owner_id::text;
INSERT INTO users (id)
SELECT DISTINCT owner_id FROM farms WHERE owner_id IS NOT NULL
ON CONFLICT (id) DO NOTHING;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'farms_owner_id_users_fkey') THEN
    ALTER TABLE farms ADD CONSTRAINT farms_owner_id_users_fkey
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE;
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_farms_owner_id ON farms(owner_id);

CREATE TABLE IF NOT EXISTS cows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  tag_number TEXT NOT NULL,
  tag_id TEXT UNIQUE,
  name TEXT NOT NULL,
  birth_date DATE,
  breed TEXT,
  sire_id UUID REFERENCES cows(id),
  dam_id UUID REFERENCES cows(id),
  sire TEXT,
  dam TEXT,
  genetic_line TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  age NUMERIC(4,1),
  weight NUMERIC(6,1),
  color TEXT,
  sex TEXT,
  notes TEXT,
  expected_calving_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
ALTER TABLE cows ADD COLUMN IF NOT EXISTS tag_number TEXT;
ALTER TABLE cows ADD COLUMN IF NOT EXISTS farm_id UUID;
ALTER TABLE cows ADD COLUMN IF NOT EXISTS tag_id TEXT;
ALTER TABLE cows ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE cows ADD COLUMN IF NOT EXISTS birth_date DATE;
ALTER TABLE cows ADD COLUMN IF NOT EXISTS breed TEXT;
ALTER TABLE cows ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';
ALTER TABLE cows ADD COLUMN IF NOT EXISTS sire TEXT;
ALTER TABLE cows ADD COLUMN IF NOT EXISTS dam TEXT;
ALTER TABLE cows ADD COLUMN IF NOT EXISTS genetic_line TEXT;
ALTER TABLE cows ADD COLUMN IF NOT EXISTS age NUMERIC(4,1);
ALTER TABLE cows ADD COLUMN IF NOT EXISTS weight NUMERIC(6,1);
ALTER TABLE cows ADD COLUMN IF NOT EXISTS color TEXT;
ALTER TABLE cows ADD COLUMN IF NOT EXISTS sex TEXT;
ALTER TABLE cows ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE cows ADD COLUMN IF NOT EXISTS expected_calving_date DATE;
UPDATE cows SET tag_number = COALESCE(NULLIF(BTRIM(tag_id), ''), NULLIF(BTRIM(name), ''), 'Cow-' || LEFT(id::text, 8))
WHERE tag_number IS NULL OR BTRIM(tag_number) = '';
ALTER TABLE cows ALTER COLUMN tag_number SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_cows_farm_id ON cows(farm_id);
CREATE INDEX IF NOT EXISTS idx_cows_tag_number ON cows(tag_number);
CREATE INDEX IF NOT EXISTS idx_cows_tag_id ON cows(tag_id);
CREATE INDEX IF NOT EXISTS idx_cows_sire_id ON cows(sire_id);
CREATE INDEX IF NOT EXISTS idx_cows_dam_id ON cows(dam_id);
CREATE INDEX IF NOT EXISTS idx_cows_status ON cows(status);

CREATE TABLE IF NOT EXISTS health_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cow_id UUID NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  record_type TEXT NOT NULL,
  title TEXT,
  description TEXT,
  treatment TEXT,
  record_date DATE NOT NULL,
  record_time TIME,
  cost NUMERIC(10,2),
  next_checkup_date DATE,
  vaccine_name TEXT,
  medication_name TEXT,
  dosage TEXT,
  administered_by TEXT,
  disease_name TEXT,
  symptoms TEXT,
  diagnosis TEXT,
  treatment_plan TEXT,
  recovery_status TEXT,
  vet_name TEXT,
  vet_contact TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS milk_production (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cow_id UUID NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  production_date DATE NOT NULL,
  morning_time TIME,
  midday_time TIME,
  evening_time TIME,
  morning_yield NUMERIC(6,2) NOT NULL DEFAULT 0,
  midday_yield NUMERIC(6,2) NOT NULL DEFAULT 0,
  evening_yield NUMERIC(6,2) NOT NULL DEFAULT 0,
  total_yield NUMERIC(6,2) GENERATED ALWAYS AS (morning_yield + midday_yield + evening_yield) STORED,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  UNIQUE(cow_id, production_date)
);
CREATE TABLE IF NOT EXISTS heat_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cow_id UUID NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  event_date DATE NOT NULL,
  event_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  intensity TEXT DEFAULT 'moderate',
  signs TEXT[],
  detected_by TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS breeding_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cow_id UUID NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  heat_event_id UUID REFERENCES heat_events(id) ON DELETE SET NULL,
  sire_id UUID REFERENCES cows(id),
  method TEXT DEFAULT 'ai',
  attempt_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  semen_batch TEXT,
  technician TEXT,
  bcs NUMERIC(3,1),
  cost NUMERIC(10,2),
  notes TEXT,
  result TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS pregnancy_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  breeding_attempt_id UUID REFERENCES breeding_attempts(id) ON DELETE CASCADE,
  cow_id UUID NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  check_date DATE NOT NULL,
  expected_calving_date DATE,
  result TEXT NOT NULL,
  method TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS breeding_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cow_id UUID NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL,
  alert_date DATE NOT NULL,
  message TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  UNIQUE(cow_id, alert_type, alert_date)
);
-- Reconcile tenant columns on databases created by earlier, partial schemas.
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS farm_id UUID;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS cow_id UUID;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS record_type TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS record_date DATE;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS treatment TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS cost NUMERIC(10,2);
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS next_checkup_date DATE;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS record_time TIME;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS vaccine_name TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS medication_name TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS dosage TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS administered_by TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS disease_name TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS symptoms TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS diagnosis TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS treatment_plan TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS recovery_status TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS vet_name TEXT;
ALTER TABLE health_records ADD COLUMN IF NOT EXISTS vet_contact TEXT;
ALTER TABLE milk_production ADD COLUMN IF NOT EXISTS farm_id UUID;
ALTER TABLE milk_production ADD COLUMN IF NOT EXISTS cow_id UUID;
ALTER TABLE milk_production ADD COLUMN IF NOT EXISTS production_date DATE;
ALTER TABLE milk_production ADD COLUMN IF NOT EXISTS morning_yield NUMERIC(6,2) DEFAULT 0;
ALTER TABLE milk_production ADD COLUMN IF NOT EXISTS midday_yield NUMERIC(6,2) DEFAULT 0;
ALTER TABLE milk_production ADD COLUMN IF NOT EXISTS evening_yield NUMERIC(6,2) DEFAULT 0;
ALTER TABLE milk_production ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE milk_production ADD COLUMN IF NOT EXISTS morning_time TIME;
ALTER TABLE milk_production ADD COLUMN IF NOT EXISTS midday_time TIME;
ALTER TABLE milk_production ADD COLUMN IF NOT EXISTS evening_time TIME;
ALTER TABLE heat_events ADD COLUMN IF NOT EXISTS farm_id UUID;
ALTER TABLE heat_events ADD COLUMN IF NOT EXISTS cow_id UUID;
ALTER TABLE heat_events ADD COLUMN IF NOT EXISTS event_date DATE;
ALTER TABLE heat_events ADD COLUMN IF NOT EXISTS event_time TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE heat_events ADD COLUMN IF NOT EXISTS intensity TEXT DEFAULT 'moderate';
ALTER TABLE heat_events ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE breeding_attempts ADD COLUMN IF NOT EXISTS farm_id UUID;
ALTER TABLE breeding_attempts ADD COLUMN IF NOT EXISTS cow_id UUID;
ALTER TABLE breeding_attempts ADD COLUMN IF NOT EXISTS heat_event_id UUID;
ALTER TABLE breeding_attempts ADD COLUMN IF NOT EXISTS sire_id UUID;
ALTER TABLE breeding_attempts ADD COLUMN IF NOT EXISTS attempt_time TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE breeding_attempts ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE breeding_attempts ADD COLUMN IF NOT EXISTS result TEXT DEFAULT 'pending';
ALTER TABLE pregnancy_checks ADD COLUMN IF NOT EXISTS farm_id UUID;
ALTER TABLE pregnancy_checks ADD COLUMN IF NOT EXISTS breeding_attempt_id UUID;
ALTER TABLE pregnancy_checks ADD COLUMN IF NOT EXISTS check_date DATE;
ALTER TABLE pregnancy_checks ADD COLUMN IF NOT EXISTS result TEXT;
ALTER TABLE pregnancy_checks ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE pregnancy_checks ADD COLUMN IF NOT EXISTS cow_id UUID;
ALTER TABLE pregnancy_checks ADD COLUMN IF NOT EXISTS expected_calving_date DATE;
ALTER TABLE breeding_alerts ADD COLUMN IF NOT EXISTS farm_id UUID;
ALTER TABLE breeding_alerts ADD COLUMN IF NOT EXISTS cow_id UUID;
ALTER TABLE breeding_alerts ADD COLUMN IF NOT EXISTS alert_type TEXT;
ALTER TABLE breeding_alerts ADD COLUMN IF NOT EXISTS alert_date DATE;
ALTER TABLE breeding_alerts ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE breeding_alerts ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE breeding_alerts ADD COLUMN IF NOT EXISTS is_read BOOLEAN NOT NULL DEFAULT FALSE;

-- Create indexes only after the compatibility ALTERs above. Existing tables
-- skip CREATE TABLE IF NOT EXISTS and may not yet have every tenant column.
CREATE INDEX IF NOT EXISTS idx_health_records_cow_id ON health_records(cow_id);
CREATE INDEX IF NOT EXISTS idx_health_records_farm_id ON health_records(farm_id);
CREATE INDEX IF NOT EXISTS idx_health_records_record_date ON health_records(record_date);
CREATE INDEX IF NOT EXISTS idx_health_records_record_type ON health_records(record_type);
CREATE INDEX IF NOT EXISTS idx_milk_production_cow_id ON milk_production(cow_id);
CREATE INDEX IF NOT EXISTS idx_milk_production_farm_id ON milk_production(farm_id);
CREATE INDEX IF NOT EXISTS idx_milk_production_production_date ON milk_production(production_date);
CREATE INDEX IF NOT EXISTS idx_heat_events_cow_id ON heat_events(cow_id);
CREATE INDEX IF NOT EXISTS idx_heat_events_farm_id ON heat_events(farm_id);
CREATE INDEX IF NOT EXISTS idx_heat_events_event_time ON heat_events(event_time);
CREATE INDEX IF NOT EXISTS idx_heat_events_event_date ON heat_events(event_date);
CREATE INDEX IF NOT EXISTS idx_breeding_attempts_cow_id ON breeding_attempts(cow_id);
CREATE INDEX IF NOT EXISTS idx_breeding_attempts_farm_id ON breeding_attempts(farm_id);
CREATE INDEX IF NOT EXISTS idx_breeding_attempts_heat_event_id ON breeding_attempts(heat_event_id);
CREATE INDEX IF NOT EXISTS idx_breeding_attempts_sire_id ON breeding_attempts(sire_id);
CREATE INDEX IF NOT EXISTS idx_breeding_attempts_attempt_time ON breeding_attempts(attempt_time);
CREATE INDEX IF NOT EXISTS idx_pregnancy_checks_breeding_attempt_id ON pregnancy_checks(breeding_attempt_id);
CREATE INDEX IF NOT EXISTS idx_pregnancy_checks_farm_id ON pregnancy_checks(farm_id);
CREATE INDEX IF NOT EXISTS idx_pregnancy_checks_check_date ON pregnancy_checks(check_date);
CREATE INDEX IF NOT EXISTS idx_breeding_alerts_cow_id ON breeding_alerts(cow_id);
CREATE INDEX IF NOT EXISTS idx_breeding_alerts_farm_id ON breeding_alerts(farm_id);
CREATE INDEX IF NOT EXISTS idx_breeding_alerts_alert_date ON breeding_alerts(alert_date);
CREATE INDEX IF NOT EXISTS idx_breeding_alerts_is_read ON breeding_alerts(is_read);

UPDATE health_records r SET farm_id = c.farm_id FROM cows c WHERE r.cow_id = c.id;
UPDATE milk_production r SET farm_id = c.farm_id FROM cows c WHERE r.cow_id = c.id;
UPDATE heat_events r SET farm_id = c.farm_id FROM cows c WHERE r.cow_id = c.id;
UPDATE heat_events SET event_date = event_time::date WHERE event_date IS NULL;
UPDATE breeding_attempts r SET farm_id = c.farm_id FROM cows c WHERE r.cow_id = c.id;
UPDATE pregnancy_checks r SET cow_id = ba.cow_id FROM breeding_attempts ba WHERE r.breeding_attempt_id = ba.id AND r.cow_id IS NULL;
UPDATE pregnancy_checks r SET farm_id = c.farm_id FROM cows c WHERE r.cow_id = c.id;
UPDATE pregnancy_checks r SET farm_id = ba.farm_id FROM breeding_attempts ba WHERE r.breeding_attempt_id = ba.id AND r.farm_id IS NULL;
UPDATE breeding_alerts r SET farm_id = c.farm_id FROM cows c WHERE r.cow_id = c.id;

ALTER TABLE health_records ALTER COLUMN farm_id SET NOT NULL;
ALTER TABLE milk_production ALTER COLUMN farm_id SET NOT NULL;
ALTER TABLE heat_events ALTER COLUMN farm_id SET NOT NULL;
ALTER TABLE heat_events ALTER COLUMN event_date SET NOT NULL;
ALTER TABLE breeding_attempts ALTER COLUMN farm_id SET NOT NULL;
ALTER TABLE pregnancy_checks ALTER COLUMN breeding_attempt_id DROP NOT NULL;
ALTER TABLE pregnancy_checks ALTER COLUMN cow_id SET NOT NULL;
ALTER TABLE pregnancy_checks ALTER COLUMN farm_id SET NOT NULL;
ALTER TABLE breeding_alerts ALTER COLUMN farm_id SET NOT NULL;

DO $$
DECLARE rel TEXT; constraint_name TEXT;
BEGIN
  FOREACH rel IN ARRAY ARRAY['health_records','milk_production','heat_events','breeding_attempts','pregnancy_checks','breeding_alerts'] LOOP
    FOR constraint_name IN
      SELECT con.conname FROM pg_constraint con
      JOIN pg_attribute attr ON attr.attrelid = con.conrelid AND attr.attnum = ANY(con.conkey)
      WHERE con.conrelid = format('public.%I', rel)::regclass
        AND con.contype = 'f' AND attr.attname = 'farm_id'
    LOOP
      EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT %I', rel, constraint_name);
    END LOOP;
    EXECUTE format('ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (farm_id) REFERENCES public.farms(id) ON DELETE CASCADE', rel, rel || '_farm_id_fkey');
  END LOOP;
END $$;

COMMENT ON TABLE users IS 'Local profile and tenant ownership mapping for Clerk users; Clerk remains the identity provider.';
COMMENT ON TABLE farms IS 'Farm workspaces owned by Clerk users.';
