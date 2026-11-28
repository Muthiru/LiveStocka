import { createRlsSql } from '~/server/utils/rlsSql'

/**
 * Vercel API route for creating a health record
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
    const { cow_id, record_type, title, record_date, record_time, description, vaccine_name, medication_name, dosage, administered_by, next_checkup_date, disease_name, symptoms, diagnosis, treatment_plan, recovery_status, vet_name, vet_contact, cost, notes } = body

    if (!cow_id || !record_type || !title || !record_date) {
      throw createError({ statusCode: 400, statusMessage: 'cow_id, record_type, title, and record_date are required' })
    }

    // Verify cow belongs to farm
    const sql = createRlsSql(event)
    const [cow] = await sql`
      SELECT id FROM cows WHERE id = ${cow_id} AND farm_id = ${farmId}
    `
    
    if (!cow) {
      throw createError({ statusCode: 404, statusMessage: 'Cow not found' })
    }

    const [healthRecord] = await sql`
      INSERT INTO health_records (cow_id, farm_id, record_type, title, record_date, record_time, description, vaccine_name, medication_name, dosage, administered_by, next_checkup_date, disease_name, symptoms, diagnosis, treatment_plan, recovery_status, vet_name, vet_contact, cost, notes)
      VALUES (${cow_id}, ${farmId}, ${record_type}, ${title}, ${record_date}, ${record_time || null}, ${description || null}, ${vaccine_name || null}, ${medication_name || null}, ${dosage || null}, ${administered_by || null}, ${next_checkup_date || null}, ${disease_name || null}, ${symptoms || null}, ${diagnosis || null}, ${treatment_plan || null}, ${recovery_status || null}, ${vet_name || null}, ${vet_contact || null}, ${cost || null}, ${notes || null})
      RETURNING *
    `

    return { success: true, data: healthRecord }
  } catch (error) {
    console.error('Error creating health record:', error)
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    if (error instanceof Error) {
      throw createError({ statusCode: 500, statusMessage: error.message })
    }
    throw createError({ statusCode: 500, statusMessage: 'Failed to create health record' })
  }
})
