/**
 * [TSA:FICHIER] search.ts
 * RÔLE      : Recherche plein texte dans la base SQLite FTS5 brain.db (TS-o1) avec stratégie AND puis OR.
 * MODIFIER SI : « je veux changer le chemin de brain.db, les mots vides français ou le calcul du score » → éditer les constantes marquées [TSA:EDIT-HERE].
 * DÉPEND DE : node:fs, node:path, node:sqlite, ../config/settings.defaults.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { type AgentSettings, DEFAULT_SETTINGS } from '../config/settings.defaults.ts'

// [TSA:EDIT-HERE] Chemin par défaut vers la base documentaire SQLite FTS5 TS-o1 (modifiable via TS_BRAIN_DB_PATH).
export const DEFAULT_BRAIN_DB_PATH = path.join(process.cwd(), 'ts-agent-01', 'brain', 'brain.db')

// [TSA:EDIT-HERE] Liste des mots vides français ignorés lors de la construction des requêtes FTS5.
export const FRENCH_STOP_WORDS = new Set([
  'a', 'ai', 'ainsi', 'alors', 'apres', 'assez', 'au', 'aucun', 'aucune', 'aujourd', 'aussi',
  'autre', 'autres', 'aux', 'avaient', 'avais', 'avait', 'avant', 'avec', 'avoir', 'bon',
  'car', 'ce', 'ceci', 'cela', 'celle', 'celles', 'celui', 'cependant', 'certain', 'certains',
  'ces', 'cet', 'cette', 'ceux', 'chaque', 'chez', 'comme', 'comment', 'contre', 'd', 'dans',
  'de', 'dedans', 'dehors', 'dela', 'depuis', 'des', 'desquelles', 'desquels', 'dessous',
  'dessus', 'deux', 'devant', 'devoir', 'doit', 'donc', 'dont', 'du', 'duquel', 'elle',
  'elles', 'en', 'encore', 'entre', 'envers', 'est', 'et', 'etaient', 'etais', 'etait',
  'etant', 'ete', 'etre', 'eu', 'eurent', 'eus', 'eut', 'eux', 'faire', 'fait', 'faite',
  'faites', 'faits', 'faut', 'fois', 'font', 'grand', 'grande', 'grandes', 'grands', 'hors',
  'ici', 'il', 'ils', 'je', 'jusqu', 'jusque', 'l', 'la', 'laquelle', 'le', 'lequel', 'les',
  'lesquelles', 'lesquels', 'leur', 'leurs', 'lors', 'lorsque', 'lui', 'ma', 'mais', 'malgre',
  'me', 'meme', 'memes', 'mes', 'mien', 'mienne', 'miennes', 'miens', 'moins', 'mon', 'moyen',
  'ne', 'ni', 'nomme', 'nommee', 'non', 'nos', 'notre', 'nous', 'nouveau', 'nouveaux', 'on',
  'ont', 'ou', 'oui', 'par', 'parce', 'parmi', 'pas', 'peu', 'peut', 'peuvent', 'peux',
  'plus', 'plusieurs', 'plutot', 'pour', 'pourquoi', 'pres', 'puis', 'puisque', 'qu', 'quand',
  'quant', 'que', 'quel', 'quelle', 'quelles', 'quels', 'qui', 'quoi', 'quoique', 'sa',
  'sans', 'se', 'selon', 'sera', 'serai', 'seraient', 'serais', 'serait', 'seras', 'serez',
  'seriez', 'serions', 'serons', 'seront', 'ses', 'si', 'sien', 'sienne', 'siennes', 'siens',
  'sinon', 'soi', 'soient', 'sois', 'soit', 'sommes', 'son', 'sont', 'sous', 'soyez', 'soyons',
  'suis', 'sur', 'ta', 'tandis', 'tant', 'te', 'tel', 'telle', 'telles', 'tels', 'tes',
  'tien', 'tienne', 'tiennes', 'tiens', 'toi', 'ton', 'toujours', 'tous', 'tout', 'toute',
  'aide', 'aider', 'aimerais', 'alentour', 'alentours', 'antre', 'autour', 'besoin', 'bon', 'bonne', 'bonnes', 'bons',
  'cherche', 'chercher', 'choisir', 'chwazi', 'combien', 'commune', 'compare', 'comparer', 'complexe', 'complique', 'compliquee',
  'connais', 'connaitre', 'conseil', 'conseils', 'coute', 'coutent', 'detail', 'detaille', 'detaillee', 'details', 'deux', 'diferans', 'difference',
  'dites', 'donne', 'donner', 'dwe', 'educatif', 'elles', 'ensuite', 'environs', 'epi', 'eske', 'etape', 'etapes', 'exact', 'exacte', 'exactement',
  'existe', 'existent', 'explique', 'expliquer', 'fais', 'fait', 'fok', 'fonctionne', 'gen', 'genyen', 'habite', 'hesite', 'indique', 'indiquer',
  'jamais', 'jwenn', 'ka', 'kapab', 'ki', 'kijan', 'koman', 'komprann', 'konprann', 'kote', 'liste', 'lister', 'marche', 'meilleur',
  'meilleure', 'meilleures', 'meilleurs', 'merci', 'moi', 'ont', 'parle', 'parler', 'plusieurs', 'pou', 'pouki', 'pouvez', 'pouvons',
  'precis', 'precise', 'precisement', 'proche', 'proches', 'propose', 'proposer', 'puis', 'quatre', 'quelque', 'quelques',
  'rete', 'savoir', 'secteur', 'seulement', 'souhaite', 'stp', 'svp', 'systeme', 'trois', 'trouve', 'trouver', 'uniquement', 'veux', 'ville',
  'vle', 'voisin', 'voisines', 'voudrais', 'zone',
  'toutes', 'tres', 'trop', 'tu', 'un', 'une', 'unes', 'uns', 'vers', 'via', 'voici', 'voila',
  'vos', 'votre', 'vous', 'vont', 'y',
])

// [TSA:EDIT-HERE] Taille du cache SQLite en KiB (négatif = valeur en KiB, 512 KiB pour rester sobre en RAM).
const SQLITE_CACHE_KIB = -512

export interface BrainPassage {
  documentId: string | number
  titre: string
  chemin: string
  extrait: string
  score: number
  dateVerification?: string
}

export interface BrainSearchResult {
  available: boolean
  mode: 'AND' | 'OR' | 'NONE'
  passages: BrainPassage[]
  totalRetained: number
  message?: string
}

interface DbSchemaInfo {
  docTitleCol: string | null
  docPathCol: string | null
  docVerifiedCol: string | null
  chunkDocCol: string | null
  chunkContentCol: string
  ftsContentCol: string
  hasDocumentsTable: boolean
}

interface CachedConnection {
  dbPath: string
  db: DatabaseSync
  schema: DbSchemaInfo
}

// [TSA:DATA] Connexion SQLite unique par chemin, réutilisée entre les requêtes pour éviter d'ouvrir/fermer à chaque appel.
let cachedConn: CachedConnection | null = null

// Normalise les chemins Windows (\ -> /) pour garantir des citations cohérentes sur tout système.
export function normalizeBrainPath(rawPath: string): string {
  return String(rawPath || '')
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .trim()
}

function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

const TOKEN_ALIASES: Record<string, string> = {
  maths: 'mathématiques',
  math: 'mathématiques',
  mathematique: 'mathématiques',
  physiques: 'physique',
  chimiques: 'chimie',
  medecine: 'médecine',
  ingenierie: 'ingénierie',
  universites: 'université',
  inivesite: 'université',
  ecoles: 'école',
  lekol: 'école',
  bourses: 'bourse',
  bous: 'bourse',
  diplomes: 'diplôme',
  series: 'série',
  filieres: 'filière',
  lycees: 'lycée',
  pwofesyonel: 'professionnel',
  professionnelles: 'professionnelle',
  fomasyon: 'formation',
  segonde: 'secondaire',
  kreyol: 'créole',
  gratuite: 'gratuit',
  publiques: 'publique',
  privees: 'privée',
  leta: 'publique',
  metye: 'métier',
  egzamen: 'examen',
  bak: 'baccalauréat',
  etid: 'études',
  detid: 'études',
  echoue: 'échec',
  echwe: 'échec',
  coefficients: 'baccalauréat',
  coefficient: 'baccalauréat',
}

// Extrait les mots-clés significatifs en supprimant la ponctuation et les mots vides français.
export function extractKeywords(query: string): string[] {
  const cleaned = String(query || '')
    .replace(/['’`-]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .toLowerCase()
    .trim()

  const tokens = cleaned
    .split(/\s+/)
    .map((token) => {
      const noAccent = stripAccents(token)
      return TOKEN_ALIASES[noAccent] || token
    })
    .filter((token) => token.length >= 2 && !FRENCH_STOP_WORDS.has(stripAccents(token)))

  return [...new Set(tokens)].slice(0, 14)
}

// Formate une expression FTS5 sécurisée entre guillemets pour éviter toute injection de syntaxe MATCH.
export function buildFtsQuery(keywords: string[], operator: 'AND' | 'OR'): string {
  if (keywords.length === 0) return ''
  const quoted = keywords.map((word) => `"${word.replace(/"/g, '')}"`)
  return quoted.join(` ${operator} `)
}

function listColumns(db: DatabaseSync, tableName: string): Set<string> {
  try {
    const rows = db.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{ name: string }>
    return new Set(rows.map((row) => String(row.name)))
  } catch {
    return new Set()
  }
}

function detectSchema(db: DatabaseSync): DbSchemaInfo {
  const docCols = listColumns(db, 'documents')
  const chunkCols = listColumns(db, 'chunks')
  const ftsCols = listColumns(db, 'chunks_fts')

  const pick = (cols: Set<string>, candidates: string[]): string | null =>
    candidates.find((name) => cols.has(name)) || null

  return {
    hasDocumentsTable: docCols.size > 0,
    docTitleCol: pick(docCols, ['title', 'titre', 'name', 'filename']),
    docPathCol: pick(docCols, ['path', 'file_path', 'filepath', 'source_path', 'source']),
    docVerifiedCol: pick(docCols, ['verified_at', 'date_verification', 'updated_at', 'created_at']),
    chunkDocCol: pick(chunkCols, ['document_id', 'doc_id']),
    chunkContentCol: pick(chunkCols, ['content', 'text', 'body', 'chunk_text']) || 'content',
    ftsContentCol: pick(ftsCols, ['content', 'text', 'body', 'chunk_text']) || 'content',
  }
}

// [TSA:DATA] Ouvre brain.db en lecture seule avec mmap_size=0 et cache minimal pour respecter le budget mémoire.
function openBrainConnection(dbPath: string): CachedConnection | null {
  const resolved = path.resolve(dbPath)
  if (cachedConn && cachedConn.dbPath === resolved) {
    return cachedConn
  }
  if (!fs.existsSync(resolved)) {
    return null
  }
  if (cachedConn) {
    try {
      cachedConn.db.close()
    } catch {
      /* ignore */
    }
    cachedConn = null
  }

  const db = new DatabaseSync(resolved, { readOnly: true })
  db.exec(`PRAGMA cache_size = ${SQLITE_CACHE_KIB};`)
  db.exec('PRAGMA mmap_size = 0;')
  const schema = detectSchema(db)
  cachedConn = { dbPath: resolved, db, schema }
  return cachedConn
}

