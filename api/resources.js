/* GET  /api/resources — catalogue public (filtres ?q=&category=).
   POST /api/resources — crée une ressource (admin). */
import { z } from 'zod'
import { createHandler, getQuery, ok } from '../server/http.js'
import { getResources, mutateResources } from '../server/content.js'
import { requireAdmin } from '../server/auth.js'
import { logAudit } from '../server/audit.js'
import { serializeResource } from '../src/lib/resourceShape.js'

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

const ResourceCreateSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{2,80}$/)
    .optional(),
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

function filterResources(list, { query = '', category = 'all' } = {}) {
  let out = list
  if (category && category !== 'all') out = out.filter((r) => r.category === category)
  const needle = String(query || '').trim().toLowerCase()
  if (needle) {
    out = out.filter((r) =>
      `${r.title} ${r.summary} ${r.details} ${r.subcategory} ${(r.tags || []).join(' ')}`
        .toLowerCase()
        .includes(needle),
    )
  }
  return out
}

export default createHandler(async (req, res) => {
  if (req.method === 'POST') {
    const session = requireAdmin(req)
    const parsed = ResourceCreateSchema.safeParse(req.body || {})
    if (!parsed.success) {
      return ok(res, { error: parsed.error.issues[0]?.message || 'Ressource invalide.', code: 'VALIDATION' }, 400)
    }
    const input = parsed.data
    const resource = serializeResource({
      ...input,
      id: input.id || `res-${Date.now()}`,
    })
    await mutateResources((doc) => ({
      ...doc,
      resources: [resource, ...(doc.resources || []).filter((r) => r.id !== resource.id)],
    }))
    await logAudit(session.username, 'create', 'resource', resource.id, { title: resource.title })
    return ok(res, { resource }, 201)
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return ok(res, { error: 'Méthode non autorisée.', code: 'METHOD' }, 405)
  }
  const doc = await getResources()
  const q = getQuery(req)
  ok(res, { resources: filterResources(doc.resources || [], { query: q.q || '', category: q.category || 'all' }) })
})
