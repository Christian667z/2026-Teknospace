/* POST /api/auth/logout — révoque la session (cookie expiré). */
import { createHandler, ok } from '../../server/http.js'
import { clearSessionCookie, readSession, verifySameOrigin } from '../../server/auth.js'
import { logAudit } from '../../server/audit.js'

export default createHandler(async (req, res) => {
  if (req.method !== 'POST') {
    return ok(res, { error: 'Méthode non autorisée.', code: 'METHOD' }, 405)
  }
  verifySameOrigin(req)
  const session = readSession(req)
  if (session?.csrf) {
    const header = req.headers?.['x-csrf-token']
    if (header !== session.csrf) {
      return ok(res, { error: 'Jeton CSRF invalide.', code: 'CSRF_INVALID' }, 403)
    }
  }
  clearSessionCookie(res, req)
  if (session?.username) {
    await logAudit(session.username, 'logout', 'auth', session.sub || null)
  }
  ok(res, { ok: true })
})
