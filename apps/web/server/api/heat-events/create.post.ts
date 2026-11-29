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

  const body = await readBody<Record<string, unknown>>(event)
  const { cow_id, event_date, event_time, notes, intensity, detected_by, signs } = body || {}

  if (typeof cow_id !== 'string' || !cow_id || typeof event_time !== 'string'
    || !/(?:Z|[+-]\d{2}:\d{2})$/i.test(event_time) || Number.isNaN(Date.parse(event_time))) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request: cow_id and event_date are required'
    })
  }

  try {
    const sql = createRlsSql(event)

    // Verify the cow belongs to the farm
    const cow = await sql`
      SELECT id FROM cows WHERE id = ${cow_id} AND farm_id = ${farmId} AND deleted_at IS NULL
    `

    if (cow.length === 0) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Cow not found'
      })
    }

    // Create the heat event
    const localEventDate = typeof event_date === 'string' ? event_date : event_time.slice(0, 10)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(localEventDate)
      || Number.isNaN(Date.parse(`${localEventDate}T00:00:00.000Z`))
      || new Date(`${localEventDate}T00:00:00.000Z`).toISOString().slice(0, 10) !== localEventDate) {
      throw createError({ statusCode: 400, statusMessage: 'Enter a valid heat detection date' })
    }

    const result = await sql`
      INSERT INTO heat_events (cow_id, farm_id, event_date, event_time, notes, intensity, detected_by, signs, created_at)
      VALUES (${cow_id}, ${farmId}, ${localEventDate}::date, ${event_time}::timestamptz,
        ${typeof notes === 'string' ? notes.trim() || null : null},
        ${typeof intensity === 'string' ? intensity : 'moderate'},
        ${typeof detected_by === 'string' ? detected_by.trim() || null : null},
        ${Array.isArray(signs) && signs.every(sign => typeof sign === 'string') ? signs : []}, NOW())
      RETURNING *
    `

    return {
      success: true,
      data: result[0]
    }
  } catch (error) {
    console.error('Error creating heat event:', error)
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to create heat event'
    })
  }
})
