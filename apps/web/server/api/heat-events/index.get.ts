import { createRlsSql } from '~/server/utils/rlsSql'

export default defineEventHandler(async (event) => {
  const auth = event.context.auth as unknown as { userId?: string; publicMetadata?: { farmId?: string } }
  const farmId = auth?.publicMetadata?.farmId as string | undefined

  if (!farmId) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: No farm ID found'
    })
  }

  const requestedCowId = getQuery(event).cowId
  if (requestedCowId !== undefined && (typeof requestedCowId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestedCowId))) {
    throw createError({ statusCode: 400, statusMessage: 'A valid cow ID is required' })
  }
  const cowId = typeof requestedCowId === 'string' ? requestedCowId : null

  try {
    const sql = createRlsSql(event)

    const heatEvents = await sql`
      SELECT he.*, c.name AS cow_name
      FROM heat_events he
      JOIN cows c ON c.id = he.cow_id AND c.farm_id = he.farm_id
      WHERE he.farm_id = ${farmId}
        AND he.deleted_at IS NULL AND c.deleted_at IS NULL
        AND (${cowId}::uuid IS NULL OR he.cow_id = ${cowId}::uuid)
      ORDER BY he.event_time DESC
    `

    return {
      success: true,
      data: heatEvents
    }
  } catch (error) {
    console.error('Error fetching heat events:', error)
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch heat events'
    })
  }
})
