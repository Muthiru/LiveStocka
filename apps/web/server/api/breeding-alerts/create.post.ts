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

  const body = await readBody(event)
  const { cow_id, alert_type, alert_date, notes } = body

  if (!cow_id || !alert_type || !alert_date) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request: cow_id, alert_type, and alert_date are required'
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

    // Create the breeding alert
    const result = await sql`
      INSERT INTO breeding_alerts (cow_id, farm_id, alert_type, alert_date, notes, status, created_at)
      VALUES (${cow_id}, ${farmId}, ${alert_type}, ${alert_date}, ${notes || null}, 'pending', NOW())
      RETURNING *
    `

    return {
      success: true,
      data: result[0]
    }
  } catch (error: unknown) {
    console.error('Error creating breeding alert:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to create breeding alert'
    })
  }
})
