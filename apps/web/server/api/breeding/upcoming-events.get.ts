import { createRlsSql } from '~/server/utils/rlsSql'

export default defineEventHandler(async (event) => {
  const auth = event.context.auth as unknown as { userId?: string; publicMetadata?: { farmId?: string } }
  if (!auth?.userId) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  const farmId = auth.publicMetadata?.farmId
  if (!farmId) throw createError({ statusCode: 403, statusMessage: 'Farm not found for this account' })

  try {
    const sql = createRlsSql(event)
    const [pregnancyChecks, expectedHeats] = await Promise.all([
      sql`
        SELECT ba.id, ba.cow_id, c.name AS cow_name,
               (ba.attempt_time + INTERVAL '30 days')::date::text AS due_in
        FROM breeding_attempts ba
        JOIN cows c ON c.id = ba.cow_id AND c.farm_id = ba.farm_id
        WHERE ba.farm_id = ${farmId} AND ba.deleted_at IS NULL AND c.deleted_at IS NULL
          AND ba.attempt_time + INTERVAL '30 days' <= NOW() + INTERVAL '14 days'
          AND NOT EXISTS (
            SELECT 1 FROM pregnancy_checks pc
            WHERE pc.breeding_attempt_id = ba.id AND pc.farm_id = ba.farm_id AND pc.deleted_at IS NULL
          )
        ORDER BY ba.attempt_time + INTERVAL '30 days' ASC
        LIMIT 50
      `,
      sql`
        WITH ordered_heats AS (
          SELECT cow_id, event_time,
                 LAG(event_time) OVER (PARTITION BY cow_id ORDER BY event_time) AS previous_event
          FROM heat_events
          WHERE farm_id = ${farmId} AND deleted_at IS NULL
        ), cycles AS (
          SELECT cow_id, AVG(EXTRACT(EPOCH FROM (event_time - previous_event)) / 86400.0) AS average_cycle_days
          FROM ordered_heats
          WHERE previous_event IS NOT NULL
          GROUP BY cow_id
        ), latest_heat AS (
          SELECT cow_id, MAX(event_time) AS last_heat
          FROM heat_events
          WHERE farm_id = ${farmId} AND deleted_at IS NULL
          GROUP BY cow_id
        )
        SELECT lh.cow_id AS id, lh.cow_id, c.name AS cow_name,
               lh.last_heat + cycles.average_cycle_days * INTERVAL '1 day' AS expected_at
        FROM latest_heat lh
        JOIN cycles ON cycles.cow_id = lh.cow_id
        JOIN cows c ON c.id = lh.cow_id AND c.farm_id = ${farmId}
        WHERE c.deleted_at IS NULL
          AND lh.last_heat + cycles.average_cycle_days * INTERVAL '1 day' >= NOW()
          AND lh.last_heat + cycles.average_cycle_days * INTERVAL '1 day' <= NOW() + INTERVAL '21 days'
        ORDER BY lh.last_heat + cycles.average_cycle_days * INTERVAL '1 day' ASC
        LIMIT 50
      `
    ])
    setHeader(event, 'Cache-Control', 'private, no-store')
    return { success: true, data: { pregnancyChecks, expectedHeats } }
  } catch (error) {
    console.error('Error fetching breeding follow-ups:', error)
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    throw createError({ statusCode: 500, statusMessage: 'Failed to fetch breeding follow-ups' })
  }
})
