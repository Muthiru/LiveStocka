import { createRlsSql } from '~/server/utils/rlsSql'

/**
 * Vercel API route for creating a milk production record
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

    const body = await readBody(event)
    const { cow_id, production_date, morning_yield, morning_time, midday_yield, midday_time, evening_yield, evening_time, notes } = body

    if (!cow_id || !production_date) {
      throw createError({ statusCode: 400, statusMessage: 'cow_id and production_date are required' })
    }

    const yields = [morning_yield, midday_yield, evening_yield].map(value => value == null || value === '' ? 0 : Number(value))
    if (yields.some(value => !Number.isFinite(value) || value < 0) || !yields.some(value => value > 0)) {
      throw createError({ statusCode: 400, statusMessage: 'Enter at least one milking amount greater than zero.' })
    }

    // Verify cow belongs to farm
    const [cow] = await sql`
      SELECT id FROM cows WHERE id = ${cow_id} AND farm_id = ${resolvedFarmId}
    `
    
    if (!cow) {
      throw createError({ statusCode: 404, statusMessage: 'Cow not found' })
    }

    const [existingRecord] = await sql`
      SELECT id FROM milk_production
      WHERE cow_id = ${cow_id} AND production_date = ${production_date} AND farm_id = ${resolvedFarmId}
      LIMIT 1
    `
    if (existingRecord) {
      throw createError({ statusCode: 409, statusMessage: 'A milk record already exists for this cow on that date. Edit the existing entry instead.' })
    }

    const [milkRecord] = await sql`
      INSERT INTO milk_production (cow_id, farm_id, production_date, morning_yield, morning_time, midday_yield, midday_time, evening_yield, evening_time, notes)
      VALUES (${cow_id}, ${resolvedFarmId}, ${production_date}, ${yields[0]}, ${morning_time || null}, ${yields[1]}, ${midday_time || null}, ${yields[2]}, ${evening_time || null}, ${notes || null})
      RETURNING *
    `

    return { success: true, data: milkRecord }
  } catch (error) {
    console.error('Error creating milk production record:', error)
    if (error instanceof Error && 'statusCode' in error) throw error
    if (error instanceof Error) {
      throw createError({ statusCode: 500, statusMessage: error.message })
    }
    throw createError({ statusCode: 500, statusMessage: 'Failed to create milk production record' })
  }
})
