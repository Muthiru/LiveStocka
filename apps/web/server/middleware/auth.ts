/**
 * Clerk Authentication Middleware
 * Validates Clerk JWT tokens and adds user info to event context
 */

import { verifyToken } from '@clerk/backend'
import { createPublicKey } from 'node:crypto'
import { createRlsSql } from '~/server/utils/rlsSql'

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
    if (!secretKey && !jwtKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Set CLERK_SECRET_KEY or CLERK_JWT_KEY to verify Clerk sessions.'
      })
    }
    if (jwtKey) {
      try {
        createPublicKey(jwtKey)
      } catch {
        throw createError({
          statusCode: 500,
          statusMessage: 'CLERK_JWT_KEY is not a valid PEM public key. Copy the PEM public key from the matching Clerk instance.'
        })
      }
    }

    // Prefer the instance PEM public key when configured. This avoids a JWKS
    // lookup and ensures verification uses the exact Clerk instance key.
    let payload
    try {
      payload = await verifyToken(token, jwtKey ? { jwtKey } : { secretKey })
    } catch (error) {
      console.error('Clerk session verification failed:', error)
      const message = error instanceof Error ? error.message : ''
      if (message.includes('Unable to find a signing key in JWKS')) {
        throw createError({
          statusCode: 401,
          statusMessage: 'This session was issued by a different Clerk instance. Match the session issuer, publishable key, and server verification key, then sign out and sign in again.'
        })
      }
      throw createError({
        statusCode: 401,
        statusMessage: 'Clerk could not verify this session. Confirm CLERK_JWT_KEY is the PEM public key for the instance that issued the session, then sign in again.'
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
