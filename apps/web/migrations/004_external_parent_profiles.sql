ALTER TABLE cows
  ADD COLUMN IF NOT EXISTS is_external BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE cows
  ADD COLUMN IF NOT EXISTS external_reference TEXT;

CREATE INDEX IF NOT EXISTS idx_cows_farm_external
  ON cows(farm_id, is_external)
  WHERE deleted_at IS NULL;
