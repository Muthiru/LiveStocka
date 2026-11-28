#!/usr/bin/env node
/** Apply ordered, tracked Neon migrations using the direct connection. */
import pg from 'pg'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
if (!connectionString) {
  console.error('DATABASE_URL_UNPOOLED or DATABASE_URL must be set in apps/web/.env.local')
  process.exit(1)
}
if (connectionString.includes('-pooler')) {
  console.error('Migrations require DATABASE_URL_UNPOOLED (a direct, non-pooled connection).')
  process.exit(1)
}

const client = new pg.Client({ connectionString })
const migrationDirectory = join(process.cwd(), 'migrations')

async function run() {
  await client.connect()
  await client.query(`
    CREATE TABLE IF NOT EXISTS public.schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  const migrationFiles = readdirSync(migrationDirectory)
    .filter(file => /^\d{3}_[a-z0-9_-]+\.sql$/i.test(file))
    .sort()

  for (const file of migrationFiles) {
    const alreadyApplied = await client.query(
      'SELECT 1 FROM public.schema_migrations WHERE version = $1',
      [file]
    )
    if (alreadyApplied.rowCount) {
      console.log(`↷ ${file} already applied`)
      continue
    }

    console.log(`Applying ${file}…`)
    await client.query('BEGIN')
    try {
      await client.query(readFileSync(join(migrationDirectory, file), 'utf8'))
      await client.query('INSERT INTO public.schema_migrations (version) VALUES ($1)', [file])
      await client.query('COMMIT')
      console.log(`✓ ${file}`)
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    }
  }

  const tables = await client.query(`
    SELECT c.relname AS table_name, c.relrowsecurity, c.relforcerowsecurity
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
      AND c.relname <> 'schema_migrations'
    ORDER BY c.relname
  `)
  const unsecured = tables.rows.filter(row => !row.relrowsecurity || !row.relforcerowsecurity)
  if (unsecured.length) {
    throw new Error(`RLS validation failed for: ${unsecured.map(row => row.table_name).join(', ')}`)
  }
  console.log(`✓ RLS enabled and forced on ${tables.rowCount} application tables`)
}

run()
  .catch((error: unknown) => {
    console.error('Migration failed:', error instanceof Error ? error.message : 'Unknown error')
    process.exitCode = 1
  })
  .finally(async () => {
    await client.end().catch(() => undefined)
  })
