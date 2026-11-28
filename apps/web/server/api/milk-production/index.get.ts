import { createRlsSql } from '~/server/utils/rlsSql'

/**
 * Vercel API route for fetching milk production records
 */

export default defineEventHandler(async (event) => {
  try {
    const auth = event.context.auth
    if (!auth?.userId) {
      throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const farmId = auth?.publicMetadata?.farmId as string | undefined
    const sql = createRlsSql(event)
    const farms = await sql`SELECT id FROM farms WHERE owner_id = ${auth.userId} AND deleted_at IS NULL LIMIT 1`
    const resolvedFarmId = farmId || farms[0]?.id
    if (!resolvedFarmId) throw createError({ statusCode: 403, statusMessage: 'Farm not found for this account' })

    const cowId = getQuery(event).cow_id as string | undefined

    let milkRecords
    if (cowId) {
      milkRecords = await sql`
        SELECT mp.id, mp.cow_id, mp.farm_id, mp.production_date::text AS production_date,
               mp.morning_time, mp.midday_time, mp.evening_time,
               mp.morning_yield, mp.midday_yield, mp.evening_yield, mp.total_yield,
               mp.notes, mp.created_at, mp.updated_at, mp.deleted_at,
               c.name as cow_name, c.tag_id as cow_tag_id
        FROM milk_production mp
        JOIN cows c ON mp.cow_id = c.id
        WHERE mp.cow_id = ${cowId} AND mp.farm_id = ${resolvedFarmId}
        ORDER BY mp.production_date DESC
      `
    } else {
      milkRecords = await sql`
        SELECT mp.id, mp.cow_id, mp.farm_id, mp.production_date::text AS production_date,
               mp.morning_time, mp.midday_time, mp.evening_time,
               mp.morning_yield, mp.midday_yield, mp.evening_yield, mp.total_yield,
               mp.notes, mp.created_at, mp.updated_at, mp.deleted_at,
               c.name as cow_name, c.tag_id as cow_tag_id
        FROM milk_production mp
        JOIN cows c ON mp.cow_id = c.id
        WHERE mp.farm_id = ${resolvedFarmId}
        ORDER BY mp.production_date DESC
      `
    }

    return { success: true, data: milkRecords }
  } catch (error) {
    console.error('Error fetching milk production records:', error)
    if (error instanceof Error && 'statusCode' in error) throw error
    if (error instanceof Error) {
      throw createError({ statusCode: 500, statusMessage: error.message })
    }
    throw createError({ statusCode: 500, statusMessage: 'Failed to fetch milk production records' })
  }
})
