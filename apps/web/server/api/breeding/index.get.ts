import { createRlsSql } from '~/server/utils/rlsSql'

/**
 * Vercel API route for fetching breeding events
 * Neon database access through the authenticated API route
 */

export default defineEventHandler(async (event) => {
  try {
    // Get user from Clerk JWT (added by middleware)
    const auth = event.context.auth as unknown as { userId?: string; publicMetadata?: { farmId?: string } }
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
    
    const requestedCowId = getQuery(event).cowId
    if (requestedCowId !== undefined && (typeof requestedCowId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestedCowId))) {
      throw createError({ statusCode: 400, statusMessage: 'A valid cow ID is required' })
    }
    const cowId = typeof requestedCowId === 'string' ? requestedCowId : null
    const breedingAttempts = await sql`
      SELECT ba.*, 
             cow.name as cow_name,
             sire.name as sire_name
      FROM breeding_attempts ba
      JOIN cows cow ON ba.cow_id = cow.id AND cow.farm_id = ba.farm_id
      LEFT JOIN cows sire ON ba.sire_id = sire.id AND sire.farm_id = ba.farm_id
      WHERE ba.farm_id = ${farmId}
        AND ba.deleted_at IS NULL
        AND cow.deleted_at IS NULL
        AND (${cowId}::uuid IS NULL OR ba.cow_id = ${cowId}::uuid)
      ORDER BY ba.created_at DESC
    `

    return {
      success: true,
      data: breedingAttempts
    }

  } catch (error) {
    console.error('Error fetching breeding events:', error)
    
    // Return appropriate error response
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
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
