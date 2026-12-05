/* GET /api/auth/me — session courante : utilisateur, jeton CSRF, config.
   Sans session, renvoie un invité (rôle élève) pour que les pages publiques
   fonctionnent sans compte. */
import { createHandler, ok } from '../../server/http.js'
import { appConfig } from '../../server/config.js'
import { readSession } from '../../server/auth.js'

export default createHandler(async (req, res) => {
  const session = readSession(req)
  if (session && session.role === 'admin') {
    return ok(res, {
      user: {
        id: session.sub,
        username: session.username,
        email: null,
        role: 'admin',
        firstName: session.firstName || session.username,
        langue: 'fr',
        mustChangePassword: false,
      },
      csrfToken: session.csrf || null,
      config: appConfig(),
    })
  }
  ok(res, {
    user: { id: 'guest', role: 'eleve', firstName: 'Élève', username: null, langue: 'fr' },
    csrfToken: null,
    config: appConfig(),
  })
})
