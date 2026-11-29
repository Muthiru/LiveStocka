import { createRlsSql } from '~/server/utils/rlsSql'

/** Return only the small set of values shown on the dashboard. */
export default defineEventHandler(async (event) => {
  const auth = event.context.auth as unknown as { userId?: string; publicMetadata?: { farmId?: string } }
  if (!auth?.userId) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  const farmId = auth.publicMetadata?.farmId
  if (!farmId) {
    throw createError({ statusCode: 403, statusMessage: 'Farm not found for this account' })
  }

  // Dashboard data is private to the signed-in farmer. Keep any caching in
  // the authenticated browser session instead of a shared HTTP/proxy cache.
  setHeader(event, 'Cache-Control', 'private, no-store')

  const requestedDate = getQuery(event).date
  const dateValue = typeof requestedDate === 'string' ? requestedDate : ''
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(dateValue) ? new Date(`${dateValue}T00:00:00.000Z`) : null
  if (dateValue && (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== dateValue)) {
    throw createError({ statusCode: 400, statusMessage: 'Enter a valid dashboard date' })
  }
  const productionDate = dateValue || new Date().toISOString().slice(0, 10)

  try {
    const sql = createRlsSql(event)
    const [summary] = await sql`
      WITH herd AS (
        SELECT COUNT(*)::int AS total_cows,
               COUNT(*) FILTER (WHERE status = 'active')::int AS active_cows
        FROM cows
        WHERE farm_id = ${farmId} AND deleted_at IS NULL AND is_external = FALSE
      ),
      milk AS (
        SELECT COUNT(DISTINCT mp.cow_id)::int AS milked_cows,
               COALESCE(SUM(mp.morning_yield), 0) AS morning_yield,
               COALESCE(SUM(mp.midday_yield), 0) AS midday_yield,
               COALESCE(SUM(mp.evening_yield), 0) AS evening_yield,
               COALESCE(SUM(mp.total_yield), 0) AS total_yield
        FROM milk_production mp
        JOIN cows c ON c.id = mp.cow_id AND c.farm_id = mp.farm_id
        WHERE mp.farm_id = ${farmId}
          AND mp.production_date = ${productionDate}::date
          AND mp.deleted_at IS NULL
          AND c.deleted_at IS NULL
          AND c.is_external = FALSE
      ),
      alerts AS (
        SELECT event_list.items,
               (SELECT COUNT(*)::int
                FROM health_records hr
                JOIN cows c ON c.id = hr.cow_id
                  AND c.farm_id = hr.farm_id
                  AND c.deleted_at IS NULL
                WHERE hr.farm_id = ${farmId}
                  AND hr.deleted_at IS NULL
                  AND hr.next_checkup_date <= ${productionDate}::date) AS alert_count
        FROM (
          SELECT COALESCE(json_agg(to_jsonb(alert)), '[]'::json) AS items
          FROM (
            SELECT hr.id, hr.cow_id, hr.record_type, hr.title,
                   hr.next_checkup_date::text AS next_due_date,
                   c.name AS cow_name, c.tag_id AS cow_tag_id
            FROM health_records hr
            JOIN cows c ON c.id = hr.cow_id AND c.farm_id = hr.farm_id AND c.deleted_at IS NULL
            WHERE hr.farm_id = ${farmId}
              AND hr.deleted_at IS NULL
              AND hr.next_checkup_date IS NOT NULL
              AND hr.next_checkup_date <= ${productionDate}::date + INTERVAL '1 day'
            ORDER BY hr.next_checkup_date DESC, hr.id
            LIMIT 50
          ) AS alert
        ) AS event_list
      )
      SELECT herd.total_cows, herd.active_cows,
             milk.milked_cows, milk.morning_yield, milk.midday_yield,
             milk.evening_yield, milk.total_yield, alerts.items AS alerts,
             alerts.alert_count
      FROM herd CROSS JOIN milk CROSS JOIN alerts
    `

    return { success: true, data: summary }
  } catch (error) {
    console.error('Error fetching dashboard summary:', error)
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    throw createError({ statusCode: 500, statusMessage: 'Failed to fetch dashboard summary' })
  }
})
