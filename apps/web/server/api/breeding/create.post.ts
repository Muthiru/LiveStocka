import { createRlsSql } from '~/server/utils/rlsSql'
import { cowBreeds } from '~/utils/cowBreeds'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
type Data = Record<string, unknown>

function badRequest(message: string): never {
  throw createError({ statusCode: 400, statusMessage: message })
}

function parseBody(body: unknown): Data {
  if (!body || typeof body !== 'object' || Array.isArray(body)) badRequest('A breeding attempt is required')
  return body as Data
}

function parseNumericValue(value: unknown, field: string, max: number): number | null {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  if (!Number.isFinite(number) || number < 0 || number > max) {
    badRequest(`${field} must be between 0 and ${max}`)
  }
  return number
}

function requireUuid(value: unknown, message: string): string {
  if (typeof value !== 'string' || !uuidPattern.test(value)) badRequest(message)
  return value
}

function normalizeInput(data: Data) {
  const cowId = requireUuid(data.cow_id, 'Choose a valid cow')
  const sireId = data.sire_id == null ? null : requireUuid(data.sire_id, 'Choose a valid sire')
  const heatEventId = data.heat_event_id == null ? null : requireUuid(data.heat_event_id, 'Choose a valid heat event')
  const sireBreed = typeof data.sire_breed === 'string' && data.sire_breed.trim() ? data.sire_breed.trim() : null
  if (sireBreed && !(cowBreeds as readonly string[]).includes(sireBreed)) badRequest('Choose a valid bull breed')
  if (!sireId && !heatEventId) badRequest('Select a sire or link this attempt to a heat event')

  const method = typeof data.method === 'string' && ['ai', 'natural'].includes(data.method) ? data.method : 'ai'
  const attemptTime = typeof data.attempt_time === 'string' ? data.attempt_time : new Date().toISOString()
  if (Number.isNaN(Date.parse(attemptTime))) badRequest('Enter a valid breeding date')
  const bcs = parseNumericValue(data.bcs, 'Body condition score', 5)
  if (bcs !== null && bcs < 1) badRequest('Body condition score must be at least 1')

  return {
    cowId,
    sireId,
    heatEventId,
    sireBreed,
    method,
    attemptTime,
    bcs,
    cost: parseNumericValue(data.cost, 'Cost', 99999999),
    semenBatch: normalizeText(data.semen_batch),
    technician: normalizeText(data.technician),
    notes: normalizeText(data.notes)
  }
}

function normalizeText(value: unknown): string | null {
  return typeof value === 'string' ? value.trim() || null : null
}

async function validateReferences(sql: ReturnType<typeof createRlsSql>, farmId: string, input: ReturnType<typeof normalizeInput>) {
  const [cow] = await sql`
    SELECT id FROM cows
    WHERE id = ${input.cowId} AND farm_id = ${farmId} AND deleted_at IS NULL
    LIMIT 1
  `
  if (!cow) throw createError({ statusCode: 404, statusMessage: 'Cow not found in this herd' })

  if (input.sireId) {
    const [sire] = await sql`
      SELECT id FROM cows
      WHERE id = ${input.sireId} AND farm_id = ${farmId} AND status = 'bull' AND deleted_at IS NULL
      LIMIT 1
    `
    if (!sire) badRequest('Choose a bull from this herd as the sire')
  }

  if (input.heatEventId) {
    const [heat] = await sql`
      SELECT id FROM heat_events
      WHERE id = ${input.heatEventId} AND cow_id = ${input.cowId} AND farm_id = ${farmId} AND deleted_at IS NULL
      LIMIT 1
    `
    if (!heat) badRequest('The heat event is not recorded for this cow')
  }
}

export default defineEventHandler(async (event) => {
  try {
    const auth = event.context.auth as unknown as { userId?: string; publicMetadata?: { farmId?: string } }
    if (!auth?.userId) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    const farmId = auth.publicMetadata?.farmId
    if (!farmId) throw createError({ statusCode: 403, statusMessage: 'Farm not found for this account' })

    const input = normalizeInput(parseBody(await readBody<unknown>(event)))
    const sql = createRlsSql(event)
    await validateReferences(sql, farmId, input)
    const [breedingEvent] = await sql`
      INSERT INTO breeding_attempts
        (cow_id, farm_id, heat_event_id, sire_id, sire_breed, method, attempt_time, semen_batch, technician, bcs, cost, notes, result)
      VALUES (
        ${input.cowId}, ${farmId}, ${input.heatEventId}, ${input.sireId}, ${input.sireBreed}, ${input.method}, ${input.attemptTime}::timestamptz,
        ${input.semenBatch}, ${input.technician}, ${input.bcs}, ${input.cost}, ${input.notes}, 'pending'
      )
      RETURNING *
    `
    return { success: true, data: breedingEvent }
  } catch (error) {
    console.error('Error creating breeding event:', error)
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    throw createError({ statusCode: 500, statusMessage: 'Failed to create breeding event' })
  }
})
