import { createRlsSql } from '~/server/utils/rlsSql'

/**
 * Vercel API route for fetching health records
 */

export default defineEventHandler(async (event) => {
  try {
    const auth = event.context.auth
    if (!auth?.userId) {
      throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const farmId = auth?.publicMetadata?.farmId as string | undefined
    if (!farmId) {
      throw createError({ statusCode: 401, statusMessage: 'Farm ID required' })
    }

    const cowId = getQuery(event).cow_id as string | undefined

    const sql = createRlsSql(event)
    
    let healthRecords
    if (cowId) {
      healthRecords = await sql`
        SELECT hr.*, c.name as cow_name, c.tag_id as cow_tag_id
        FROM health_records hr
        JOIN cows c ON hr.cow_id = c.id
        WHERE hr.cow_id = ${cowId} AND hr.farm_id = ${farmId}
        ORDER BY hr.record_date DESC
      `
    } else {
      healthRecords = await sql`
        SELECT hr.*, c.name as cow_name, c.tag_id as cow_tag_id
        FROM health_records hr
        JOIN cows c ON hr.cow_id = c.id
        WHERE hr.farm_id = ${farmId}
        ORDER BY hr.record_date DESC
      `
    }

    return { success: true, data: healthRecords }
  } catch (error) {
    console.error('Error fetching health records:', error)
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    if (error instanceof Error) {
      throw createError({ statusCode: 500, statusMessage: error.message })
    }
    throw createError({ statusCode: 500, statusMessage: 'Failed to fetch health records' })
  }
})
