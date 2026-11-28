import { createRlsSql } from '~/server/utils/rlsSql'

export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth?.userId) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  const id = getRouterParam(event, 'id')
  const body = await readBody(event)
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Record ID is required' })

  const sql = createRlsSql(event)
  const farms = await sql`SELECT id FROM farms WHERE owner_id = ${auth.userId} AND deleted_at IS NULL LIMIT 1`
  const farmId = auth.publicMetadata?.farmId || farms[0]?.id
  if (!farmId) throw createError({ statusCode: 403, statusMessage: 'Farm not found for this account' })
  const [record] = await sql`
    UPDATE milk_production
    SET morning_yield = ${body.morning_yield},
        morning_time = ${body.morning_time},
        midday_yield = ${body.midday_yield},
        midday_time = ${body.midday_time},
        evening_yield = ${body.evening_yield},
        evening_time = ${body.evening_time},
        notes = ${body.notes}
    WHERE id = ${id} AND farm_id = ${farmId}
    RETURNING *
  `
  if (!record) throw createError({ statusCode: 404, statusMessage: 'Record not found' })
  return { success: true, data: record }
})
