import { createRlsSql } from '~/server/utils/rlsSql'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
type ParentRole = 'sire' | 'dam'
type ParentData = Record<string, unknown>

function requiredParentInput(body: unknown): { role: ParentRole; data: ParentData } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createError({ statusCode: 400, statusMessage: 'Parent details are required' })
  }
  const data = body as ParentData
  if (data.role !== 'sire' && data.role !== 'dam') throw createError({ statusCode: 400, statusMessage: 'Choose sire or dam' })
  const parentId = data.parent_id
  if ((data.is_external === true && parentId !== undefined && parentId !== null && parentId !== '')
    || (data.is_external !== true && typeof parentId !== 'string')) {
    throw createError({ statusCode: 400, statusMessage: 'Choose an existing cow or enter an external parent profile' })
  }
  return { role: data.role, data }
}

function externalParentFields(data: ParentData) {
  const name = typeof data.name === 'string' ? data.name.trim() : ''
  const externalReference = typeof data.external_reference === 'string' && data.external_reference.trim() ? data.external_reference.trim() : null
  const breed = typeof data.breed === 'string' && data.breed.trim() ? data.breed.trim() : null
  if (!name || name.length > 120) throw createError({ statusCode: 400, statusMessage: 'Enter a parent name up to 120 characters' })
  if (externalReference && externalReference.length > 100) throw createError({ statusCode: 400, statusMessage: 'Registration or semen code must be 100 characters or fewer' })
  if (breed && breed.length > 100) throw createError({ statusCode: 400, statusMessage: 'Breed must be 100 characters or fewer' })
  return { name, externalReference, breed }
}

async function linkExternalParent(sql: ReturnType<typeof createRlsSql>, cowId: string, farmId: string, role: ParentRole, data: ParentData) {
  const { name, externalReference, breed } = externalParentFields(data)
  const [linked] = await sql`
        WITH target AS MATERIALIZED (
          SELECT id, farm_id FROM cows
          WHERE id = ${cowId} AND farm_id = ${farmId} AND deleted_at IS NULL
          FOR UPDATE
        ), parent_profile AS (
          INSERT INTO cows (farm_id, tag_number, name, breed, status, is_external, external_reference)
          SELECT target.farm_id, COALESCE(${externalReference}, ${name}), ${name}, ${breed},
                 ${role === 'sire' ? 'bull' : 'active'}, TRUE, ${externalReference}
          FROM target
          RETURNING id, name
        ), linked_cow AS (
          UPDATE cows AS child
          SET sire_id = CASE WHEN ${role} = 'sire' THEN parent_profile.id ELSE child.sire_id END,
              dam_id = CASE WHEN ${role} = 'dam' THEN parent_profile.id ELSE child.dam_id END,
              sire = CASE WHEN ${role} = 'sire' THEN NULL ELSE child.sire END,
              dam = CASE WHEN ${role} = 'dam' THEN NULL ELSE child.dam END,
              updated_at = NOW()
          FROM target, parent_profile
          WHERE child.id = target.id
          RETURNING child.id
        )
        SELECT parent_profile.id AS parent_id, parent_profile.name AS parent_name, linked_cow.id AS cow_id
        FROM parent_profile CROSS JOIN linked_cow
      `
  if (!linked) throw createError({ statusCode: 404, statusMessage: 'Cow not found' })
  return linked
}

async function linkExistingParent(sql: ReturnType<typeof createRlsSql>, cowId: string, farmId: string, role: ParentRole, parentId: unknown) {
  if (typeof parentId !== 'string' || !uuidPattern.test(parentId)) {
    throw createError({ statusCode: 400, statusMessage: 'Choose a valid cow profile' })
  }
  if (parentId === cowId) throw createError({ statusCode: 400, statusMessage: 'A cow cannot be its own parent' })

  const [parent] = await sql`
      SELECT id, name, status FROM cows
      WHERE id = ${parentId} AND farm_id = ${farmId} AND deleted_at IS NULL
      LIMIT 1
    `
  if (!parent) {
    throw createError({ statusCode: 404, statusMessage: 'Parent cow not found in this farm' })
  }
  if (role === 'sire' && parent.status !== 'bull') {
    throw createError({ statusCode: 400, statusMessage: 'A sire profile must have bull status' })
  }
  if (role === 'dam' && parent.status === 'bull') {
    throw createError({ statusCode: 400, statusMessage: 'A bull cannot be linked as a dam' })
  }

  const [cycle] = await sql`
    WITH RECURSIVE ancestors AS (
      SELECT id, sire_id, dam_id FROM cows
      WHERE id = ${parentId} AND farm_id = ${farmId} AND deleted_at IS NULL
      UNION
      SELECT parent.id, parent.sire_id, parent.dam_id
      FROM cows AS parent
      JOIN ancestors AS child ON parent.id = child.sire_id OR parent.id = child.dam_id
      WHERE parent.farm_id = ${farmId} AND parent.deleted_at IS NULL
    )
    SELECT id FROM ancestors WHERE id = ${cowId} LIMIT 1
  `
  if (cycle) {
    throw createError({ statusCode: 400, statusMessage: 'This parent link would create a family tree cycle' })
  }

  const [updated] = await sql`
    UPDATE cows
    SET sire_id = CASE WHEN ${role} = 'sire' THEN ${parentId}::uuid ELSE sire_id END,
        dam_id = CASE WHEN ${role} = 'dam' THEN ${parentId}::uuid ELSE dam_id END,
        sire = CASE WHEN ${role} = 'sire' THEN NULL ELSE sire END,
        dam = CASE WHEN ${role} = 'dam' THEN NULL ELSE dam END,
        updated_at = NOW()
    WHERE id = ${cowId} AND farm_id = ${farmId} AND deleted_at IS NULL
    RETURNING id
  `
  if (!updated) {
    throw createError({ statusCode: 404, statusMessage: 'Cow not found' })
  }
  return { parent_id: parent.id, parent_name: parent.name, cow_id: updated.id }
}

export default defineEventHandler(async (event) => {
  const auth = event.context.auth as unknown as { userId?: string; publicMetadata?: { farmId?: string } }
  if (!auth?.userId) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  const farmId = auth.publicMetadata?.farmId
  if (!farmId) throw createError({ statusCode: 403, statusMessage: 'Farm not found for this account' })
  const cowId = getRouterParam(event, 'id')
  if (!cowId || !uuidPattern.test(cowId)) throw createError({ statusCode: 400, statusMessage: 'A valid cow ID is required' })
  const { role, data } = requiredParentInput(await readBody<unknown>(event))
  const sql = createRlsSql(event)

  try {
    if (data.is_external === true) {
      const linked = await linkExternalParent(sql, cowId, farmId, role, data)
      setResponseStatus(event, 201)
      return { success: true, data: linked }
    }
    const linked = await linkExistingParent(sql, cowId, farmId, role, data.parent_id)
    return { success: true, data: linked }
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    const code = error && typeof error === 'object' && 'code' in error && typeof error.code === 'string' ? error.code : ''
    if (code === '23505') throw createError({ statusCode: 409, statusMessage: 'That registration or semen code is already linked to a cow profile' })
    console.error('Error linking cow parent:', error)
    throw createError({ statusCode: 500, statusMessage: 'Unable to link this parent. Please try again.' })
  }
})
