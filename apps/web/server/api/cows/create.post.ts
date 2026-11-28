import { createRlsSql } from '~/server/utils/rlsSql'

/**
 * Vercel API route for creating a cow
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

    const body = await readBody(event)
    const { name, tag_id, breed, color, age, weight, status, birth_date, sire, dam, genetic_line, notes } = body

    if (typeof name !== 'string' || !name.trim()) {
      throw createError({ statusCode: 400, statusMessage: 'Cow name is required' })
    }

    const normalizedName = name.trim()
    const normalizedTagId = typeof tag_id === 'string' && tag_id.trim() ? tag_id.trim() : null
    // `tag_number` is required by the original Neon schema, while RFID is
    // optional in the form. Use the cow's name as the fallback identifier.
    const tagNumber = normalizedTagId || normalizedName

    const sql = createRlsSql(event)
    
    const [cow] = await sql`
      INSERT INTO cows (farm_id, tag_number, name, tag_id, breed, color, age, weight, status, birth_date, sire, dam, genetic_line, notes)
      VALUES (${farmId}, ${tagNumber}, ${normalizedName}, ${normalizedTagId}, ${breed || null}, ${color || null}, ${age || null}, ${weight || null}, ${status || 'active'}, ${birth_date || null}, ${sire || null}, ${dam || null}, ${genetic_line || null}, ${notes || null})
      RETURNING *
    `

    return { success: true, data: cow }
  } catch (error) {
    console.error('Error creating cow:', error)
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    if (error instanceof Error) {
      throw createError({ statusCode: 500, statusMessage: 'Unable to save this cow. Please check the details and try again.' })
    }
    throw createError({ statusCode: 500, statusMessage: 'Failed to create cow' })
  }
})
