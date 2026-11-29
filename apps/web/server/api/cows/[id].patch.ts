import type { H3Event } from 'h3'
import { createRlsSql } from '~/server/utils/rlsSql'

type CowUpdateAuth = {
  userId?: string
  publicMetadata?: { farmId?: string }
}

type CowUpdate = {
  name: string
  tagId: string | null
  breed: string | null
  color: string | null
  age: number | null
  weight: number | null
  status: string
  birthDate: string | null
  sireId: string | null
  damId: string | null
  sire: string | null
  dam: string | null
  geneticLine: string | null
  notes: string | null
}

const validStatuses = new Set(['active', 'dry', 'bull', 'sold', 'deceased'])
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function requireFarmId(event: H3Event) {
  const auth = event.context.auth as unknown as CowUpdateAuth | undefined
  if (!auth?.userId) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  const farmId = auth.publicMetadata?.farmId
  if (!farmId) {
    throw createError({ statusCode: 403, statusMessage: 'Farm not found for this account' })
  }
  return farmId
}

function requireCowId(id: string | undefined) {
  if (!id || !uuidPattern.test(id)) {
    throw createError({ statusCode: 400, statusMessage: 'A valid cow ID is required' })
  }
  return id
}

function optionalText(value: unknown): string | null {
  if (value !== null && value !== undefined && typeof value !== 'string') {
    throw createError({ statusCode: 400, statusMessage: 'Text fields must be strings' })
  }
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function optionalParentId(value: unknown, label: string): string | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value !== 'string' || !uuidPattern.test(value)) {
    throw createError({ statusCode: 400, statusMessage: `Choose a valid ${label} from this herd` })
  }
  return value
}

function optionalNumber(value: unknown, field: string, max: number): number | null {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  if (!Number.isFinite(number) || number < 0 || number > max) {
    throw createError({ statusCode: 400, statusMessage: `${field} must be between 0 and ${max}` })
  }
  return number
}

function validateBirthDate(value: unknown): string | null {
  const rawDate = optionalText(value)
  if (!rawDate) return null

  // SQL DATE values are usually returned as YYYY-MM-DD, but some clients
  // serialize them as ISO datetimes. Keep the calendar date portion so a
  // timezone conversion cannot shift the animal's recorded birthday.
  const isoMatch = /^(\d{4}-\d{2}-\d{2})(?:$|T.+$)/.exec(rawDate)
  let birthDate = isoMatch?.[1] || ''
  const hasInvalidTimestamp = Boolean(isoMatch?.[0].includes('T') && Number.isNaN(Date.parse(rawDate)))

  // Also accept a date pasted in the common month/day/year format.
  if (!birthDate) {
    const localizedMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(rawDate)
    if (localizedMatch) {
      const month = localizedMatch[1]
      const day = localizedMatch[2]
      const year = localizedMatch[3]
      if (month && day && year) {
        birthDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
      }
    }
  }

  const parsedDate = new Date(`${birthDate}T00:00:00.000Z`)
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(birthDate)
    && !hasInvalidTimestamp
    && !Number.isNaN(parsedDate.getTime())
    && parsedDate.toISOString().slice(0, 10) === birthDate
  if (!valid) throw createError({ statusCode: 400, statusMessage: 'Enter a valid birth date' })
  return birthDate
}

function parseCowUpdate(body: Record<string, unknown>, existing: Record<string, unknown>): CowUpdate {
  const value = (key: string): unknown => Object.hasOwn(body, key) ? body[key] : existing[key]

  const name = optionalText(value('name'))
  if (!name) throw createError({ statusCode: 400, statusMessage: 'Cow name is required' })

  const rawStatus = value('status')
  if (typeof rawStatus !== 'string') {
    throw createError({ statusCode: 400, statusMessage: 'Choose a valid cow status' })
  }
  const status = rawStatus
  if (!validStatuses.has(status)) {
    throw createError({ statusCode: 400, statusMessage: 'Choose a valid cow status' })
  }

  return {
    name,
    tagId: optionalText(value('tag_id')),
    breed: optionalText(value('breed')),
    color: optionalText(value('color')),
    age: optionalNumber(value('age'), 'Age', 999.9),
    weight: optionalNumber(value('weight'), 'Weight', 99999.9),
    status,
    birthDate: validateBirthDate(value('birth_date')),
    sireId: optionalParentId(value('sire_id'), 'sire'),
    damId: optionalParentId(value('dam_id'), 'mother'),
    sire: optionalText(value('sire')),
    dam: optionalText(value('dam')),
    geneticLine: optionalText(value('genetic_line')),
    notes: optionalText(value('notes'))
  }
}

