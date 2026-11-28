import { createRlsSql } from '~/server/utils/rlsSql'

export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  const farmId = auth?.publicMetadata?.farmId as string | undefined

  if (!farmId) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: No farm ID found'
    })
  }

  const { cowId, partnerId } = getQuery(event)

  if (!cowId || !partnerId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request: cowId and partnerId are required'
    })
  }

  try {
    const sql = createRlsSql(event)

    // Check if both cows belong to the same farm
    const cows = await sql`
      SELECT id, sire_id, dam_id FROM cows 
      WHERE id IN (${cowId}, ${partnerId}) 
      AND farm_id = ${farmId}
    `

    if (cows.length !== 2) {
      throw createError({
        statusCode: 404,
        statusMessage: 'One or both cows not found'
      })
    }

    // Check for close relationship (inbreeding check)
    // Simple inbreeding check: check if they share parents/grandparents
    const ancestors = await sql`
      WITH RECURSIVE ancestors AS (
        SELECT id, sire_id, dam_id, 0 as generation
        FROM cows WHERE id = ${cowId}
        UNION ALL
        SELECT c.id, c.sire_id, c.dam_id, a.generation + 1
        FROM cows c
        JOIN ancestors a ON c.id = a.sire_id OR c.id = a.dam_id
        WHERE a.generation < 3
      )
      SELECT id FROM ancestors WHERE id = ${partnerId}
    `

    const isRelated = ancestors.length > 0

    return {
      success: true,
      data: {
        compatible: !isRelated,
        riskLevel: isRelated ? 'high' : 'low',
        reason: isRelated ? 'Cows are related within 3 generations' : 'No close relationship detected'
      }
    }
  } catch (error) {
    console.error('Error checking breeding compatibility:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to check breeding compatibility'
    })
  }
})
