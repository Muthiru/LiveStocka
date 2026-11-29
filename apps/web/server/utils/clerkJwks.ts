import { createPublicKey } from 'node:crypto'

interface ClerkJwk {
  kid?: string
  [key: string]: unknown
}

interface ClerkJwksResponse {
  keys?: ClerkJwk[]
}

interface CachedJwks {
  expiresAt: number
  keys: ClerkJwk[]
}

const JWKS_CACHE_TTL_MS = 5 * 60 * 1000
const jwksCache = new Map<string, CachedJwks>()

export const getClerkIssuer = (publishableKey: string): string => {
  const match = /^pk_(?:test|live)_(.+)$/.exec(publishableKey)
  if (!match) {
    throw new Error('The Clerk publishable key is not a valid pk_test_ or pk_live_ key.')
  }

  let frontendApiHost: string
  try {
    frontendApiHost = Buffer.from(match[1], 'base64').toString('utf8')
    while (frontendApiHost.endsWith('$')) {
      frontendApiHost = frontendApiHost.slice(0, -1)
    }
  } catch {
    throw new Error('Could not read the Clerk Frontend API host from the publishable key.')
  }

  let issuer: URL
  try {
    issuer = new URL(`https://${frontendApiHost}`)
  } catch {
    throw new Error('The Clerk publishable key contains an invalid Frontend API host.')
  }

  if (issuer.protocol !== 'https:' || issuer.hostname !== frontendApiHost || !issuer.hostname.includes('.')) {
    throw new Error('The Clerk publishable key contains an invalid Frontend API host.')
  }

  return issuer.origin
}

const fetchJwks = async (issuer: string, forceRefresh = false): Promise<ClerkJwk[]> => {
  const cached = jwksCache.get(issuer)
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) return cached.keys

  const response = await fetch(`${issuer}/.well-known/jwks.json`, {
    headers: { Accept: 'application/json' }
  })
  if (!response.ok) {
    throw new Error(`Clerk JWKS request failed with status ${response.status}.`)
  }

  const body = await response.json() as ClerkJwksResponse
  if (!Array.isArray(body.keys) || body.keys.length === 0) {
    throw new Error('Clerk returned an empty JWKS for the configured Frontend API.')
  }

  jwksCache.set(issuer, { keys: body.keys, expiresAt: Date.now() + JWKS_CACHE_TTL_MS })
  return body.keys
}

export const getClerkVerificationKey = async (publishableKey: string, keyId: string): Promise<{ issuer: string; pem: string }> => {
  const issuer = getClerkIssuer(publishableKey)
  let keys = await fetchJwks(issuer)
  let jwk = keys.find(key => key.kid === keyId)

  // Refresh once in case Clerk rotated the signing key while this process had
  // a cached JWKS from the previous key set.
  if (!jwk) {
    keys = await fetchJwks(issuer, true)
    jwk = keys.find(key => key.kid === keyId)
  }
  if (!jwk) {
    throw new Error('The Clerk token signing key is not present in the configured instance JWKS.')
  }

  const pem = createPublicKey({ key: jwk as JsonWebKey, format: 'jwk' }).export({ type: 'spki', format: 'pem' })
  return { issuer, pem: pem.toString() }
}
