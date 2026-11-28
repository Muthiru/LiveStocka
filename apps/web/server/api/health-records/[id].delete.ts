import { createRlsSql } from '~/server/utils/rlsSql'

export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth?.userId) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Record ID is required' })
  const farmId = auth.publicMetadata?.farmId
  if (!farmId) throw createError({ statusCode: 403, statusMessage: 'Farm not found for this account' })

  const sql = createRlsSql(event)
  const [record] = await sql`
    DELETE FROM health_records
    WHERE id = ${id} AND farm_id = ${farmId}
    RETURNING id
  `
  if (!record) throw createError({ statusCode: 404, statusMessage: 'Health record not found' })
  return { success: true }
})
