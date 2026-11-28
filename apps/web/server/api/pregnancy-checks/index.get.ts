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

  const { cowId } = getQuery(event)

  try {
    const sql = createRlsSql(event)

    let pregnancyChecks
    if (cowId) {
      pregnancyChecks = await sql`
        SELECT * FROM pregnancy_checks 
        WHERE cow_id = ${cowId} AND farm_id = ${farmId}
        ORDER BY check_date DESC
      `
    } else {
      pregnancyChecks = await sql`
        SELECT * FROM pregnancy_checks 
        WHERE farm_id = ${farmId}
        ORDER BY check_date DESC
      `
    }

    return {
      success: true,
      data: pregnancyChecks
    }
  } catch (error) {
    console.error('Error fetching pregnancy checks:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch pregnancy checks'
    })
  }
})
