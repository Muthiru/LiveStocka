import { createRlsSql } from '~/server/utils/rlsSql'

/**
 * Vercel API route for fetching breeding events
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

    // Query breeding attempts for the user's farm
    const sql = createRlsSql(event)
    
    const breedingAttempts = await sql`
      SELECT ba.*, 
             cow.name as cow_name,
             sire.name as sire_name
      FROM breeding_attempts ba
      JOIN cows cow ON ba.cow_id = cow.id
      LEFT JOIN cows sire ON ba.sire_id = sire.id
      WHERE cow.farm_id = ${farmId}
      ORDER BY ba.created_at DESC
    `

    return {
      success: true,
      data: breedingAttempts
    }

  } catch (error) {
    console.error('Error fetching breeding events:', error)
    
    // Return appropriate error response
    if (error instanceof Error) {
      throw createError({
        statusCode: 500,
        statusMessage: error.message
      })
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch breeding events'
    })
  }
})
