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

    // Get the cow's breed and sex
    const cow = await sql`
      SELECT id, name, breed, sex, sire_id, dam_id 
      FROM cows 
      WHERE id = ${cowId} AND farm_id = ${farmId}
    `

    if (cow.length === 0) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Cow not found'
      })
    }

    // Only recommend for female cows
    if (cow[0]?.sex !== 'female') {
      return {
        success: true,
        data: []
      }
    }

    // Get potential sires from the same farm (male cows, not the cow itself or its relatives)
    const sires = await sql`
      SELECT id, name, breed, birth_date 
      FROM cows 
      WHERE farm_id = ${farmId}
      AND sex = 'male'
      AND id != ${cowId}
      AND id != ${cow[0]?.sire_id}
      AND id != ${cow[0]?.dam_id}
      ORDER BY birth_date DESC
      LIMIT 20
    `

    // Score each potential sire based on breed compatibility and age
    const recommendations = sires.map(sire => {
      let score = 50 // base score
      const reasons = []

      // Breed compatibility
      if (sire.breed === cow[0]?.breed) {
        score += 30
        reasons.push('Same breed')
      } else {
        score -= 10
        reasons.push('Different breed')
      }

      // Age consideration (prefer mature but not too old)
      const sireAge = sire.birth_date ? new Date().getFullYear() - new Date(sire.birth_date).getFullYear() : 0
      if (sireAge >= 2 && sireAge <= 8) {
        score += 20
        reasons.push('Optimal age')
      } else if (sireAge < 2) {
        score -= 15
        reasons.push('Too young')
      } else {
        score -= 10
        reasons.push('Older sire')
      }

      return {
        ...sire,
        score: Math.max(0, Math.min(100, score)),
        reasons
      }
    })

    // Sort by score and return top recommendations
    recommendations.sort((a, b) => b.score - a.score)

    return {
      success: true,
      data: recommendations.slice(0, 10)
    }
  } catch (error) {
    console.error('Error getting breeding recommendations:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to get breeding recommendations'
    })
  }
})
