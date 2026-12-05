/* Routes d’administration regroupées pour respecter la limite de fonctions
   serverless du forfait Hobby de Vercel. */
import { z } from 'zod'
import { createHandler, lastPathSegment, ok } from '../../server/http.js'
import { query, queryOne } from '../../server/db.js'
import { getFilieres, getResources } from '../../server/content.js'
import { requireAdmin, hashPassword } from '../../server/auth.js'
import { logAudit } from '../../server/audit.js'

const CreateAdminSchema = z.object({
  username: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._-]{3,40}$/, 'Pseudo invalide (3 à 40 caractères : lettres, chiffres, ., _, -).'),
  password: z
    .string()
    .min(8, 'Mot de passe d’au moins 8 caractères requis.')
    .max(128, 'Mot de passe trop long.'),
  email: z
    .string()
    .trim()
    .max(160)
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), { message: 'Email invalide.' })
    .optional()
    .default(''),
  firstName: z.string().trim().max(80).optional().default(''),
})

export default createHandler(async (req, res) => {
  const action = lastPathSegment(req)
  const session = requireAdmin(req)

  if (action === 'stats' && req.method === 'GET') {
    const [resources, filieres, adminCount, teamCount, studentCount] = await Promise.all([
      getResources(),
      getFilieres(),
      queryOne(`SELECT COUNT(*)::int AS n FROM users WHERE role = 'admin'`),
      queryOne(`SELECT COUNT(*)::int AS n FROM team_members`),
      queryOne(`SELECT COUNT(*)::int AS n FROM users WHERE role = 'eleve'`),
    ])
    const seriesCount =
      (filieres?.series_generales || []).length +
      (filieres?.series_technologiques || []).length +
      (filieres?.filiere_pedagogique ? 1 : 0)

    return ok(res, {
      counts: {
        resources: resources.resources.length,
        series: seriesCount,
        admins: adminCount?.n || 0,
        teamMembers: teamCount?.n || 0,
        students: studentCount?.n || 0,
        chatMessages: 0,
        documents: 0,
      },
      monthlySpendUsd: 0,
      monthlyBudgetUsd: 5,
    })
  }

  if (action === 'audit' && req.method === 'GET') {
    const rows = await query(`SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 100`)
    return ok(res, {
      audit: rows.map((row) => ({
        id: row.id,
        actor: row.actor,
        action: row.action,
        entityType: row.entity_type,
        entityId: row.entity_id,
        details: row.details,
        createdAt: row.created_at,
      })),
    })
  }

  if (action === 'users' && req.method === 'POST') {
    const parsed = CreateAdminSchema.safeParse(req.body || {})
    if (!parsed.success) {
      return ok(res, { error: parsed.error.issues[0]?.message || 'Données invalides.', code: 'VALIDATION' }, 400)
    }
    const { username, password, email, firstName } = parsed.data
    const hash = await hashPassword(password)
    const id = `admin-${Date.now()}`
    const displayName = firstName || username
    try {
      await query(
        `INSERT INTO users (id, username, email, password_hash, role, first_name)
         VALUES ($1, $2, $3, $4, 'admin', $5)`,
        [id, username, email || null, hash, displayName],
      )
    } catch (error) {
      if (error?.code === '23505') {
        return ok(res, { error: 'Ce pseudo ou cet email est déjà utilisé.', code: 'CONFLICT' }, 409)
      }
      throw error
    }
    await logAudit(session.username, 'create', 'user', id, { username })
    return ok(res, { admin: { id, username, firstName: displayName } }, 201)
  }

  if (action === 'users' && req.method === 'GET') {
    const rows = await query(
      `SELECT id, username, email, role, first_name, must_change_password, created_at
       FROM users WHERE role = 'admin' ORDER BY created_at`,
    )
    return ok(res, {
      admins: rows.map((row) => ({
        id: row.id,
        username: row.username,
        email: row.email,
        role: row.role,
        firstName: row.first_name,
        mustChangePassword: row.must_change_password,
        createdAt: row.created_at,
      })),
    })
  }

  return ok(res, { error: 'Route ou méthode inconnue.', code: 'NOT_FOUND' }, 404)
})
