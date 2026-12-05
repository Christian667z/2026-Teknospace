/* GET    /api/team — membres de l'équipe (public).
   POST   /api/team — crée un membre (admin).
   PUT    /api/team — met à jour un membre (admin, body.id requis).
   DELETE /api/team?id=… — supprime un membre (admin). */
import { z } from 'zod'
import { createHandler, getQuery, ok } from '../server/http.js'
import { query, queryOne } from '../server/db.js'
import { requireAdmin } from '../server/auth.js'
import { logAudit } from '../server/audit.js'

const safePhotoUrl = z
  .string()
  .trim()
  .max(400)
  .refine(
    (val) => {
      if (!val) return true
      if (val.startsWith('/') && !val.startsWith('//')) return true
      try {
        const parsed = new URL(val)
        return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      } catch {
        return false
      }
    },
    { message: 'Photo URL invalide (https:// ou chemin relatif / attendu).' },
  )

const TeamMemberSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{2,80}$/)
    .optional()
    .or(z.literal('')),
  name: z.string().trim().min(1, 'Le nom est requis.').max(120),
  role: z.string().trim().max(120).optional().default(''),
  university: z.string().trim().max(160).optional().default(''),
  photoUrl: safePhotoUrl.optional().default(''),
  bio: z.string().trim().max(400).optional().default(''),
  sortOrder: z.coerce.number().int().min(-1000).max(10000).optional().default(0),
})

function rowToMember(row) {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    university: row.university || '',
    photoUrl: row.photo_url || '',
    bio: row.bio || '',
    sortOrder: row.sort_order || 0,
  }
}

async function listMembers() {
  const rows = await query(`SELECT * FROM team_members ORDER BY sort_order, created_at`)
  return rows.map(rowToMember)
}

export default createHandler(async (req, res) => {
  if (req.method === 'POST') {
    const session = requireAdmin(req)
    const parsed = TeamMemberSchema.safeParse(req.body || {})
    if (!parsed.success) {
      return ok(res, { error: parsed.error.issues[0]?.message || 'Données membre invalides.', code: 'VALIDATION' }, 400)
    }
    const body = parsed.data
    const id = body.id || `tm-${Date.now()}`
    try {
      const row = await queryOne(
        `INSERT INTO team_members (id, name, role, university, photo_url, bio, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [id, body.name, body.role, body.university, body.photoUrl, body.bio, body.sortOrder],
      )
      await logAudit(session.username, 'create', 'team', id, { name: body.name })
      return ok(res, { member: rowToMember(row) }, 201)
    } catch (error) {
      if (error?.code === '23505') {
        return ok(res, { error: 'Un membre avec cet identifiant existe déjà.', code: 'CONFLICT' }, 409)
      }
      throw error
    }
  }
  if (req.method === 'PUT') {
    const session = requireAdmin(req)
    const parsed = TeamMemberSchema.safeParse(req.body || {})
    if (!parsed.success) {
      return ok(res, { error: parsed.error.issues[0]?.message || 'Données membre invalides.', code: 'VALIDATION' }, 400)
    }
    const body = parsed.data
    const id = body.id
    if (!id) return ok(res, { error: 'id manquant.', code: 'VALIDATION' }, 400)
    const existing = await queryOne(`SELECT * FROM team_members WHERE id = $1`, [id])
    if (!existing) return ok(res, { error: 'Membre introuvable.', code: 'NOT_FOUND' }, 404)
    const row = await queryOne(
      `UPDATE team_members
       SET name = $1, role = $2, university = $3, photo_url = $4, bio = $5, sort_order = $6
       WHERE id = $7
       RETURNING *`,
      [body.name, body.role, body.university, body.photoUrl, body.bio, body.sortOrder, id],
    )
    await logAudit(session.username, 'update', 'team', id, { name: body.name })
    return ok(res, { member: rowToMember(row) })
  }
  if (req.method === 'DELETE') {
    const session = requireAdmin(req)
    const id = String(getQuery(req).id || '').trim()
    if (!id) return ok(res, { error: 'id manquant.', code: 'VALIDATION' }, 400)
    const deleted = await queryOne(`DELETE FROM team_members WHERE id = $1 RETURNING id`, [id])
    if (!deleted) return ok(res, { error: 'Membre introuvable.', code: 'NOT_FOUND' }, 404)
    await logAudit(session.username, 'delete', 'team', id)
    return ok(res, { ok: true })
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return ok(res, { error: 'Méthode non autorisée.', code: 'METHOD' }, 405)
  }
  ok(res, { members: await listMembers() })
})
