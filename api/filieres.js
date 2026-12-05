/* GET /api/filieres — document complet des filières (public).
   PUT /api/filieres — met à jour tout le document (admin). */
import { z } from 'zod'
import { createHandler, getQuery, ok } from '../server/http.js'
import { getFilieres, getResources, putFilieres } from '../server/content.js'
import { requireAdmin } from '../server/auth.js'
import { logAudit } from '../server/audit.js'
import { findRelatedResourcesForSeries } from '../src/lib/search.js'

const FilieresDocSchema = z
  .object({
    series_generales: z.array(z.record(z.string(), z.unknown())).max(30),
    series_technologiques: z.array(z.record(z.string(), z.unknown())).max(30),
  })
  .passthrough()

export default createHandler(async (req, res) => {
  if (req.method === 'PUT' || req.method === 'POST') {
    const session = requireAdmin(req)
    const parsed = FilieresDocSchema.safeParse(req.body)
    if (!parsed.success) {
      return ok(
        res,
        {
          error: 'Document filières invalide : series_generales et series_technologiques requis.',
          code: 'VALIDATION',
        },
        400,
      )
    }
    const data = parsed.data
    await putFilieres(data)
    await logAudit(session.username, 'update', 'filieres', 'filieres')
    return ok(res, { ok: true, filieres: data })
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return ok(res, { error: 'Méthode non autorisée.', code: 'METHOD' }, 405)
  }
  const q = getQuery(req)
  const relatedId = String(q.related || '').trim()
  if (relatedId) {
    const [filieres, resourcesDoc] = await Promise.all([getFilieres(), getResources()])
    const allSeries = [
      ...(filieres?.series_generales || []),
      ...(filieres?.series_technologiques || []),
      ...(filieres?.filiere_pedagogique ? [filieres.filiere_pedagogique] : []),
    ]
    const needle = relatedId.toLowerCase()
    const serie = allSeries.find(
      (item) => String(item.id || '').toLowerCase() === needle || String(item.sigle || '').toLowerCase() === needle,
    )
    if (!serie) return ok(res, { resources: [] })
    return ok(res, { resources: findRelatedResourcesForSeries(serie, resourcesDoc?.resources || []) })
  }
  const filieres = await getFilieres()
  ok(res, filieres || {})
})
