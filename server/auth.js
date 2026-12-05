/* ==========================================================================
   server/auth.js — session en cookie signé (HMAC-SHA256) + hachage bcrypt.
   --------------------------------------------------------------------------
   • Pas de stockage de session côté serveur : le cookie contient un jeton
     signé (sub, role, csrf, exp). Parfait pour Vercel (stateless).
   • Le mot de passe est vérifié avec bcryptjs (pur JS, sans compilation).
   • Le jeton CSRF est retourné à /auth/me et exigé sur les mutations admin.
   ========================================================================== */
import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import { queryOne } from './db.js'

export const SESSION_COOKIE = 'ts_session'
const SESSION_MAX_AGE_S = 7 * 24 * 60 * 60 // 7 jours

let ephemeralDevSecret = null

function secret() {
  const value = process.env.SESSION_SECRET
  if (value && value.length >= 32) return value
  if (!ephemeralDevSecret) {
    if (process.env.NODE_ENV === 'production') {
      console.warn('[teknospace auth] SESSION_SECRET non défini : clé de session éphémère générée en mémoire.')
    }
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex')
  }
  return ephemeralDevSecret
}

function b64url(value) {
  return Buffer.from(value).toString('base64url')
}

function b64urlDecode(value) {
  return Buffer.from(value, 'base64url')
}

export function signToken(payload) {
  const body = b64url(JSON.stringify(payload))
  const sig = crypto.createHmac('sha256', secret()).update(body).digest('base64url')
  return `${body}.${sig}`
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null
  const [body, sig] = token.split('.')
  if (!body || !sig) return null
  const expected = crypto.createHmac('sha256', secret()).update(body).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    const payload = JSON.parse(b64urlDecode(body).toString('utf8'))
    if (payload.exp && payload.exp < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

export function parseCookies(req) {
  const header = req.headers?.cookie || ''
  const out = {}
  for (const part of String(header).split(';')) {
    const idx = part.indexOf('=')
    if (idx < 0) continue
    try {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim())
    } catch {
      out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim()
    }
  }
  return out
}

export function readSession(req) {
  const cookies = parseCookies(req)
  return verifyToken(cookies[SESSION_COOKIE])
}

export function makeCsrf() {
  return crypto.randomBytes(18).toString('hex')
}

function isHttpsRequest(req) {
  const proto = String(req?.headers?.['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase()
  return proto === 'https' || Boolean(req?.socket?.encrypted) || String(process.env.NODE_ENV) === 'production'
}

function cookieFlags(req) {
  if (isHttpsRequest(req)) {
    return 'Path=/; HttpOnly; SameSite=None; Secure; Partitioned'
  }
  return 'Path=/; HttpOnly; SameSite=Lax'
}

export function setSessionCookie(res, payload, req) {
  const token = signToken({ ...payload, exp: Date.now() + SESSION_MAX_AGE_S * 1000 })
  const value = `${SESSION_COOKIE}=${token}; Max-Age=${SESSION_MAX_AGE_S}; ${cookieFlags(req)}`
  const existing = res.getHeader('Set-Cookie')
  const list = existing ? (Array.isArray(existing) ? existing : [existing]) : []
  res.setHeader('Set-Cookie', [...list, value])
}

export function clearSessionCookie(res, req) {
  const value = `${SESSION_COOKIE}=; Max-Age=0; ${cookieFlags(req)}`
  const existing = res.getHeader('Set-Cookie')
  const list = existing ? (Array.isArray(existing) ? existing : [existing]) : []
  res.setHeader('Set-Cookie', [...list, value])
}

export function getClientIp(req) {
  const realIp = req?.headers?.['x-real-ip']
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim()
  const vercelIp = req?.headers?.['x-vercel-forwarded-for']
  if (typeof vercelIp === 'string' && vercelIp.trim()) return vercelIp.split(',')[0].trim()
  const forwarded = req?.headers?.['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.trim()) {
    const parts = forwarded
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
    if (parts.length > 0) return parts[parts.length - 1]
  }
  return req?.socket?.remoteAddress || 'unknown'
}

export function verifySameOrigin(req) {
  const origin = req?.headers?.origin
  const hostHeader = req?.headers?.['x-forwarded-host'] || req?.headers?.host
  if (!origin || !hostHeader) return
  try {
    const originHost = new URL(String(origin)).host.toLowerCase()
    const expectedHost = String(hostHeader).split(',')[0].trim().toLowerCase()
    if (originHost !== expectedHost) {
      const error = new Error('Origine de requête non autorisée.')
      error.status = 403
      error.code = 'ORIGIN_INVALID'
      throw error
    }
  } catch (err) {
    if (err?.status === 403) throw err
    const error = new Error('Origine de requête invalide.')
    error.status = 403
    error.code = 'ORIGIN_INVALID'
    throw error
  }
}

export async function hashPassword(password) {
  return bcrypt.hash(String(password || ''), 10)
}

export async function verifyPassword(password, hash) {
  try {
    return await bcrypt.compare(String(password || ''), hash)
  } catch {
    return false
  }
}

/* Récupère l'utilisateur (admin) depuis la base et vérifie le mot de passe. */
export async function authenticateAdmin(identifier, password) {
  const user = await queryOne(
    `SELECT id, username, email, password_hash, role, first_name, langue, must_change_password
     FROM users WHERE username = $1 OR email = $1 LIMIT 1`,
    [String(identifier || '').trim()],
  )
  if (!user || user.role !== 'admin') return null
  const ok = await verifyPassword(password, user.password_hash)
  if (!ok) return null
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    firstName: user.first_name || user.username,
    langue: user.langue || 'fr',
    mustChangePassword: Boolean(user.must_change_password),
  }
}

export function publicUser(user) {
  if (!user) return null
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    firstName: user.firstName,
    langue: user.langue || 'fr',
    mustChangePassword: Boolean(user.mustChangePassword),
  }
}

/* Garde d'accès admin : même origine + session valide + rôle admin + jeton CSRF. */
export function requireAdmin(req) {
  verifySameOrigin(req)
  const session = readSession(req)
  if (!session || session.role !== 'admin') {
    const error = new Error('Connexion administrateur requise.')
    error.status = 401
    error.code = 'AUTH_REQUIRED'
    throw error
  }
  const header = req.headers?.['x-csrf-token']
  if (session.csrf && header !== session.csrf) {
    const error = new Error('Jeton CSRF invalide.')
    error.status = 403
    error.code = 'CSRF_INVALID'
    throw error
  }
  return session
}
