import { createRlsSql } from '~/server/utils/rlsSql'

export default defineEventHandler(async (event) => {
  const auth = event.context.auth as unknown as { userId?: string; publicMetadata?: { farmId?: string } }
  if (!auth?.userId) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  const farmId = auth.publicMetadata?.farmId as string | undefined
  if (!farmId) throw createError({ statusCode: 403, statusMessage: 'Farm not found for this account' })

  try {
    const sql = createRlsSql(event)
    const windows = await sql`
      SELECT he.id AS heat_event_id, he.cow_id, c.name AS cow_name,
             he.event_time + INTERVAL '12 hours' AS window_start,
             he.event_time + INTERVAL '18 hours' AS window_end,
             he.event_time,
             CASE
               WHEN NOW() < he.event_time + INTERVAL '12 hours' THEN 'upcoming'
               WHEN NOW() >= he.event_time + INTERVAL '16 hours' THEN 'closing'
               ELSE 'open'
             END AS status
      FROM heat_events he
      JOIN cows c ON c.id = he.cow_id AND c.farm_id = he.farm_id
      WHERE he.farm_id = ${farmId}
        AND he.deleted_at IS NULL AND c.deleted_at IS NULL
        AND he.event_time <= NOW()
        AND NOW() < he.event_time + INTERVAL '18 hours'
        AND NOT EXISTS (
          SELECT 1 FROM breeding_attempts ba
          WHERE ba.heat_event_id = he.id AND ba.farm_id = he.farm_id AND ba.deleted_at IS NULL
        )
      ORDER BY he.event_time ASC
      LIMIT 100
    `
    setHeader(event, 'Cache-Control', 'private, no-store')
    return { success: true, data: windows }
  } catch (error) {
    console.error('Error fetching active breeding windows:', error)
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    throw createError({ statusCode: 500, statusMessage: 'Failed to fetch active breeding windows' })
  }
})
