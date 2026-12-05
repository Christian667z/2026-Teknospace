/* POST /api/auth/login — connexion administrateur (identifiant + mot de passe).
   Le mot de passe est vérifié avec bcrypt ; une session signée est posée en
   cookie httpOnly. */
import { z } from 'zod'
import { createHandler, ok } from '../../server/http.js'
import { appConfig } from '../../server/config.js'
import {
  authenticateAdmin,
  getClientIp,
  makeCsrf,
  publicUser,
  setSessionCookie,
  verifySameOrigin,
} from '../../server/auth.js'
import { logAudit } from '../../server/audit.js'

const LOGIN_WINDOW_MS = 15 * 60 * 1000
const LOGIN_MAX_ATTEMPTS = 10
const loginBuckets = new Map()

const LoginSchema = z.object({
  identifier: z.string().trim().min(1, 'Identifiant requis.').max(120),
  password: z.string().min(1, 'Mot de passe requis.').max(200),
})

function isLoginRateLimited(key) {
  const now = Date.now()
  const entry = loginBuckets.get(key)
  if (!entry || now - entry.start > LOGIN_WINDOW_MS) {
    if (loginBuckets.size >= 2000) {
      for (const [k, v] of loginBuckets) {
        if (now - v.start > LOGIN_WINDOW_MS) loginBuckets.delete(k)
      }
      if (loginBuckets.size >= 2000) {
        const firstKey = loginBuckets.keys().next().value
        if (firstKey) loginBuckets.delete(firstKey)
      }
    }
    loginBuckets.set(key, { start: now, count: 1 })
    return false
  }
  entry.count += 1
  return entry.count > LOGIN_MAX_ATTEMPTS
}

export default createHandler(async (req, res) => {
  if (req.method !== 'POST') {
    return ok(res, { error: 'Méthode non autorisée.', code: 'METHOD' }, 405)
  }
  verifySameOrigin(req)

  const parsed = LoginSchema.safeParse(req.body || {})
  if (!parsed.success) {
    return ok(res, { error: parsed.error.issues[0]?.message || 'Identifiants invalides.', code: 'VALIDATION' }, 400)
  }

  const { identifier, password } = parsed.data
  const ip = getClientIp(req)
  const bucketKey = `${ip}:${identifier.toLowerCase()}`
  if (isLoginRateLimited(bucketKey)) {
    await logAudit(identifier, 'login_rate_limited', 'auth', null, { ip })
    return ok(res, { error: 'Trop de tentatives. Réessaie dans 15 minutes.', code: 'RATE_LIMIT' }, 429)
  }

  const user = await authenticateAdmin(identifier, password)
  if (!user) {
    await logAudit(identifier, 'login_failed', 'auth', null, { ip })
    return ok(res, { error: 'Identifiant ou mot de passe incorrect.', code: 'BAD_CREDENTIALS' }, 401)
  }

  loginBuckets.delete(bucketKey)
  const csrf = makeCsrf()
  setSessionCookie(
    res,
    {
      sub: user.id,
      role: 'admin',
      username: user.username,
      firstName: user.firstName,
      csrf,
    },
    req,
  )
  await logAudit(user.username, 'login_success', 'auth', user.id)
  ok(res, { user: publicUser(user), csrfToken: csrf, config: appConfig() })
})