function mapUpdateError(error: unknown) {
  if (error && typeof error === 'object' && 'statusCode' in error) return error

  const code = error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
    ? error.code
    : ''
  if (code === '23505') {
    return createError({ statusCode: 409, statusMessage: 'That ear tag is already assigned to another cow' })
  }

  console.error('Error updating cow:', error)
  return createError({ statusCode: 500, statusMessage: 'Unable to update this cow. Please try again.' })
}

async function saveCowUpdate(event: H3Event, cowId: string, farmId: string, body: Record<string, unknown>) {
  try {
    const sql = createRlsSql(event)
    const [existing] = await sql`
      SELECT * FROM cows
      WHERE id = ${cowId} AND farm_id = ${farmId} AND deleted_at IS NULL
      LIMIT 1
    `
    if (!existing) throw createError({ statusCode: 404, statusMessage: 'Cow not found' })
    const updates = parseCowUpdate(body, existing)
    const parentLinks = [
      [updates.sireId, 'sire'],
      [updates.damId, 'mother']
    ] as const

    await Promise.all(parentLinks.map(async ([parentId, role]) => {
      if (!parentId) return
      if (parentId === cowId) {
        throw createError({ statusCode: 400, statusMessage: 'A cow cannot be its own parent' })
      }

      const [parent] = await sql`
        SELECT id, status FROM cows
        WHERE id = ${parentId} AND farm_id = ${farmId} AND deleted_at IS NULL
        LIMIT 1
      `
      if (!parent) throw createError({ statusCode: 400, statusMessage: `The selected ${role} is not in this herd` })
      if (role === 'sire' && parent.status !== 'bull') {
        throw createError({ statusCode: 400, statusMessage: 'A sire must be recorded as a bull' })
      }
      if (role === 'mother' && parent.status === 'bull') {
        throw createError({ statusCode: 400, statusMessage: 'A bull cannot be selected as the mother' })
      }

      const [cycle] = await sql`
        WITH RECURSIVE ancestors AS (
          SELECT id, sire_id, dam_id
          FROM cows
          WHERE id = ${parentId} AND farm_id = ${farmId} AND deleted_at IS NULL
          UNION
          SELECT parent.id, parent.sire_id, parent.dam_id
          FROM cows AS parent
          JOIN ancestors AS child ON parent.id = child.sire_id OR parent.id = child.dam_id
          WHERE parent.farm_id = ${farmId} AND parent.deleted_at IS NULL
        )
        SELECT id FROM ancestors WHERE id = ${cowId} LIMIT 1
      `
      if (cycle) throw createError({ statusCode: 400, statusMessage: 'This parent link would create a family tree cycle' })
    }))

    const [cow] = await sql`
      UPDATE cows
      SET name = ${updates.name},
          tag_number = ${updates.tagId || updates.name},
          tag_id = ${updates.tagId},
          breed = ${updates.breed},
          color = ${updates.color},
          age = ${updates.age},
          weight = ${updates.weight},
          status = ${updates.status},
          birth_date = ${updates.birthDate},
          sire_id = ${updates.sireId},
          dam_id = ${updates.damId},
          sire = ${updates.sire},
          dam = ${updates.dam},
          genetic_line = ${updates.geneticLine},
          notes = ${updates.notes},
          updated_at = NOW()
      WHERE id = ${cowId} AND farm_id = ${farmId} AND deleted_at IS NULL
      RETURNING *
    `

    if (!cow) throw createError({ statusCode: 404, statusMessage: 'Cow not found' })
    return { success: true, data: cow }
  } catch (error) {
    throw mapUpdateError(error)
  }
}

export default defineEventHandler(async (event) => {
  const farmId = requireFarmId(event)
  const cowId = requireCowId(getRouterParam(event, 'id'))
  const body = await readBody<unknown>(event)
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createError({ statusCode: 400, statusMessage: 'A cow update object is required' })
  }
  return saveCowUpdate(event, cowId, farmId, body as Record<string, unknown>)
})
