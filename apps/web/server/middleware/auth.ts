/**
 * Clerk Authentication Middleware
 * Validates Clerk JWT tokens and adds user info to event context
 */

import { verifyToken } from '@clerk/backend'
import { createPublicKey } from 'node:crypto'
import { createRlsSql } from '~/server/utils/rlsSql'
import { getClerkVerificationKey } from '~/server/utils/clerkJwks'

// Define auth context type
declare module 'h3' {
  interface H3EventContext {
    auth?: {
      userId: string
      publicMetadata?: {
        farmId?: string
        [key: string]: unknown
      }
    }
  }
}

export default defineEventHandler(async (event) => {
  // Clerk credentials are sent on API calls. Browser page, asset, and Nuxt
  // payload requests must remain reachable so the sign-in screen can load.
  if (!getRequestURL(event).pathname.startsWith('/api/')) {
    return
  }

  // Skip authentication for public routes
  const publicPaths = ['/api/health', '/api/webhooks/clerk']
  const url = getRequestURL(event)

  if (publicPaths.some(path => url.pathname === path || url.pathname.startsWith(`${path}/`))) {
    return
  }

  try {
    // Get Authorization header
    const authHeader = getHeader(event, 'authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Missing or invalid authorization header'
      })
    }

    const token = authHeader.replace('Bearer ', '')

    // Verify Clerk JWT token using Clerk Backend SDK
    const secretKey = process.env.CLERK_SECRET_KEY
    const jwtKey = process.env.CLERK_JWT_KEY
    const publishableKey = process.env.NUXT_PUBLIC_CLERK_PUBLISHABLE_KEY || process.env.CLERK_PUBLISHABLE_KEY
    if (!secretKey && !jwtKey && !publishableKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Set the Clerk publishable key and CLERK_SECRET_KEY, or configure CLERK_JWT_KEY.'
      })
    }
    if (jwtKey && !publishableKey) {
      try {
        createPublicKey(jwtKey)
      } catch {
        throw createError({
          statusCode: 500,
          statusMessage: 'CLERK_JWT_KEY is not a valid PEM public key. Copy the PEM public key from the matching Clerk instance.'
        })
      }
    }

    // Prefer the Frontend API JWKS encoded by the publishable key. This keeps
    // server verification tied to the same Clerk instance as the browser, even
    // if a stale optional CLERK_JWT_KEY is still configured.
    let payload
    try {
      if (publishableKey) {
        const [encodedHeader] = token.split('.')
        const header = JSON.parse(Buffer.from(encodedHeader || '', 'base64url').toString('utf8')) as { kid?: unknown; alg?: unknown }
        if (header.alg !== 'RS256' || typeof header.kid !== 'string') {
          throw new Error('Clerk session token has an unsupported signing header.')
        }
        const { issuer, pem } = await getClerkVerificationKey(publishableKey, header.kid)
        payload = await verifyToken(token, { jwtKey: pem, issuer })
      } else if (jwtKey) {
        payload = await verifyToken(token, { jwtKey })
      } else {
        payload = await verifyToken(token, { secretKey })
      }
    } catch (error) {
      console.error('Clerk session verification failed:', error)
      throw createError({
        statusCode: 401,
        statusMessage: 'Clerk could not verify this session. Confirm the browser publishable key and server verification key belong to the same Clerk instance, then sign out and sign in again.'
      })
    }
    if (typeof payload.sub !== 'string' || !payload.sub) {
      throw createError({ statusCode: 401, statusMessage: 'Clerk token is missing the user ID' })
    }

    // Add user info to event context
    const metadata = payload.publicMetadata && typeof payload.publicMetadata === 'object'
      ? payload.publicMetadata as Record<string, unknown>
      : {}
    event.context.auth = {
      userId: payload.sub,
      publicMetadata: metadata
    }

    // Keep a minimal local user record and guarantee the user has a farm.
    // Both queries run as the restricted role, so RLS applies here too.
    try {
      const sql = createRlsSql(event)
      const email = typeof payload.email === 'string'
        ? payload.email
        : typeof payload.email_address === 'string' ? payload.email_address : null
      await sql`
        INSERT INTO users (id, email)
        VALUES (${payload.sub}, ${email})
        ON CONFLICT (id) DO UPDATE SET
          email = COALESCE(EXCLUDED.email, users.email),
          updated_at = NOW()
      `

      let [farm] = await sql`
        SELECT id FROM farms WHERE owner_id = ${payload.sub} AND deleted_at IS NULL LIMIT 1
      `
      if (!farm) {
        const firstName = typeof payload.first_name === 'string' ? payload.first_name : null
        ;[farm] = await sql`
          INSERT INTO farms (owner_id, name)
          VALUES (${payload.sub}, ${firstName ? `${firstName}'s Farm` : 'My Farm'})
          RETURNING id
        `
      }
      event.context.auth.publicMetadata = { ...metadata, farmId: farm.id as string }
    } catch (error) {
      console.error('Authenticated user profile/farm sync failed:', error)
      if (error && typeof error === 'object' && 'statusCode' in error) throw error
      const databaseErrorCode = error && typeof error === 'object' && 'code' in error
        ? String(error.code)
        : ''
      if (databaseErrorCode === '28P01') {
        throw createError({
          statusCode: 500,
          statusMessage: 'Neon rejected the livestocka_app password. Reset that role password and update DATABASE_AUTHENTICATED_URL.'
        })
      }
      throw createError({
        statusCode: 500,
        statusMessage: 'Clerk session verified, but Neon could not sync the user profile and farm. Check the application database role and RLS permissions.'
      })
    }

  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    console.error('Authentication middleware failed:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Authentication middleware failed. Check the development server log for the underlying error.'
    })
  }
})