// Ferme proprement la connexion SQLite mémorisée (utile pour les tests).
export function closeBrainDb(): void {
  if (cachedConn) {
    try {
      cachedConn.db.close()
    } catch {
      /* ignore */
    }
    cachedConn = null
  }
}

function truncateExcerpt(text: string, maxChars: number): string {
  const compact = String(text || '').replace(/\s+/g, ' ').trim()
  if (compact.length <= maxChars) return compact
  return `${compact.slice(0, Math.max(0, maxChars - 1)).trimEnd()}…`
}

function runFtsPass(
  conn: CachedConnection,
  matchExpr: string,
  limitRows: number,
  minScore: number,
  maxChars: number,
): BrainPassage[] {
  const { db, schema } = conn
  const canJoinDocs = schema.hasDocumentsTable && Boolean(schema.chunkDocCol)
  const selectDocId = canJoinDocs ? `c.${schema.chunkDocCol} AS documentId` : `c.rowid AS documentId`
  const selectTitle =
    canJoinDocs && schema.docTitleCol ? `d.${schema.docTitleCol} AS title` : `'' AS title`
  const selectPath =
    canJoinDocs && schema.docPathCol ? `d.${schema.docPathCol} AS docPath` : `'' AS docPath`
  const selectVerified =
    canJoinDocs && schema.docVerifiedCol ? `d.${schema.docVerifiedCol} AS verifiedAt` : `NULL AS verifiedAt`
  const joinClause = canJoinDocs ? `LEFT JOIN documents d ON d.id = c.${schema.chunkDocCol}` : ''

  const sql = `
    SELECT
      ${selectDocId},
      ${selectTitle},
      ${selectPath},
      ${selectVerified},
      c.${schema.chunkContentCol} AS content,
      bm25(chunks_fts) AS rawBm25
    FROM chunks_fts
    JOIN chunks c ON c.rowid = chunks_fts.rowid
    ${joinClause}
    WHERE chunks_fts MATCH ?
    ORDER BY bm25(chunks_fts) ASC
    LIMIT ?
  `

  const rows = db.prepare(sql).all(matchExpr, limitRows) as Array<{
    documentId: string | number
    title: string | null
    docPath: string | null
    verifiedAt: string | null
    content: string | null
    rawBm25: number
  }>

  const passages: BrainPassage[] = []
  for (const row of rows) {
    // Dans SQLite FTS5, bm25() retourne un nombre négatif : plus il est bas, meilleur est le score.
    const raw = Number(row.rawBm25)
    const positiveScore = Number.isFinite(raw) ? Number((-raw).toFixed(4)) : 0
    if (positiveScore < minScore) continue

    const normalizedPath = normalizeBrainPath(row.docPath || '')
    const fallbackTitle = normalizedPath ? path.posix.basename(normalizedPath) : `Document #${row.documentId}`
    passages.push({
      documentId: row.documentId,
      titre: String(row.title || '').trim() || fallbackTitle,
      chemin: normalizedPath || fallbackTitle,
      extrait: truncateExcerpt(row.content || '', maxChars),
      score: positiveScore,
      ...(row.verifiedAt ? { dateVerification: String(row.verifiedAt) } : {}),
    })
  }
  return passages
}

