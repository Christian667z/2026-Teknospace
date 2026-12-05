/* POST /api/auth/change-password — change le mot de passe administrateur.
   Exige la session admin + l'ancien mot de passe. Le nouveau est haché. */
import { z } from 'zod'
import { createHandler, ok } from '../../server/http.js'
import {
  authenticateAdmin,
  hashPassword,
  makeCsrf,
  requireAdmin,
  setSessionCookie,
} from '../../server/auth.js'
import { query } from '../../server/db.js'
import { logAudit } from '../../server/audit.js'

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Mot de passe actuel requis.').max(200),
  newPassword: z
    .string()
    .min(8, 'Le nouveau mot de passe doit contenir au moins 8 caractères.')
    .max(128, 'Le mot de passe est trop long.'),
})

export default createHandler(async (req, res) => {
  if (req.method !== 'POST') {
    return ok(res, { error: 'Méthode non autorisée.', code: 'METHOD' }, 405)
  }
  const session = requireAdmin(req)
  const parsed = ChangePasswordSchema.safeParse(req.body || {})
  if (!parsed.success) {
    return ok(res, { error: parsed.error.issues[0]?.message || 'Validation invalide.', code: 'WEAK_PASSWORD' }, 400)
  }
  const { currentPassword, newPassword } = parsed.data
  if (currentPassword === newPassword) {
    return ok(
      res,
      { error: 'Le nouveau mot de passe doit être différent de l’actuel.', code: 'SAME_PASSWORD' },
      400,
    )
  }
  const user = await authenticateAdmin(session.username, currentPassword)
  if (!user) {
    return ok(res, { error: 'Mot de passe actuel incorrect.', code: 'BAD_CREDENTIALS' }, 401)
  }
  const hash = await hashPassword(newPassword)
  await query(`UPDATE users SET password_hash = $1, must_change_password = FALSE WHERE username = $2`, [
    hash,
    session.username,
  ])
  const nextCsrf = makeCsrf()
  setSessionCookie(
    res,
    {
      sub: user.id,
      role: 'admin',
      username: user.username,
      firstName: user.firstName,
      csrf: nextCsrf,
    },
    req,
  )
  await logAudit(session.username, 'change_password', 'user', user.id)
  ok(res, { ok: true, csrfToken: nextCsrf })
})
