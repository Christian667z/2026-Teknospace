/* ==========================================================================
   scripts/seed.mjs — crée les tables et insère les données de départ.
   --------------------------------------------------------------------------
   Usage :
     node scripts/seed.mjs                        (lit .env)
     DATABASE_URL=postgresql://... node scripts/seed.mjs

   Variables (facultatives) :
     ADMIN_USERNAME  (défaut : admin)
     ADMIN_PASSWORD  (obligatoire, 12 caractères minimum) — haché avec bcrypt.

   Idempotent : le contenu (filières, ressources) est rafraîchi à chaque
   exécution ; le compte admin n'est PAS écrasé s'il existe déjà (pour ne
   pas réinitialiser un mot de passe déjà changé).
   ========================================================================== */
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import { Pool } from '@neondatabase/serverless'
import { serializeResource } from '../src/lib/resourceShape.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function loadEnv() {
  const envPath = join(root, '.env')
  if (!existsSync(envPath)) return
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (m && !(m[1] in process.env)) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '').trim()
    }
  }
}

function readJson(name) {
  return JSON.parse(readFileSync(join(root, 'src', 'data', 'demo', name), 'utf8'))
}

loadEnv()

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD
const databaseUrl = process.env.DATABASE_URL
if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  console.error('✗ ADMIN_PASSWORD doit être défini et contenir au moins 12 caractères.')
  process.exit(1)
}

if (!databaseUrl) {
  console.error('✗ DATABASE_URL manquante.')
  console.error('')
  console.error('  Crée un fichier .env à la racine avec :')
  console.error('  DATABASE_URL=postgresql://utilisateur:motdepasse@hote/ma_base')
  console.error('')
  console.error('  ou lance :')
  console.error('    DATABASE_URL=postgresql://... ADMIN_PASSWORD=... node scripts/seed.mjs')
  process.exit(1)
}

const pool = new Pool({ connectionString: databaseUrl })

function log(message) {
  console.log(`\x1b[36m→\x1b[0m ${message}`)
}

async function runSchema() {
  const schema = readFileSync(join(root, 'server', 'schema.sql'), 'utf8')
  const statements = schema
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean)
  for (const statement of statements) {
    await pool.query(statement)
  }
  log('Tables créées (ou déjà présentes).')
}

async function seedAdmin() {
  const hash = bcrypt.hashSync(ADMIN_PASSWORD, 10)
  // ON CONFLICT DO NOTHING : on ne réécrase jamais le mot de passe déjà changé.
  await pool.query(
    `INSERT INTO users (id, username, email, password_hash, role, first_name, langue)
     VALUES ($1, $2, $3, $4, 'admin', $5, 'fr')
     ON CONFLICT (username) DO NOTHING`,
    ['admin', ADMIN_USERNAME, 'admin@teknospace.local', hash, 'Administrateur'],
  )
  log(`Compte admin prêt (${ADMIN_USERNAME}) — mot de passe haché avec bcrypt.`)
}

async function seedContent() {
  const filieres = readJson('filieres.json')
  const resourcesDoc = readJson('resources.json')
  const resources = {
    meta: resourcesDoc.meta || {},
    categories: resourcesDoc.categories || [],
    resources: (resourcesDoc.resources || []).map(serializeResource),
  }

  await pool.query(
    `INSERT INTO content (key, data, updated_at) VALUES ('filieres', $1::jsonb, now())
     ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [JSON.stringify(filieres)],
  )
  await pool.query(
    `INSERT INTO content (key, data, updated_at) VALUES ('resources', $1::jsonb, now())
     ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [JSON.stringify(resources)],
  )
  const seriesCount =
    (filieres.series_generales || []).length + (filieres.series_technologiques || []).length
  log(`Contenu inséré : ${seriesCount} séries, ${resources.resources.length} ressources.`)
}

async function seedAudit() {
  await pool.query(
    `INSERT INTO audit_log (actor, action, entity_type, details)
     VALUES ('seed', 'seed', 'system', $1::jsonb)`,
    [JSON.stringify({ admin: ADMIN_USERNAME })],
  )
}

async function main() {
  log('Seed TeknoSpace — démarrage.')
  await runSchema()
  await seedAdmin()
  await seedContent()
  await seedAudit()
  await pool.end()
  console.log('\n\x1b[32m✓ Seed terminé.\x1b[0m')
  console.log(`  Connexion admin prête pour : ${ADMIN_USERNAME} (à changer après la première connexion).`)
}

main().catch((error) => {
  console.error('\n\x1b[31m✗ Échec du seed :\x1b[0m', error.message || error)
  process.exit(1)
})
