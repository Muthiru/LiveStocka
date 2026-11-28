import type { H3Event } from 'h3'
import { Pool } from '@neondatabase/serverless'

type SqlTag = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<Record<string, unknown>[]>

let pool: Pool | undefined

function getPool() {
  const connectionString = process.env.DATABASE_AUTHENTICATED_URL
  if (!connectionString) {
    throw createError({
      statusCode: 500,
      statusMessage: 'DATABASE_AUTHENTICATED_URL must point to the restricted, non-BYPASSRLS application role.'
    })
  }
  let parsedUrl: URL
  try {
    parsedUrl = new URL(connectionString)
  } catch {
    throw createError({
      statusCode: 500,
      statusMessage: 'DATABASE_AUTHENTICATED_URL must be a valid Neon connection URL for livestocka_app.'
    })
  }
  if (!parsedUrl.password) {
    throw createError({
      statusCode: 500,
      statusMessage: 'DATABASE_AUTHENTICATED_URL has no password. Set a password for livestocka_app in Neon and include it in this URL.'
    })
  }
  const databaseRole = decodeURIComponent(parsedUrl.username)
  if (databaseRole !== 'livestocka_app') {
    throw createError({
      statusCode: 500,
      statusMessage: 'DATABASE_AUTHENTICATED_URL must connect as livestocka_app; keep neondb_owner for migrations only.'
    })
  }
  if (!pool) {
    pool = new Pool({ connectionString, max: 10 })
    // Neon serverless uses WebSockets under Pool. Handle idle socket failures
    // so an authentication/connection error is reported by the query instead
    // of surfacing later as an uncaught process exception.
    pool.on('error', (error) => {
      console.error('Neon database pool connection error:', error.message)
    })
  }
  return pool
}

/**
 * Neon RLS-aware SQL tag for API requests. Every statement receives the
 * verified Clerk subject inside its own transaction, so pooled connections
 * cannot leak one request's identity into another.
 */
export function createRlsSql(event: H3Event): SqlTag {
  const userId = event.context.auth?.userId
  if (!userId) {
    throw createError({ statusCode: 401, statusMessage: 'Authentication required' })
  }

  return async (strings, ...values) => {
    let text = strings[0] || ''
    for (let index = 0; index < values.length; index++) {
      text += `$${index + 1}${strings[index + 1] || ''}`
    }

    const client = await getPool().connect()
    try {
      await client.query('BEGIN')
      await client.query(
        "SELECT set_config('request.jwt.claims', $1, TRUE)",
        [JSON.stringify({ sub: userId, role: 'authenticated' })]
      )
      const result = await client.query(text, values)
      await client.query('COMMIT')
      return result.rows
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  }
}
