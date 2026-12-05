/* ==========================================================================
   server/content.js — lecture/écriture des documents de contenu (filières
   et ressources) stockés dans la table `content` (JSONB).
   ========================================================================== */
import { query, queryOne, withTransaction } from './db.js'
import { serializeResource } from '../src/lib/resourceShape.js'

export async function getFilieres() {
  const row = await queryOne(`SELECT data FROM content WHERE key = 'filieres'`)
  return row ? row.data : null
}

export async function putFilieres(data) {
  await query(
    `INSERT INTO content (key, data, updated_at) VALUES ('filieres', $1::jsonb, now())
     ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [JSON.stringify(data)],
  )
}

export async function getResources() {
  const row = await queryOne(`SELECT data FROM content WHERE key = 'resources'`)
  const data = (row && row.data) || { meta: {}, categories: [], resources: [] }
  return {
    ...data,
    categories: Array.isArray(data.categories) ? data.categories : [],
    resources: Array.isArray(data.resources) ? data.resources.map(serializeResource) : [],
  }
}

export async function putResources(data) {
  await query(
    `INSERT INTO content (key, data, updated_at) VALUES ('resources', $1::jsonb, now())
     ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [JSON.stringify(data)],
  )
}

export async function mutateResources(mutator) {
  return withTransaction(async (txQuery, txQueryOne) => {
    const row = await txQueryOne(`SELECT data FROM content WHERE key = 'resources' FOR UPDATE`)
    const raw = (row && row.data) || { meta: {}, categories: [], resources: [] }
    const doc = {
      ...raw,
      categories: Array.isArray(raw.categories) ? raw.categories : [],
      resources: Array.isArray(raw.resources) ? raw.resources.map(serializeResource) : [],
    }
    const next = await mutator(doc)
    await txQuery(
      `INSERT INTO content (key, data, updated_at) VALUES ('resources', $1::jsonb, now())
       ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
      [JSON.stringify(next)],
    )
    return next
  })
}

export async function getCategories() {
  const data = await getResources()
  return data.categories || []
}
