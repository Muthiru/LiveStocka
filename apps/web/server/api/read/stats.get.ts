import { createRlsSql } from '~/server/utils/rlsSql'

export default defineEventHandler(async (event) => {
  const { farmId } = getQuery(event)

  if (!farmId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request: farmId is required'
    })
  }

  try {
    const sql = createRlsSql(event)

    // Get basic stats for the farm
    const cowCount = await sql`
      SELECT COUNT(*) as count FROM cows WHERE farm_id = ${farmId} AND is_external = FALSE AND deleted_at IS NULL
    `

    const activeCows = await sql`
      SELECT COUNT(*) as count FROM cows WHERE farm_id = ${farmId} AND is_external = FALSE AND deleted_at IS NULL AND status = 'active'
    `

    const pregnantCows = await sql`
      SELECT COUNT(*) as count FROM cows WHERE farm_id = ${farmId} AND status = 'pregnant'
    `

    const recentBreeding = await sql`
      SELECT COUNT(*) as count FROM breeding_attempts 
      WHERE farm_id = ${farmId} 
      AND attempt_time >= NOW() - INTERVAL '30 days'
    `

    return {
      success: true,
      data: {
        totalCows: cowCount[0]?.count || 0,
        activeCows: activeCows[0]?.count || 0,
        pregnantCows: pregnantCows[0]?.count || 0,
        recentBreedingAttempts: recentBreeding[0]?.count || 0
      }
    }
  } catch (error) {
    console.error('Error fetching farm stats:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch farm stats'
    })
  }
})
