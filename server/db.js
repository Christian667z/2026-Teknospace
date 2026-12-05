/* ==========================================================================
   server/db.js — accès à la base de données (Neon PostgreSQL).
   --------------------------------------------------------------------------
   • Active uniquement quand DATABASE_URL est définie.
   • Utilise le driver @neondatabase/serverless (HTTP, adapté à Vercel).
   • Le pool est réutilisé entre les invocations chaudes via globalThis.
   • En l'absence de base, les fonctions renvoient une erreur NoDatabaseError
     (le frontend bascule alors sur le mode démo hors ligne).
   ========================================================================== */
import { Pool } from '@neondatabase/serverless'

const globalStore = globalThis

export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL)
}

function getPool() {
  if (!hasDatabase()) return null
  if (!globalStore.__teknospacePool) {
    try {
      globalStore.__teknospacePool = new Pool({ connectionString: process.env.DATABASE_URL })
    } catch {
      console.warn('[AI Studio] Database pool initialization failed — offline demo mode active')
      return null
    }
  }
  return globalStore.__teknospacePool
}

export class NoDatabaseError extends Error {
  constructor() {
    super('Base de données non configurée. Le site fonctionne en mode démo.')
    this.name = 'NoDatabaseError'
    this.status = 503
    this.code = 'NO_DATABASE'
  }
}

export async function query(text, params = []) {
  const pool = getPool()
  if (!pool) throw new NoDatabaseError()
  const { rows } = await pool.query(text, params)
  return rows
}

export async function queryOne(text, params = []) {
  const rows = await query(text, params)
  return rows[0] || null
}

export async function withTransaction(fn) {
  const pool = getPool()
  if (!pool) throw new NoDatabaseError()
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const txQuery = async (text, params = []) => {
      const { rows } = await client.query(text, params)
      return rows
    }
    const txQueryOne = async (text, params = []) => {
      const rows = await txQuery(text, params)
      return rows[0] || null
    }
    const result = await fn(txQuery, txQueryOne)
    await client.query('COMMIT')
    return result
  } catch (error) {
    try {
      await client.query('ROLLBACK')
    } catch {
      /* ignore rollback error */
    }
    throw error
  } finally {
    client.release()
  }
}

/* État global de la base : configurée ? seed exécuté (compte admin présent) ? */
export async function dbStatus() {
  if (!hasDatabase()) {
    return { configured: false, seeded: false, ok: false, provider: 'neon' }
  }
  try {
    const admin = await queryOne(`SELECT id FROM users WHERE username = 'admin' LIMIT 1`)
    return { configured: true, seeded: Boolean(admin), ok: Boolean(admin), provider: 'neon' }
  } catch {
    return { configured: true, seeded: false, ok: false, provider: 'neon' }
  }
}
