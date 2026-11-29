import { createRlsSql } from '~/server/utils/rlsSql'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export default defineEventHandler(async (event) => {
  const auth = event.context.auth as unknown as { userId?: string; publicMetadata?: { farmId?: string } }
  if (!auth?.userId) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  const farmId = auth.publicMetadata?.farmId
  if (!farmId) throw createError({ statusCode: 403, statusMessage: 'Farm not found for this account' })

  const cowId = getRouterParam(event, 'id')
  if (!cowId || !uuidPattern.test(cowId)) throw createError({ statusCode: 400, statusMessage: 'A valid cow ID is required' })

  try {
    const sql = createRlsSql(event)
    const [deletedCow] = await sql`
      WITH target AS MATERIALIZED (
        SELECT id, farm_id, name FROM cows
        WHERE id = ${cowId} AND farm_id = ${farmId} AND deleted_at IS NULL
        FOR UPDATE
      ), detached_offspring AS (
        UPDATE cows AS child
        SET sire = CASE WHEN child.sire_id = target.id THEN COALESCE(NULLIF(BTRIM(child.sire), ''), target.name) ELSE child.sire END,
            dam = CASE WHEN child.dam_id = target.id THEN COALESCE(NULLIF(BTRIM(child.dam), ''), target.name) ELSE child.dam END,
            sire_id = CASE WHEN child.sire_id = target.id THEN NULL ELSE child.sire_id END,
            dam_id = CASE WHEN child.dam_id = target.id THEN NULL ELSE child.dam_id END,
            updated_at = NOW()
        FROM target
        WHERE child.farm_id = target.farm_id AND child.id <> target.id AND child.deleted_at IS NULL
          AND (child.sire_id = target.id OR child.dam_id = target.id)
        RETURNING child.id
      ), deleted AS (
        UPDATE cows AS cow
        SET deleted_at = NOW(), updated_at = NOW()
        FROM target
        WHERE cow.id = target.id
        RETURNING cow.id
      )
      SELECT id FROM deleted
    `
    if (!deletedCow) throw createError({ statusCode: 404, statusMessage: 'Cow not found' })
    return { success: true, data: { id: deletedCow.id } }
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    console.error('Error deleting cow:', error)
    throw createError({ statusCode: 500, statusMessage: 'Unable to delete this cow. Please try again.' })
  }
})
