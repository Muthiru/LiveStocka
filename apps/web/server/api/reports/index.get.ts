import { createRlsSql } from '~/server/utils/rlsSql'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function isDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export default defineEventHandler(async (event) => {
  const auth = event.context.auth as unknown as { userId?: string; publicMetadata?: { farmId?: string } }
  if (!auth?.userId) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  const farmId = auth.publicMetadata?.farmId
  if (!farmId) throw createError({ statusCode: 403, statusMessage: 'Farm not found for this account' })

  const query = getQuery(event)
  const from = typeof query.from === 'string' ? query.from : ''
  const to = typeof query.to === 'string' ? query.to : ''
  const requestedCowId = query.cowId
  if (!isDateOnly(from) || !isDateOnly(to) || from > to) {
    throw createError({ statusCode: 400, statusMessage: 'Choose a valid report date range' })
  }
  if (requestedCowId !== undefined && (typeof requestedCowId !== 'string' || !uuidPattern.test(requestedCowId))) {
    throw createError({ statusCode: 400, statusMessage: 'Choose a valid cow' })
  }
  const cowId = typeof requestedCowId === 'string' ? requestedCowId : null

  try {
    const sql = createRlsSql(event)
    const [overview, milkTrend, reproductionTrend, breedingMethods, pregnancyOutcomes, healthTypes, healthFollowUps] = await Promise.all([
      sql`
        SELECT
          (SELECT COUNT(*)::int FROM cows c WHERE c.farm_id = ${farmId} AND c.deleted_at IS NULL AND c.is_external = FALSE
            AND (${cowId}::uuid IS NULL OR c.id = ${cowId}::uuid)) AS herd_size,
          (SELECT COUNT(*)::int FROM cows c WHERE c.farm_id = ${farmId} AND c.deleted_at IS NULL AND c.is_external = FALSE AND c.status = 'active'
            AND (${cowId}::uuid IS NULL OR c.id = ${cowId}::uuid)) AS active_cows,
          (SELECT COALESCE(SUM(mp.total_yield), 0)::numeric FROM milk_production mp
            JOIN cows c ON c.id = mp.cow_id AND c.farm_id = mp.farm_id
            WHERE mp.farm_id = ${farmId} AND mp.deleted_at IS NULL AND c.deleted_at IS NULL
              AND mp.production_date BETWEEN ${from}::date AND ${to}::date
              AND (${cowId}::uuid IS NULL OR mp.cow_id = ${cowId}::uuid)) AS milk_total,
          (SELECT COUNT(*)::int FROM breeding_attempts ba
            JOIN cows c ON c.id = ba.cow_id AND c.farm_id = ba.farm_id
            WHERE ba.farm_id = ${farmId} AND ba.deleted_at IS NULL AND c.deleted_at IS NULL
              AND ba.attempt_time::date BETWEEN ${from}::date AND ${to}::date
              AND (${cowId}::uuid IS NULL OR ba.cow_id = ${cowId}::uuid)) AS breeding_attempts,
          (SELECT COUNT(*)::int FROM health_records hr
            JOIN cows c ON c.id = hr.cow_id AND c.farm_id = hr.farm_id
            WHERE hr.farm_id = ${farmId} AND hr.deleted_at IS NULL AND c.deleted_at IS NULL
              AND hr.next_checkup_date < CURRENT_DATE
              AND (${cowId}::uuid IS NULL OR hr.cow_id = ${cowId}::uuid)) AS overdue_checks,
          (SELECT COUNT(DISTINCT mp.cow_id)::int FROM milk_production mp
            JOIN cows c ON c.id = mp.cow_id AND c.farm_id = mp.farm_id
            WHERE mp.farm_id = ${farmId} AND mp.deleted_at IS NULL AND c.deleted_at IS NULL
              AND mp.production_date BETWEEN ${from}::date AND ${to}::date
              AND (${cowId}::uuid IS NULL OR mp.cow_id = ${cowId}::uuid)) AS cows_with_milk_records
      `,
      sql`
        SELECT mp.production_date::text AS date,
               SUM(mp.total_yield)::numeric AS total,
               SUM(mp.morning_yield)::numeric AS morning,
               SUM(mp.midday_yield)::numeric AS midday,
               SUM(mp.evening_yield)::numeric AS evening,
               COUNT(DISTINCT mp.cow_id)::int AS cows_recorded
        FROM milk_production mp
        JOIN cows c ON c.id = mp.cow_id AND c.farm_id = mp.farm_id
        WHERE mp.farm_id = ${farmId} AND mp.deleted_at IS NULL AND c.deleted_at IS NULL
          AND mp.production_date BETWEEN ${from}::date AND ${to}::date
          AND (${cowId}::uuid IS NULL OR mp.cow_id = ${cowId}::uuid)
        GROUP BY mp.production_date ORDER BY mp.production_date ASC
      `,
      sql`
        SELECT activity.date::text AS date,
               SUM(activity.heats)::int AS heats,
               SUM(activity.attempts)::int AS attempts
        FROM (
          SELECT he.event_time::date AS date, COUNT(*) AS heats, 0 AS attempts
          FROM heat_events he JOIN cows c ON c.id = he.cow_id AND c.farm_id = he.farm_id
          WHERE he.farm_id = ${farmId} AND he.deleted_at IS NULL AND c.deleted_at IS NULL
            AND he.event_time::date BETWEEN ${from}::date AND ${to}::date
            AND (${cowId}::uuid IS NULL OR he.cow_id = ${cowId}::uuid)
          GROUP BY he.event_time::date
          UNION ALL
          SELECT ba.attempt_time::date AS date, 0 AS heats, COUNT(*) AS attempts
          FROM breeding_attempts ba JOIN cows c ON c.id = ba.cow_id AND c.farm_id = ba.farm_id
          WHERE ba.farm_id = ${farmId} AND ba.deleted_at IS NULL AND c.deleted_at IS NULL
            AND ba.attempt_time::date BETWEEN ${from}::date AND ${to}::date
            AND (${cowId}::uuid IS NULL OR ba.cow_id = ${cowId}::uuid)
          GROUP BY ba.attempt_time::date
        ) activity
        GROUP BY activity.date ORDER BY activity.date ASC
      `,
      sql`
        SELECT COALESCE(ba.method, 'unspecified') AS method, COUNT(*)::int AS count
        FROM breeding_attempts ba JOIN cows c ON c.id = ba.cow_id AND c.farm_id = ba.farm_id
        WHERE ba.farm_id = ${farmId} AND ba.deleted_at IS NULL AND c.deleted_at IS NULL
          AND ba.attempt_time::date BETWEEN ${from}::date AND ${to}::date
          AND (${cowId}::uuid IS NULL OR ba.cow_id = ${cowId}::uuid)
        GROUP BY COALESCE(ba.method, 'unspecified') ORDER BY count DESC
      `,
      sql`
        SELECT COALESCE(pc.result, 'unspecified') AS result, COUNT(*)::int AS count
        FROM pregnancy_checks pc JOIN cows c ON c.id = pc.cow_id AND c.farm_id = pc.farm_id
        WHERE pc.farm_id = ${farmId} AND pc.deleted_at IS NULL AND c.deleted_at IS NULL
          AND pc.check_date BETWEEN ${from}::date AND ${to}::date
          AND (${cowId}::uuid IS NULL OR pc.cow_id = ${cowId}::uuid)
        GROUP BY COALESCE(pc.result, 'unspecified') ORDER BY count DESC
      `,
      sql`
        SELECT COALESCE(hr.record_type, 'other') AS record_type, COUNT(*)::int AS count
        FROM health_records hr JOIN cows c ON c.id = hr.cow_id AND c.farm_id = hr.farm_id
        WHERE hr.farm_id = ${farmId} AND hr.deleted_at IS NULL AND c.deleted_at IS NULL
          AND hr.record_date BETWEEN ${from}::date AND ${to}::date
          AND (${cowId}::uuid IS NULL OR hr.cow_id = ${cowId}::uuid)
        GROUP BY COALESCE(hr.record_type, 'other') ORDER BY count DESC
      `,
      sql`
        SELECT hr.id, hr.cow_id, c.name AS cow_name, c.tag_id AS cow_tag_id,
               hr.title, hr.record_type, hr.next_checkup_date::text AS due_date
        FROM health_records hr JOIN cows c ON c.id = hr.cow_id AND c.farm_id = hr.farm_id
        WHERE hr.farm_id = ${farmId} AND hr.deleted_at IS NULL AND c.deleted_at IS NULL
          AND hr.next_checkup_date IS NOT NULL AND hr.next_checkup_date <= CURRENT_DATE + INTERVAL '30 days'
          AND (${cowId}::uuid IS NULL OR hr.cow_id = ${cowId}::uuid)
        ORDER BY hr.next_checkup_date ASC LIMIT 12
      `
    ])

    setHeader(event, 'Cache-Control', 'private, no-store')
    return {
      success: true,
      data: { overview: overview[0], milkTrend, reproductionTrend, breedingMethods, pregnancyOutcomes, healthTypes, healthFollowUps }
    }
  } catch (error) {
    console.error('Error fetching reports analytics:', error)
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    throw createError({ statusCode: 500, statusMessage: 'Failed to load reports analytics' })
  }
})
