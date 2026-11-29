import { createRlsSql } from '~/server/utils/rlsSql'

const editableFields = [
  'cow_id', 'record_type', 'title', 'record_date', 'record_time', 'description',
  'vaccine_name', 'medication_name', 'dosage', 'administered_by',
  'next_checkup_date', 'disease_name', 'symptoms', 'diagnosis',
  'treatment_plan', 'recovery_status', 'vet_name', 'vet_contact', 'cost', 'notes'
] as const

export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth?.userId) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Record ID is required' })

  const body = await readBody<Record<string, unknown>>(event) || {}
  const farmId = auth.publicMetadata?.farmId
  if (!farmId) throw createError({ statusCode: 403, statusMessage: 'Farm not found for this account' })

  const sql = createRlsSql(event)
  const [currentRecord] = await sql`SELECT * FROM health_records WHERE id = ${id} AND farm_id = ${farmId}`
  if (!currentRecord) throw createError({ statusCode: 404, statusMessage: 'Health record not found' })

  if (Object.hasOwn(body, 'next_due_date') && !Object.hasOwn(body, 'next_checkup_date')) {
    body.next_checkup_date = body.next_due_date
  }
  const merged = Object.fromEntries(editableFields.map((field) => {
    if (!Object.hasOwn(body, field)) return [field, currentRecord[field]]
    return [field, body[field] === '' ? null : body[field]]
  })) as Record<typeof editableFields[number], unknown>
  if (!merged.cow_id || !merged.record_type || !merged.title || !merged.record_date) {
    throw createError({ statusCode: 400, statusMessage: 'Cow, record type, title, and date are required' })
  }
  if (merged.cow_id !== currentRecord.cow_id) {
    const [cow] = await sql`SELECT id FROM cows WHERE id = ${merged.cow_id} AND farm_id = ${farmId}`
    if (!cow) throw createError({ statusCode: 404, statusMessage: 'Cow not found' })
  }

  const [record] = await sql`
    UPDATE health_records
    SET cow_id = ${merged.cow_id}, record_type = ${merged.record_type}, title = ${merged.title},
        record_date = ${merged.record_date}, record_time = ${merged.record_time}, description = ${merged.description},
        vaccine_name = ${merged.vaccine_name}, medication_name = ${merged.medication_name}, dosage = ${merged.dosage},
        administered_by = ${merged.administered_by}, next_checkup_date = ${merged.next_checkup_date},
        disease_name = ${merged.disease_name}, symptoms = ${merged.symptoms}, diagnosis = ${merged.diagnosis},
        treatment_plan = ${merged.treatment_plan}, recovery_status = ${merged.recovery_status}, vet_name = ${merged.vet_name},
        vet_contact = ${merged.vet_contact}, cost = ${merged.cost}, notes = ${merged.notes}, updated_at = NOW()
    WHERE id = ${id} AND farm_id = ${farmId}
    RETURNING *
  `
  if (!record) throw createError({ statusCode: 404, statusMessage: 'Health record not found' })
  return { success: true, data: record }
})
