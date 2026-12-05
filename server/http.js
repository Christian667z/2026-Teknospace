/* ==========================================================================
   server/http.js — petites aides communes aux fonctions serverless Vercel.
   ========================================================================== */

export function ok(res, data, status = 200) {
  res.status(status).json(data)
}

export function fail(res, error) {
  const status = Number.isInteger(error?.status) && error.status >= 400 && error.status < 600 ? error.status : 500
  const code = error?.code || (status >= 500 ? 'SERVER_ERROR' : 'BAD_REQUEST')
  if (status >= 500) {
    console.warn('[teknospace api]', code, error?.message)
  }
  const message = status >= 500 ? 'Erreur serveur interne.' : error?.message || 'Requête invalide.'
  res.status(status).json({ error: message, code })
}

/* Enveloppe un handler pour capter les erreurs et répondre en JSON. */
export function createHandler(handler) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    try {
      await handler(req, res)
    } catch (error) {
      fail(res, error)
    }
  }
}

/* Paramètres de requête (?a=1&b=2) sans dépendre de req.query. */
export function getQuery(req) {
  const url = String(req.url || '')
  const idx = url.indexOf('?')
  if (idx < 0) return {}
  return Object.fromEntries(new URLSearchParams(url.slice(idx + 1)))
}

/* Dernier segment du chemin (ex. /api/resources/res-001 → res-001). */
export function lastPathSegment(req) {
  const path = String(req.url || '').split('?')[0].replace(/\/+$/, '')
  const parts = path.split('/').filter(Boolean)
  return parts.length ? decodeURIComponent(parts[parts.length - 1]) : ''
}
