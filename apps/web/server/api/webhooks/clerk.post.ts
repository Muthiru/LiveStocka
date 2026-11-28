import { verifyWebhook } from '@clerk/backend/webhooks'
import pg from 'pg'

const { Client } = pg

export default defineEventHandler(async (event) => {
  const signingSecret = process.env.CLERK_WEBHOOK_SECRET
  if (!signingSecret) {
    throw createError({ statusCode: 500, statusMessage: 'CLERK_WEBHOOK_SECRET is not configured' })
  }

  const rawBody = await readRawBody(event, 'utf8')
  if (!rawBody) {
    throw createError({ statusCode: 400, statusMessage: 'Webhook body is missing' })
  }

  let clerkEvent
  try {
    const headers = new Headers({ 'content-type': getHeader(event, 'content-type') || 'application/json' })
    for (const name of ['svix-id', 'svix-timestamp', 'svix-signature']) {
      const value = getHeader(event, name)
      if (value) headers.set(name, value)
    }
    clerkEvent = await verifyWebhook(new Request(getRequestURL(event), {
      method: 'POST',
      headers,
      body: rawBody
    }), { signingSecret })
  } catch (error) {
    console.error('Clerk webhook signature verification failed:', error)
    throw createError({ statusCode: 400, statusMessage: 'Invalid Clerk webhook signature' })
  }

  const connectionString = process.env.DATABASE_URL_UNPOOLED
  if (!connectionString) {
    throw createError({ statusCode: 500, statusMessage: 'Neon admin database connection is not configured' })
  }

  const client = new Client({ connectionString })
  await client.connect()
  try {
    await client.query('BEGIN')
    const data = clerkEvent.data as Record<string, unknown>
    switch (clerkEvent.type) {
      case 'user.created':
      case 'user.updated':
        await upsertClerkUser(client, data)
        break
      case 'user.deleted':
        await client.query(
          'UPDATE users SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1',
          [data.id]
        )
        await client.query(
          'UPDATE farms SET deleted_at = NOW(), updated_at = NOW() WHERE owner_id = $1',
          [data.id]
        )
        break
      default:
        console.info(`Ignored Clerk webhook event: ${clerkEvent.type}`)
    }
    await client.query('COMMIT')
    return { success: true }
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    console.error('Clerk webhook database operation failed:', error)
    throw createError({ statusCode: 500, statusMessage: 'Failed to sync Clerk user to Neon' })
  } finally {
    await client.end()
  }
})

async function upsertClerkUser(client: pg.Client, data: Record<string, unknown>) {
  if (typeof data.id !== 'string' || !data.id) {
    throw new Error('Clerk webhook user is missing its ID')
  }

  const emailAddresses = Array.isArray(data.email_addresses)
    ? data.email_addresses as Array<{ id?: string; email_address?: string }>
    : []
  const primaryEmail = emailAddresses.find(email => email.id === data.primary_email_address_id)?.email_address
    || emailAddresses[0]?.email_address
    || null
  const firstName = typeof data.first_name === 'string' ? data.first_name : null
  const lastName = typeof data.last_name === 'string' ? data.last_name : null

  await client.query(`
    INSERT INTO users (id, email, first_name, last_name)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (id) DO UPDATE SET
      email = EXCLUDED.email,
      first_name = EXCLUDED.first_name,
      last_name = EXCLUDED.last_name,
      deleted_at = NULL,
      updated_at = NOW()
  `, [data.id, primaryEmail, firstName, lastName])

  const farmName = firstName ? `${firstName}'s Farm` : 'My Farm'
  await client.query(`
    INSERT INTO farms (owner_id, name)
    SELECT $1, $2
    WHERE NOT EXISTS (
      SELECT 1 FROM farms WHERE owner_id = $1 AND deleted_at IS NULL
    )
  `, [data.id, farmName])
}
