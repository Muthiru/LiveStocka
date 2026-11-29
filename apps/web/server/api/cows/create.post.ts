import { createRlsSql } from '~/server/utils/rlsSql'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const validStatuses = new Set(['active', 'dry', 'bull', 'sold', 'deceased'])
type CowInput = Record<string, unknown>

function parseCowBody(body: unknown): CowInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createError({ statusCode: 400, statusMessage: 'Cow details are required' })
  }
  return body as CowInput
}

function optionalParentId(value: unknown, label: string): string | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value !== 'string' || !uuidPattern.test(value)) {
    throw createError({ statusCode: 400, statusMessage: `Choose a valid ${label} from this herd` })
  }
  return value
}

function numberOrNull(value: unknown, field: string, max: number): number | null {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  if (!Number.isFinite(number) || number < 0 || number > max) {
    throw createError({ statusCode: 400, statusMessage: `${field} must be between 0 and ${max}` })
  }
  return number
}

function optionalText(value: unknown): string | null {
  return typeof value === 'string' ? value.trim() || null : null
}

function normalizeBirthDate(value: unknown): string | null {
  const date = typeof value === 'string' && value.trim() ? value.trim() : null
  if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date)
    || Number.isNaN(Date.parse(`${date}T00:00:00.000Z`))
    || new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) !== date)) {
    throw createError({ statusCode: 400, statusMessage: 'Enter a valid birth date' })
  }
  return date
}

function normalizeCow(data: CowInput) {
  if (typeof data.name !== 'string' || !data.name.trim()) {
    throw createError({ statusCode: 400, statusMessage: 'Cow name is required' })
  }
  const status = typeof data.status === 'string' ? data.status : 'active'
  if (!validStatuses.has(status)) throw createError({ statusCode: 400, statusMessage: 'Choose a valid cow status' })
  const name = data.name.trim()
  const tagId = optionalText(data.tag_id)
  return {
    name,
    tagId,
    tagNumber: tagId || name,
    breed: optionalText(data.breed),
    color: optionalText(data.color),
    age: numberOrNull(data.age, 'Age', 999.9),
    weight: numberOrNull(data.weight, 'Weight', 99999.9),
    status,
    birthDate: normalizeBirthDate(data.birth_date),
    sireId: optionalParentId(data.sire_id, 'sire'),
    damId: optionalParentId(data.dam_id, 'mother'),
    sire: optionalText(data.sire),
    dam: optionalText(data.dam),
    geneticLine: optionalText(data.genetic_line),
    notes: optionalText(data.notes)
  }
}

async function validateParent(sql: ReturnType<typeof createRlsSql>, farmId: string, parentId: string | null, role: 'sire' | 'mother') {
  if (!parentId) return
  const [parent] = await sql`
    SELECT id, status FROM cows
    WHERE id = ${parentId} AND farm_id = ${farmId} AND deleted_at IS NULL
    LIMIT 1
  `
  if (!parent) throw createError({ statusCode: 400, statusMessage: `The selected ${role} is not in this herd` })
  if (role === 'sire' && parent.status !== 'bull') throw createError({ statusCode: 400, statusMessage: 'A sire must be recorded as a bull' })
  if (role === 'mother' && parent.status === 'bull') throw createError({ statusCode: 400, statusMessage: 'A bull cannot be selected as the mother' })
}

async function insertCow(sql: ReturnType<typeof createRlsSql>, farmId: string, cow: ReturnType<typeof normalizeCow>) {
  const [created] = await sql`
    INSERT INTO cows (farm_id, tag_number, name, tag_id, breed, color, age, weight, status, birth_date, sire_id, dam_id, sire, dam, genetic_line, notes)
    VALUES (${farmId}, ${cow.tagNumber}, ${cow.name}, ${cow.tagId}, ${cow.breed}, ${cow.color}, ${cow.age}, ${cow.weight}, ${cow.status}, ${cow.birthDate}, ${cow.sireId}, ${cow.damId}, ${cow.sire}, ${cow.dam}, ${cow.geneticLine}, ${cow.notes})
    RETURNING *
  `
  return created
}

export default defineEventHandler(async (event) => {
  try {
    const auth = event.context.auth as unknown as { userId?: string; publicMetadata?: { farmId?: string } }
    if (!auth?.userId) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    const farmId = auth.publicMetadata?.farmId
    if (!farmId) throw createError({ statusCode: 401, statusMessage: 'Farm ID required' })

    const cow = normalizeCow(parseCowBody(await readBody<unknown>(event)))
    const sql = createRlsSql(event)
    await Promise.all([
      validateParent(sql, farmId, cow.sireId, 'sire'),
      validateParent(sql, farmId, cow.damId, 'mother')
    ])
    return { success: true, data: await insertCow(sql, farmId, cow) }
  } catch (error) {
    console.error('Error creating cow:', error)
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    throw createError({ statusCode: 500, statusMessage: 'Unable to save this cow. Please check the details and try again.' })
  }
})
