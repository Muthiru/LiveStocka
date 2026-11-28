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

  const body = await readBody(event)
  const { cow_id, check_date, result, notes, expected_calving_date } = body

  if (!cow_id || !check_date || !result) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request: cow_id, check_date, and result are required'
    })
  }

  try {
    const sql = createRlsSql(event)

    // Verify the cow belongs to the farm
    const cow = await sql`
      SELECT id FROM cows WHERE id = ${cow_id} AND farm_id = ${farmId}
    `

    if (cow.length === 0) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Cow not found'
      })
    }

    // Create the pregnancy check
    const resultData = await sql`
      INSERT INTO pregnancy_checks (cow_id, farm_id, check_date, result, notes, expected_calving_date, created_at)
      VALUES (${cow_id}, ${farmId}, ${check_date}, ${result}, ${notes || null}, ${expected_calving_date || null}, NOW())
      RETURNING *
    `

    // If pregnant, update the cow's status
    if (result === 'pregnant') {
      await sql`
        UPDATE cows 
        SET status = 'pregnant', 
            expected_calving_date = ${expected_calving_date || null}
        WHERE id = ${cow_id}
      `
    }

    return {
      success: true,
      data: resultData[0]
    }
  } catch (error) {
    console.error('Error creating pregnancy check:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to create pregnancy check'
    })
  }
})
