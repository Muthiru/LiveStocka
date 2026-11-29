import { createRlsSql } from '~/server/utils/rlsSql'

export default defineEventHandler(async (event) => {
  const { farmId } = getQuery(event)

  if (!farmId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request: farmId is required'
    })
  }

  try {
    const sql = createRlsSql(event)

    // Public endpoint to read cows for a specific farm
    // This is for public sharing or external integrations
    const cows = await sql`
      SELECT id, name, breed, sex, birth_date, status 
      FROM cows 
      WHERE farm_id = ${farmId} AND is_external = FALSE AND deleted_at IS NULL
      ORDER BY created_at DESC
      LIMIT 50
    `

    return {
      success: true,
      data: cows
    }
  } catch (error) {
    console.error('Error fetching public cows:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch cows'
    })
  }
})
