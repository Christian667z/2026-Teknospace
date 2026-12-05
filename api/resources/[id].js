/* GET    /api/resources/:id — une ressource (public).
   PUT    /api/resources/:id — met à jour une ressource (admin).
   DELETE /api/resources/:id — supprime une ressource (admin). */
import { z } from 'zod'
import { createHandler, lastPathSegment, ok } from '../../server/http.js'
import { getResources, mutateResources } from '../../server/content.js'
import { requireAdmin } from '../../server/auth.js'
import { logAudit } from '../../server/audit.js'
import { serializeResource } from '../../src/lib/resourceShape.js'

const safeOptionalHttpUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => {
      if (!val) return true
      try {
        const parsed = new URL(val)
        return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      } catch {
        return false
      }
    },
    { message: 'URL invalide (http:// ou https:// attendu).' },
  )

const ResourceUpdateSchema = z.object({
  title: z.string().trim().min(1, 'Le titre est requis.').max(200),
  category: z.string().trim().min(1, 'La catégorie est requise.').max(80),
  subcategory: z.string().trim().max(120).optional().default(''),
  url: safeOptionalHttpUrl.optional().default(''),
  summary: z.string().trim().max(1000).optional().default(''),
  details: z.string().trim().max(5000).optional().default(''),
  verifiedAt: z.string().trim().max(40).optional(),
  source: z.string().trim().max(200).optional().default(''),
  enLigne: z.boolean().optional().default(false),
  tags: z.array(z.string().trim().max(50)).max(20).optional().default([]),
  departements: z.array(z.string().trim().max(60)).max(15).optional().default([]),
  requiresEntranceExam: z.boolean().optional().default(false),
  entranceExamDetails: z.string().trim().max(1500).optional().default(''),
  bacPointsRequired: z.unknown().optional(),
})

export default createHandler(async (req, res) => {
  const id = String(req.query?.id || lastPathSegment(req) || '').trim()
  if (!id) {
    return ok(res, { error: 'Identifiant manquant.', code: 'VALIDATION' }, 400)
  }

  if (req.method === 'PUT') {
    const session = requireAdmin(req)
    const parsed = ResourceUpdateSchema.safeParse(req.body || {})
    if (!parsed.success) {
      return ok(res, { error: parsed.error.issues[0]?.message || 'Ressource invalide.', code: 'VALIDATION' }, 400)
    }
    let updatedResource = null
    await mutateResources((doc) => {
      const idx = (doc.resources || []).findIndex((r) => r.id === id)
      if (idx < 0) {
        const error = new Error('Ressource introuvable.')
        error.status = 404
        error.code = 'NOT_FOUND'
        throw error
      }
      updatedResource = serializeResource({ ...doc.resources[idx], ...parsed.data, id })
      const nextList = [...doc.resources]
      nextList[idx] = updatedResource
      return { ...doc, resources: nextList }
    })
    await logAudit(session.username, 'update', 'resource', id, { title: updatedResource.title })
    return ok(res, { resource: updatedResource })
  }

  if (req.method === 'DELETE') {
    const session = requireAdmin(req)
    await mutateResources((doc) => {
      const exists = (doc.resources || []).some((r) => r.id === id)
      if (!exists) {
        const error = new Error('Ressource introuvable.')
        error.status = 404
        error.code = 'NOT_FOUND'
        throw error
      }
      return {
        ...doc,
        resources: (doc.resources || []).filter((r) => r.id !== id),
      }
    })
    await logAudit(session.username, 'delete', 'resource', id)
    return ok(res, { ok: true })
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return ok(res, { error: 'Méthode non autorisée.', code: 'METHOD' }, 405)
  }

  const doc = await getResources()
  const resource = (doc.resources || []).find((r) => r.id === id)
  if (!resource) {
    return ok(res, { error: 'Ressource introuvable.', code: 'NOT_FOUND' }, 404)
  }
  ok(res, { resource })
})
