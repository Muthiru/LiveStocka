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

  const body = await readBody(event)
  const { cow_id, event_date, notes, intensity } = body

  if (!cow_id || !event_date) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request: cow_id and event_date are required'
    })
  }

  try {
    const sql = createRlsSql(event)

    // Verify the cow belongs to the farm
    const cow = await sql`
      SELECT id FROM cows WHERE id = ${cow_id} AND farm_id = ${farmId}
    `

    if (cow.length === 0) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Cow not found'
      })
    }

    // Create the heat event
    const result = await sql`
      INSERT INTO heat_events (cow_id, farm_id, event_date, event_time, notes, intensity, created_at)
      VALUES (${cow_id}, ${farmId}, ${event_date}, ${event_date}, ${notes || null}, ${intensity || 'moderate'}, NOW())
      RETURNING *
    `

    return {
      success: true,
      data: result[0]
    }
  } catch (error) {
    console.error('Error creating heat event:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to create heat event'
    })
  }
})
