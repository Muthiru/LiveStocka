import { createRlsSql } from '~/server/utils/rlsSql'

export default defineEventHandler(async (event) => {
  const auth = event.context.auth as { userId?: string; publicMetadata?: { farmId?: string } } | undefined
  const farmId = auth?.publicMetadata?.farmId as string | undefined

  if (!farmId) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: No farm ID found'
    })
  }

  const { cowId, status } = getQuery(event)

  try {
    const sql = createRlsSql(event)

    let alerts
    if (cowId && status) {
      alerts = await sql`
        SELECT * FROM breeding_alerts 
        WHERE farm_id = ${farmId} AND cow_id = ${cowId} AND status = ${status}
        ORDER BY alert_date DESC
      `
    } else if (cowId) {
      alerts = await sql`
        SELECT * FROM breeding_alerts 
        WHERE farm_id = ${farmId} AND cow_id = ${cowId}
        ORDER BY alert_date DESC
      `
    } else if (status) {
      alerts = await sql`
        SELECT * FROM breeding_alerts 
        WHERE farm_id = ${farmId} AND status = ${status}
        ORDER BY alert_date DESC
      `
    } else {
      alerts = await sql`
        SELECT * FROM breeding_alerts 
        WHERE farm_id = ${farmId}
        ORDER BY alert_date DESC
      `
    }

    return {
      success: true,
      data: alerts
    }
  } catch (error: unknown) {
    console.error('Error fetching breeding alerts:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch breeding alerts'
    })
  }
})
