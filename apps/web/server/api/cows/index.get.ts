import { createRlsSql } from '~/server/utils/rlsSql'

function queryNumber(value: unknown, fallback: number): number {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return fallback
  const parsed = Number.parseInt(value, 10)
  return Number.isSafeInteger(parsed) ? parsed : fallback
}

/**
 * Vercel API route for fetching cows
 * Neon database access through the authenticated API route
 */

export default defineEventHandler(async (event) => {
  try {
    // Get user from Clerk JWT (added by middleware)
    const auth = event.context.auth
    if (!auth?.userId) {
      throw createError({ 
        statusCode: 401, 
        statusMessage: 'Unauthorized' 
      })
    }

    // Get farm_id from Clerk custom claims (publicMetadata)
    const farmId = auth?.publicMetadata?.farmId as string | undefined
    if (!farmId) {
      throw createError({ 
        statusCode: 401, 
        statusMessage: 'Farm ID required - configure Clerk custom claims' 
      })
    }

    const query = getQuery(event)
    const paginated = query.page !== undefined || query.pageSize !== undefined
    const page = Math.max(1, queryNumber(query.page, 1))
    const pageSize = Math.min(100, Math.max(1, queryNumber(query.pageSize, 10)))
    const search = typeof query.search === 'string' && query.search.trim() ? query.search.trim() : null
    const status = typeof query.status === 'string' && query.status.trim() ? query.status.trim() : null
    const breed = typeof query.breed === 'string' && query.breed.trim() ? query.breed.trim() : null
    const includeExternal = query.includeExternal === 'true'

    // Query cows for the user's farm. Keep filtering in SQL so pagination
    // returns accurate pages and counts without loading the whole herd.
    const sql = createRlsSql(event)

    const [{ count }] = await sql`
      SELECT COUNT(*)::int AS count
      FROM cows
      WHERE farm_id = ${farmId} AND deleted_at IS NULL
        AND (${includeExternal}::boolean OR is_external = FALSE)
        AND (${search}::text IS NULL OR name ILIKE '%' || ${search} || '%' OR tag_number ILIKE '%' || ${search} || '%')
        AND (${status}::text IS NULL OR status = ${status})
        AND (${breed}::text IS NULL OR breed = ${breed})
    `

    const cows = paginated
      ? await sql`
          SELECT * FROM cows
          WHERE farm_id = ${farmId} AND deleted_at IS NULL
            AND (${includeExternal}::boolean OR is_external = FALSE)
            AND (${search}::text IS NULL OR name ILIKE '%' || ${search} || '%' OR tag_number ILIKE '%' || ${search} || '%')
            AND (${status}::text IS NULL OR status = ${status})
            AND (${breed}::text IS NULL OR breed = ${breed})
          ORDER BY created_at DESC
          LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
        `
      : await sql`
          SELECT * FROM cows
          WHERE farm_id = ${farmId} AND deleted_at IS NULL
            AND (${includeExternal}::boolean OR is_external = FALSE)
            AND (${search}::text IS NULL OR name ILIKE '%' || ${search} || '%' OR tag_number ILIKE '%' || ${search} || '%')
            AND (${status}::text IS NULL OR status = ${status})
            AND (${breed}::text IS NULL OR breed = ${breed})
          ORDER BY created_at DESC
        `

    return {
      success: true,
      data: cows,
      count: Number(count) || 0
    }

  } catch (error) {
    console.error('Error fetching cows:', error)
    
    // Return appropriate error response
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    if (error instanceof Error) {
      throw createError({
        statusCode: 500,
        statusMessage: error.message
      })
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch cows'
    })
  }
})
