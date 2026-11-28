import { createRlsSql } from '~/server/utils/rlsSql'

/**
 * Vercel API route for creating breeding events
 * Neon database access through the authenticated API route
 */

export default defineEventHandler(async (event) => {
  try {
    // Get user from Clerk JWT (added by middleware)
    const auth = event.context.auth
    if (!auth?.userId) {
      throw createError({ 
        statusCode: 401, 
        statusMessage: 'Unauthorized' 
      })
    }

    // Get farm_id from Clerk custom claims (publicMetadata)
    const farmId = auth?.publicMetadata?.farmId as string | undefined
    if (!farmId) {
      throw createError({ 
        statusCode: 401, 
        statusMessage: 'Farm ID required - configure Clerk custom claims' 
      })
    }

    // Parse request body
    const body = await readBody(event)
    const { cow_id, sire_id, attempt_time, notes } = body

    // Validate required fields
    if (!cow_id || !sire_id || !attempt_time) {
      throw createError({ 
        statusCode: 400, 
        statusMessage: 'Missing required fields: cow_id, sire_id, attempt_time' 
      })
    }

    // Validate that both cows belong to the same farm
    const sql = createRlsSql(event)
    
    const [cow] = await sql`
      SELECT id, farm_id FROM cows 
      WHERE id = ${cow_id} AND farm_id = ${farmId}
    `
    
    if (!cow) {
      throw createError({ 
        statusCode: 404, 
        statusMessage: 'Cow not found or does not belong to your farm' 
      })
    }

    const [sire] = await sql`
      SELECT id, farm_id FROM cows 
      WHERE id = ${sire_id} AND farm_id = ${farmId}
    `
    
    if (!sire) {
      throw createError({ 
        statusCode: 404, 
        statusMessage: 'Sire cow not found or does not belong to your farm' 
      })
    }

    // Insert breeding attempt
    const [breedingEvent] = await sql`
      INSERT INTO breeding_attempts (cow_id, farm_id, sire_id, attempt_time, notes, result)
      VALUES (${cow_id}, ${farmId}, ${sire_id}, ${attempt_time}, ${notes || null}, 'pending')
      RETURNING *
    `

    return {
      success: true,
      data: breedingEvent
    }

  } catch (error) {
    console.error('Error creating breeding event:', error)
    
    // Return appropriate error response
    if (error instanceof Error) {
      throw createError({
        statusCode: 500,
        statusMessage: error.message
      })
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to create breeding event'
    })
  }
})
