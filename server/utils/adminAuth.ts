import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'

const COOKIE = 'admin_session'
const SESSION_SECONDS = 60 * 60 * 8

let devSecret: string | undefined

export function adminConfigured(event: H3Event) {
  const c = useRuntimeConfig(event)
  const hasPassword = Boolean(c.adminPasswordHash || c.adminPassword)
  return Boolean(c.adminEmail && hasPassword && (c.adminSecret || import.meta.dev))
}

function signingSecret(event: H3Event) {
  const config = useRuntimeConfig(event)
  if (config.adminSecret) return String(config.adminSecret)
  if (import.meta.dev) {
    // Dev only: sessions reset whenever the dev server restarts.
    devSecret ||= randomBytes(32).toString('hex')
    return devSecret
  }
  throw createError({ statusCode: 503, statusMessage: 'Admin is not configured' })
}

// Compares digests so the check takes the same time however much of the value matches.
function safeEqual(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

// Stored as "scrypt:<salt hex>:<hash hex>". Create one with `npm run admin:hash`.
function verifyHash(password: string, stored: string) {
  const [scheme, saltHex, hashHex] = stored.split(':')
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false
  const expected = Buffer.from(hashHex, 'hex')
  const derived = scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length)
  return derived.length === expected.length && timingSafeEqual(derived, expected)
}

export function checkCredentials(event: H3Event, email: string, password: string) {
  const config = useRuntimeConfig(event)
  const emailOk = safeEqual(email.trim().toLowerCase(), String(config.adminEmail).trim().toLowerCase())
  const passwordOk = config.adminPasswordHash
    ? verifyHash(password, String(config.adminPasswordHash))
    : safeEqual(password, String(config.adminPassword))
  // Both are always evaluated, so the response time never reveals which one was wrong.
  return emailOk && passwordOk
}

function sign(event: H3Event, value: string) {
  return createHmac('sha256', signingSecret(event)).update(value).digest('hex')
}

export function startSession(event: H3Event) {
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS
  const token = `${expires}.${sign(event, String(expires))}`
  setCookie(event, COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: !import.meta.dev,
    path: '/',
    maxAge: SESSION_SECONDS
  })
}

export function endSession(event: H3Event) {
  deleteCookie(event, COOKIE, { path: '/' })
}

export function isAdmin(event: H3Event) {
  if (!adminConfigured(event)) return false
  const token = getCookie(event, COOKIE)
  if (!token) return false
  const [expires, signature] = token.split('.')
  if (!expires || !signature) return false
  if (Number(expires) < Date.now() / 1000) return false
  return safeEqual(signature, sign(event, expires))
}

export function requireAdmin(event: H3Event) {
  if (!isAdmin(event)) throw createError({ statusCode: 401, statusMessage: 'Your session has ended. Sign in again.' })
}

// Browsers always send Origin on cross-site and on fetch() POST/PUT requests.
// If it is present and is not this site, refuse.
export function assertSameOrigin(event: H3Event) {
  const origin = getRequestHeader(event, 'origin')
  if (!origin) return
  const host = getRequestHost(event, { xForwardedHost: true })
  let originHost = ''
  try {
    originHost = new URL(origin).host
  } catch {
    /* handled below */
  }
  if (originHost !== host) throw createError({ statusCode: 403, statusMessage: 'Cross-origin request blocked.' })
}

// Small in-memory limiter: 5 failed sign-ins per IP per 15 minutes.
const attempts = new Map<string, { count: number; resetAt: number }>()
const WINDOW_MS = 15 * 60 * 1000
const MAX_ATTEMPTS = 5

const clientIp = (event: H3Event) => getRequestIP(event, { xForwardedFor: true }) || 'unknown'

export function assertNotRateLimited(event: H3Event) {
  const entry = attempts.get(clientIp(event))
  if (entry && entry.resetAt > Date.now() && entry.count >= MAX_ATTEMPTS) {
    const minutes = Math.max(1, Math.ceil((entry.resetAt - Date.now()) / 60000))
    setResponseHeader(event, 'Retry-After', minutes * 60)
    throw createError({
      statusCode: 429,
      statusMessage: `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`
    })
  }
}

/** Returns how many attempts are left before lockout. */
export function recordFailure(event: H3Event) {
  const ip = clientIp(event)
  const now = Date.now()
  const entry = attempts.get(ip)
  if (!entry || entry.resetAt <= now) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS })
    return MAX_ATTEMPTS - 1
  }
  entry.count += 1
  return Math.max(0, MAX_ATTEMPTS - entry.count)
}

export function clearFailures(event: H3Event) {
  attempts.delete(clientIp(event))
}
