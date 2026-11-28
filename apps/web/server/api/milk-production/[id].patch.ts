import { createRlsSql } from '~/server/utils/rlsSql'

type MilkYieldField = 'morning_yield' | 'midday_yield' | 'evening_yield'
type MilkTimeField = 'morning_time' | 'midday_time' | 'evening_time'

const yieldFields: MilkYieldField[] = ['morning_yield', 'midday_yield', 'evening_yield']
const timeFields: MilkTimeField[] = ['morning_time', 'midday_time', 'evening_time']

export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth?.userId) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  const id = getRouterParam(event, 'id')
  const body = await readBody<Record<string, unknown>>(event) || {}
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Record ID is required' })

  const sql = createRlsSql(event)
  const farms = await sql`SELECT id FROM farms WHERE owner_id = ${auth.userId} AND deleted_at IS NULL LIMIT 1`
  const farmId = auth.publicMetadata?.farmId || farms[0]?.id
  if (!farmId) throw createError({ statusCode: 403, statusMessage: 'Farm not found for this account' })
  const [existingRecord] = await sql`
    SELECT id, morning_yield, midday_yield, evening_yield,
           morning_time, midday_time, evening_time, notes
    FROM milk_production
    WHERE id = ${id} AND farm_id = ${farmId}
  `
  if (!existingRecord) throw createError({ statusCode: 404, statusMessage: 'Record not found' })

  const yields = yieldFields.map((field) => {
    const value = Object.hasOwn(body, field) ? body[field] : existingRecord[field]
    const parsed = value == null || value === '' ? 0 : Number(value)
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 9999.99) {
      throw createError({ statusCode: 400, statusMessage: 'Milk yields must be finite values between 0 and 9999.99 liters.' })
    }
    return parsed
  })
  if (!yields.some(value => value > 0)) {
    throw createError({ statusCode: 400, statusMessage: 'Enter at least one milking amount greater than zero.' })
  }

  const times = timeFields.map((field) => {
    const value = Object.hasOwn(body, field) ? body[field] : existingRecord[field]
    if (value == null || value === '') return null
    if (typeof value !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?$/.test(value)) {
      throw createError({ statusCode: 400, statusMessage: 'Milking times must use a valid 24-hour time.' })
    }
    return value
  })

  const notes = Object.hasOwn(body, 'notes') ? body.notes : existingRecord.notes
  if (notes != null && typeof notes !== 'string') {
    throw createError({ statusCode: 400, statusMessage: 'Notes must be text.' })
  }

  const [record] = await sql`
    UPDATE milk_production
    SET morning_yield = ${yields[0]},
        morning_time = ${times[0]},
        midday_yield = ${yields[1]},
        midday_time = ${times[1]},
        evening_yield = ${yields[2]},
        evening_time = ${times[2]},
        notes = ${notes ?? null}
    WHERE id = ${id} AND farm_id = ${farmId}
    RETURNING *
  `
  if (!record) throw createError({ statusCode: 404, statusMessage: 'Record not found' })
  return { success: true, data: record }
})
