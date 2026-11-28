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

  const { cowId } = getQuery(event)

  try {
    const sql = createRlsSql(event)

    let heatEvents
    if (cowId) {
      heatEvents = await sql`
        SELECT * FROM heat_events 
        WHERE cow_id = ${cowId} AND farm_id = ${farmId}
        ORDER BY event_date DESC
      `
    } else {
      heatEvents = await sql`
        SELECT * FROM heat_events 
        WHERE farm_id = ${farmId}
        ORDER BY event_date DESC
      `
    }

    return {
      success: true,
      data: heatEvents
    }
  } catch (error) {
    console.error('Error fetching heat events:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch heat events'
    })
  }
})
