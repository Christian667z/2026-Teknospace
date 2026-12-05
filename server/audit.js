/* Journal d'audit : enregistre les actions admin sans jamais bloquer l'action. */
import { query } from './db.js'

export async function logAudit(actor, action, entityType = null, entityId = null, details = null) {
  try {
    await query(
      `INSERT INTO audit_log (actor, action, entity_type, entity_id, details)
       VALUES ($1, $2, $3, $4, $5::jsonb)`,
      [
        String(actor || 'admin'),
        action,
        entityType || null,
        entityId || null,
        details ? JSON.stringify(details) : null,
      ],
    )
  } catch (error) {
    /* l'audit ne doit jamais bloquer l'action principale */
    console.warn('[teknospace audit]', error?.message || 'audit_failed')
  }
}
