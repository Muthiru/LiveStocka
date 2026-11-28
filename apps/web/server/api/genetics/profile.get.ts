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

  if (!cowId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request: cowId is required'
    })
  }

  try {
    const sql = createRlsSql(event)

    // Get cow details
    const cow = await sql`
      SELECT id, name, sire_id, dam_id, breed, birth_date 
      FROM cows 
      WHERE id = ${cowId} AND farm_id = ${farmId}
    `

    if (cow.length === 0) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Cow not found'
      })
    }

    // Get sire information
    let sire = null
    if (cow[0]?.sire_id) {
      const sireData = await sql`
        SELECT id, name, breed FROM cows WHERE id = ${cow[0].sire_id}
      `
      sire = sireData[0] || null
    }

    // Get dam information
    let dam = null
    if (cow[0]?.dam_id) {
      const damData = await sql`
        SELECT id, name, breed FROM cows WHERE id = ${cow[0].dam_id}
      `
      dam = damData[0] || null
    }

    // Get offspring count
    const offspring = await sql`
      SELECT COUNT(*) as count FROM cows 
      WHERE sire_id = ${cowId} OR dam_id = ${cowId}
    `

    return {
      success: true,
      data: {
        cow: cow[0],
        sire,
        dam,
        offspringCount: offspring[0]?.count || 0
      }
    }
  } catch (error) {
    console.error('Error getting genetic profile:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to get genetic profile'
    })
  }
})
