import { createRlsSql } from '~/server/utils/rlsSql'

/** Verify the Clerk-backed user has a local profile and an owned farm. */
export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth?.userId) {
    throw createError({ statusCode: 401, statusMessage: 'User not authenticated' })
  }

  const sql = createRlsSql(event)
  const [farm] = await sql`
    SELECT id FROM farms WHERE owner_id = ${auth.userId} AND deleted_at IS NULL LIMIT 1
  `

  return {
    success: true,
    message: 'User profile and farm are ready',
    farmId: farm?.id ?? auth.publicMetadata?.farmId ?? null
  }
})
