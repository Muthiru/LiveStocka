import { createRlsSql } from '~/server/utils/rlsSql'

/**
 * Vercel API route for fetching a single cow by ID
 */

export default defineEventHandler(async (event) => {
  try {
    const id = getRouterParam(event, 'id')
    if (!id) {
      throw createError({ statusCode: 400, statusMessage: 'Cow ID required' })
    }

    // Get user from Clerk JWT
    const auth = event.context.auth
    if (!auth?.userId) {
      throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const farmId = auth?.publicMetadata?.farmId as string | undefined
    if (!farmId) {
      throw createError({ statusCode: 401, statusMessage: 'Farm ID required' })
    }

    const sql = createRlsSql(event)
    
    const [cow] = await sql`
      SELECT * FROM cows 
      WHERE id = ${id} AND farm_id = ${farmId}
    `
    
    if (!cow) {
      throw createError({ statusCode: 404, statusMessage: 'Cow not found' })
    }

    return { success: true, data: cow }
  } catch (error) {
    console.error('Error fetching cow:', error)
    if (error instanceof Error) {
      throw createError({ statusCode: 500, statusMessage: error.message })
    }
    throw createError({ statusCode: 500, statusMessage: 'Failed to fetch cow' })
  }
})