function normalizeForCoverage(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function countMatchedKeywords(text: string, keywords: string[]): number {
  const norm = normalizeForCoverage(text)
  let hits = 0
  for (const kw of keywords) {
    const clean = normalizeForCoverage(kw)
    if (clean && norm.includes(clean)) hits += 1
  }
  return hits
}

// [TSA:DATA] [TSA:SETTINGS] Interroge brain.db (AND puis OR) et applique les seuils et limites des réglages.
export function searchBrain(
  query: string,
  settings: AgentSettings = DEFAULT_SETTINGS,
  options: { dbPath?: string } = {},
): BrainSearchResult {
  const dbPath = options.dbPath || process.env.TS_BRAIN_DB_PATH || DEFAULT_BRAIN_DB_PATH
  const conn = openBrainConnection(dbPath)
  if (!conn) {
    return {
      available: false,
      mode: 'NONE',
      passages: [],
      totalRetained: 0,
      message: `Base documentaire brain.db absente (${normalizeBrainPath(dbPath)}).`,
    }
  }

  const keywords = extractKeywords(query)
  if (keywords.length === 0) {
    return {
      available: true,
      mode: 'NONE',
      passages: [],
      totalRetained: 0,
      message: 'Aucun mot-clé exploitable dans la requête.',
    }
  }

  const minScore = settings.fiabilite.scoreMinRecherche
  const maxPassages = settings.limites.maxPassages
  const maxChars = settings.limites.maxCaracteresPassage
  const fetchLimit = Math.min(maxPassages * 3, 30)

  try {
    const andExpr = buildFtsQuery(keywords, 'AND')
    const andPassages = andExpr
      ? runFtsPass(conn, andExpr, fetchLimit, minScore, maxChars).slice(0, maxPassages)
      : []

    if (andPassages.length > 0) {
      return {
        available: true,
        mode: 'AND',
        passages: andPassages,
        totalRetained: andPassages.length,
      }
    }

    const subClauses = String(query || '')
      .split(/[,;?]+|\b(?:et\s+aussi|ainsi\s+que|par\s+ailleurs|puis|et|ou)\b/i)
      .map((part) => extractKeywords(part))
      .filter((kwList) => kwList.length >= 2)

    let orPassages: BrainPassage[] = []
    if (keywords.length > 1) {
      const orExpr = buildFtsQuery(keywords, 'OR')
      const minRequiredHits = Math.max(2, Math.ceil(keywords.length * 0.55))
      const rawOr = orExpr ? runFtsPass(conn, orExpr, Math.max(fetchLimit, 15), minScore, maxChars) : []
      orPassages = rawOr
        .map((p) => ({ p, hits: countMatchedKeywords(`${p.titre} ${p.extrait}`, keywords) }))
        .filter((item) => item.hits >= minRequiredHits)
        .sort((a, b) => b.hits - a.hits || b.p.score - a.p.score)
        .slice(0, maxPassages)
        .map((item) => item.p)

      if (orPassages.length > 0 && (subClauses.length < 2 || orPassages.length >= Math.min(subClauses.length, maxPassages))) {
        return {
          available: true,
          mode: 'OR',
          passages: orPassages,
          totalRetained: orPassages.length,
        }
      }
    }

    // Pour les questions complexes à plusieurs sous-thèmes, on décompose en sous-requêtes distinctes
    // tout en exigeant une forte couverture sur chaque sous-requête (aucune tolérance pour entités inconnues).
    if (subClauses.length >= 2) {
      const merged: BrainPassage[] = [...orPassages]
      const seen = new Set<string>(merged.map((p) => `${p.documentId}:${p.extrait.slice(0, 48)}`))

      for (const subKw of subClauses.slice(0, 3)) {
        const subAnd = buildFtsQuery(subKw, 'AND')
        let found = subAnd ? runFtsPass(conn, subAnd, 4, minScore, maxChars) : []
        if (found.length === 0) {
          const subOr = buildFtsQuery(subKw, 'OR')
          const minHits = Math.max(2, Math.ceil(subKw.length * 0.6))
          const rawSub = subOr ? runFtsPass(conn, subOr, 8, minScore, maxChars) : []
          found = rawSub
            .map((p) => ({ p, hits: countMatchedKeywords(`${p.titre} ${p.extrait}`, subKw) }))
            .filter((item) => item.hits >= minHits)
            .sort((a, b) => b.hits - a.hits || b.p.score - a.p.score)
            .map((item) => item.p)
        }
        for (const p of found) {
          const key = `${p.documentId}:${p.extrait.slice(0, 48)}`
          if (!seen.has(key)) {
            seen.add(key)
            merged.push(p)
          }
          if (merged.length >= maxPassages) break
        }
        if (merged.length >= maxPassages) break
      }

      if (merged.length > 0) {
        return {
          available: true,
          mode: 'OR',
          passages: merged.slice(0, maxPassages),
          totalRetained: merged.length,
        }
      }
    }

    if (orPassages.length > 0) {
      return {
        available: true,
        mode: 'OR',
        passages: orPassages,
        totalRetained: orPassages.length,
      }
    }

    return {
      available: true,
      mode: 'NONE',
      passages: [],
      totalRetained: 0,
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    return {
      available: false,
      mode: 'NONE',
      passages: [],
      totalRetained: 0,
      message: `Erreur lors de la lecture de brain.db : ${msg}`,
    }
  }
}
