/**
 * [TSA:FICHIER] queryEdumaps.ts
 * RÔLE      : Outil TS-Agent 01 qui interroge EduMaps (SQLite sur disque) avec filtres SQL puis distance Haversine calculée dans le code.
 * MODIFIER SI : « je veux ajuster les filtres EduMaps, le calcul Haversine ou le schéma de l'outil » → modifier les fonctions ci-dessous.
 * DÉPEND DE : node:fs, node:path, node:sqlite, ../config/settings.defaults.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { type AgentSettings, DEFAULT_SETTINGS } from '../config/settings.defaults.ts'

// [TSA:EDIT-HERE] Chemin par défaut vers la base SQLite EduMaps générée sur disque.
export const DEFAULT_EDUMAPS_DB_PATH = path.join(process.cwd(), 'ts-agent-01', 'data', 'edumaps.db')

// [TSA:EDIT-HERE] Coordonnées de secours (Port-au-Prince) si la ville de départ demandée n'est pas reconnue.
const FALLBACK_ORIGIN_COORDS: [number, number] = [-72.3388, 18.5465]

// [TSA:EDIT-HERE] Taille du cache SQLite EduMaps en KiB (512 KiB max pour sobriété RAM).
const EDUMAPS_CACHE_KIB = -512

export interface QueryEdumapsInput {
  domaine?: string
  typeEtablissement?: string
  departement?: string
  commune?: string
  verifieSeulement?: boolean
  budgetMax?: number | null
  boursesSeulement?: boolean
  dureeMaxMois?: number | null
  distanceMaxKm?: number | null
  villeDepart?: string
  pointDepart?: [number, number]
  expandNearCommune?: boolean
  zoneProximiteKm?: number
}

export interface EdumapsCandidate {
  id: string
  resourceId: string | null
  nom: string
  nomCourt: string
  categorie: string
  categories: string[]
  departement: string
  commune: string
  quartier: string
  adresse: string
  coordonnees: [number, number]
  precisionCoordonnees: string
  statutVerification: 'confirmed' | 'partial' | 'to_verify'
  sourceVerification: string
  dateVerification: string
  reconnaissance: string
  organismeReference: string
  siteWeb: string
  telephone: string
  formations: string[]
  conditionsAdmission: string
  duree: string
  frais: string
  boursesOuPublic: boolean
  resume: string
  distanceKm: number | null
  scorePertinence: number
}

export interface QueryEdumapsResult {
  available: boolean
  pointDepartUtilise: { label: string; coordonnees: [number, number] }
  totalCorrespondances: number
  etablissements: EdumapsCandidate[]
  avertissementDonneesManquantes?: string
}

let cachedEdumapsDb: { dbPath: string; db: DatabaseSync } | null = null

function normalizeText(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

// [TSA:DATA] Ouvre edumaps.db en lecture seule une seule fois par instance (zéro chargement global en RAM).
function openEdumapsDb(dbPath: string): DatabaseSync | null {
  const resolved = path.resolve(dbPath)
  if (cachedEdumapsDb && cachedEdumapsDb.dbPath === resolved) {
    return cachedEdumapsDb.db
  }
  if (!fs.existsSync(resolved)) {
    return null
  }
  if (cachedEdumapsDb) {
    try {
      cachedEdumapsDb.db.close()
    } catch {
      /* ignore */
    }
    cachedEdumapsDb = null
  }

  const db = new DatabaseSync(resolved, { readOnly: true })
  db.exec(`PRAGMA cache_size = ${EDUMAPS_CACHE_KIB};`)
  db.exec('PRAGMA mmap_size = 0;')
  cachedEdumapsDb = { dbPath: resolved, db }
  return db
}

export function closeEdumapsDb(): void {
  if (cachedEdumapsDb) {
    try {
      cachedEdumapsDb.db.close()
    } catch {
      /* ignore */
    }
    cachedEdumapsDb = null
  }
}

// Calcule la distance géodésique (en km) entre deux points [lng, lat] via la formule de Haversine.
export function haversineDistanceKm(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const earthRadiusKm = 6371
  const dLat = toRad(b[1] - a[1])
  const dLng = toRad(b[0] - a[0])
  const lat1 = toRad(a[1])
  const lat2 = toRad(b[1])

  const sinDLat = Math.sin(dLat / 2)
  const sinDLng = Math.sin(dLng / 2)
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng
  return Number((2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(h)))).toFixed(1))
}

function resolveOriginCoordinates(
  db: DatabaseSync,
  input: QueryEdumapsInput,
  settings: AgentSettings,
): { label: string; coordonnees: [number, number] } {
  if (
    Array.isArray(input.pointDepart) &&
    input.pointDepart.length === 2 &&
    Number.isFinite(input.pointDepart[0]) &&
    Number.isFinite(input.pointDepart[1])
  ) {
    return {
      label: input.villeDepart || settings.contraintesEleve.villeDepart || 'Point personnalisé',
      coordonnees: [input.pointDepart[0], input.pointDepart[1]],
    }
  }

  const cityName = (input.villeDepart || settings.contraintesEleve.villeDepart || 'Port-au-Prince').trim()
  const norm = normalizeText(cityName)
  if (norm) {
    const row = db
      .prepare('SELECT name, lng, lat FROM cities WHERE name_norm = ? OR name_norm LIKE ? LIMIT 1')
      .get(norm, `%${norm}%`) as { name: string; lng: number; lat: number } | undefined
    if (row) {
      return { label: row.name, coordonnees: [row.lng, row.lat] }
    }
  }
  return { label: 'Port-au-Prince', coordonnees: FALLBACK_ORIGIN_COORDS }
}

// [TSA:TOOL] Définition JSON Schema de query_edumaps pour l'appel d'outils du modèle.
export const QUERY_EDUMAPS_TOOL_DEFINITION = {
  name: 'query_edumaps',
  description:
    'Filtre les établissements éducatifs et formations réels d’Haïti dans EduMaps (universités, centres techniques/INFP, écoles de langues, lycées) avec calcul exact de distance et statut de vérification.',
  parameters: {
    type: 'object',
    properties: {
      domaine: {
        type: 'string',
        description: 'Domaine, programme ou mot-clé recherché (ex. "informatique", "diplomatie", "médecine", "électricité").',
      },
      typeEtablissement: {
        type: 'string',
        description:
          'Catégorie EduMaps : universites, informatique, technique, professionnel, semi_professionnel, langues, specialise, lycees, secondaire, prescolaire_fondamental.',
      },
      departement: {
        type: 'string',
        description: 'Département d’Haïti (ex. "Ouest", "Nord", "Artibonite", "Sud", "Centre").',
      },
      commune: {
        type: 'string',
        description: 'Commune ou ville (ex. "Port-au-Prince", "Pétion-Ville", "Cap-Haïtien", "Delmas").',
      },
      verifieSeulement: {
        type: 'boolean',
        description: 'Si true, ne garde que les fiches au statut confirmed.',
      },
      budgetMax: { type: 'number', description: 'Budget max en HTG (optionnel).' },
      boursesSeulement: { type: 'boolean', description: 'Privilégier les structures publiques ou avec mention de bourse/gratuité.' },
      dureeMaxMois: { type: 'number', description: 'Durée maximale souhaitée en mois.' },
      distanceMaxKm: { type: 'number', description: 'Rayon max en km depuis villeDepart.' },
      villeDepart: { type: 'string', description: 'Ville ou commune de départ de l’élève.' },
      expandNearCommune: {
        type: 'boolean',
        description:
          'Si true et que la commune exacte a moins de 3 résultats (ex. « dans la zone de Delmas »), élargit dans un rayon proche (~10 km) autour de la commune.',
      },
    },
  },
}

interface EdumapsSqlRow {
  id: string
  resource_id: string | null
  name: string
  short_name: string
  category: string
  categories_json: string
  department: string
  commune: string
  neighborhood: string | null
  address: string | null
  lng: number
  lat: number
  coord_precision: string
  verification_status: 'confirmed' | 'partial' | 'to_verify'
  verification_source: string
  verified_at: string
  recognition_level: string | null
  reference_body: string | null
  website: string | null
  phone: string | null
  programs_json: string
  admission_conditions: string | null
  duration: string | null
  duration_months_min: number | null
  tuition: string | null
  tuition_htg_est: number | null
  has_scholarship_info: number
  summary: string | null
  search_text: string
}

function mapCategoryGroup(rawType: string): string[] {
  const norm = normalizeText(rawType)
  if (!norm) return []
  const groupAliases: Record<string, string[]> = {
    classique: ['prescolaire_fondamental', 'secondaire', 'lycees'],
    classiques: ['prescolaire_fondamental', 'secondaire', 'lycees'],
    'ecole classique': ['prescolaire_fondamental', 'secondaire', 'lycees'],
    'ecoles classiques': ['prescolaire_fondamental', 'secondaire', 'lycees'],
    fondamental: ['prescolaire_fondamental'],
    prescolaire: ['prescolaire_fondamental'],
    lycee: ['lycees'],
    lycees: ['lycees'],
    secondaire: ['secondaire', 'lycees'],
    universite: ['universites'],
    universites: ['universites'],
    faculte: ['universites'],
    superieur: ['universites'],
    upr: ['universites'],
    informatique: ['informatique'],
    programmation: ['informatique'],
    numerique: ['informatique'],
    technique: ['technique'],
    professionnel: ['professionnel', 'technique'],
    professionnelle: ['professionnel', 'technique'],
    professionnels: ['professionnel', 'technique'],
    pwofesyonel: ['professionnel', 'technique'],
    cfp: ['professionnel', 'technique'],
    infp: ['professionnel', 'technique'],
    eni: ['professionnel', 'specialise'],
    'semi-pro': ['semi_professionnel'],
    'semi pro': ['semi_professionnel'],
    'semi-professionnel': ['semi_professionnel'],
    'semi-professionnelle': ['semi_professionnel'],
    'semi professionnel': ['semi_professionnel'],
    semi_professionnel: ['semi_professionnel'],
    langue: ['langues'],
    langues: ['langues'],
    specialise: ['specialise'],
  }
  return groupAliases[norm] || [norm]
}

function normalizeDepartmentArg(rawDept: string): string {
  const norm = normalizeText(rawDept).replace(/['’-]/g, ' ').replace(/\s+/g, ' ').trim()
  const map: Record<string, string> = {
    ouest: 'Ouest',
    lwes: 'Ouest',
    nord: 'Nord',
    no: 'Nord',
    'nord est': 'Nord-Est',
    'nord ouest': 'Nord-Ouest',
    artibonite: 'Artibonite',
    centre: 'Centre',
    'plateau central': 'Centre',
    sud: 'Sud',
    sid: 'Sud',
    'sud est': 'Sud-Est',
    'grand anse': "Grand'Anse",
    grandanse: "Grand'Anse",
    nippes: 'Nippes',
  }
  return map[norm] || rawDept.trim()
}

// [TSA:EDIT-HERE] Équivalences de termes métiers/domaines (français & kreyòl) pour relier le vocabulaire d'un élève aux fiches EduMaps réelles.
const DOMAIN_SYNONYMS: Record<string, string[]> = {
  diplomate: ['diplomat', 'relations internationales', 'sciences politiques', 'gouvernance'],
  diplomatie: ['diplomat', 'relations internationales', 'sciences politiques'],
  developpeur: ['informatique', 'programmation', 'genie logiciel', 'numerique'],
  programmeur: ['informatique', 'programmation', 'genie logiciel'],
  programmation: ['programm', 'informatique', 'numerique', 'logiciel'],
  coder: ['informatique', 'programmation'],
  enfomatik: ['informatique', 'programmation', 'numerique'],
  bureautique: ['bureautique', 'informatique', 'secretariat'],
  biwotik: ['bureautique', 'informatique', 'secretariat'],
  medecin: ['medecine', 'sante', 'pharmacie'],
  medsin: ['medecine', 'sante', 'pharmacie'],
  infirmier: ['infirm', 'sante'],
  infirmiere: ['infirm', 'sante'],
  enfirmye: ['infirm', 'sante'],
  avocat: ['droit', 'juridique', 'sciences juridiques'],
  lwa: ['droit', 'juridique', 'sciences juridiques'],
  comptable: ['comptabilite', 'gestion', 'finance'],
  kontablite: ['comptabilite', 'gestion', 'finance'],
  ingenieur: ['genie', 'ingenierie', 'polytechnique', 'sciences'],
  enjenye: ['genie', 'ingenierie', 'polytechnique', 'sciences'],
  mecanicien: ['mecanique', 'auto', 'technique'],
  mecanique: ['mecanique', 'electromecanique', 'auto'],
  mekanik: ['mecanique', 'auto', 'technique'],
  electricien: ['electricite', 'electrotechnique'],
  electricite: ['electricite', 'electromecanique', 'batiment'],
  elektrisite: ['electricite', 'electrotechnique'],
  agrikilti: ['agriculture', 'agronomie', 'agroforesterie'],
  agriculture: ['agriculture', 'agronomie', 'agroforesterie'],
  couture: ['couture', 'coupe', 'artisanat'],
  kouti: ['couture', 'coupe'],
  cuisine: ['cuisine', 'culinaire', 'patisserie', 'hotellerie'],
  kwizin: ['cuisine', 'culinaire', 'patisserie', 'hotellerie'],
  hotellerie: ['hotellerie', 'tourisme', 'cuisine', 'restauration'],
  enseignant: ['education', 'instituteur', 'normale', 'pedagogie'],
  instituteur: ['instituteur', 'normale', 'fondamental', 'education'],
  plomberie: ['plomberie', 'batiment', 'menuiserie'],
  menuiserie: ['menuiserie', 'batiment', 'artisanat'],
}

function expandDomaineTokens(rawDomaine: string): string[] {
  const baseTokens = normalizeText(rawDomaine)
    .split(/\s+/)
    .filter((token) => token.length >= 3)
    .slice(0, 6)

  const expanded: string[] = []
  for (const token of baseTokens) {
    expanded.push(token)
    if (token.length >= 7) {
      expanded.push(token.slice(0, token.length - 2))
    }
    const syns = DOMAIN_SYNONYMS[token]
    if (syns) {
      for (const syn of syns) expanded.push(syn)
    }
  }
  return [...new Set(expanded)].slice(0, 10)
}

// [TSA:TOOL] [TSA:DATA] [TSA:SETTINGS] Filtre EduMaps en SQL (boîte englobante incluse), puis calcule Haversine et trie en code.
export function queryEdumaps(
  input: QueryEdumapsInput = {},
  settings: AgentSettings = DEFAULT_SETTINGS,
  options: { dbPath?: string } = {},
): QueryEdumapsResult {
  const dbPath = options.dbPath || DEFAULT_EDUMAPS_DB_PATH
  const db = openEdumapsDb(dbPath)
  if (!db) {
    return {
      available: false,
      pointDepartUtilise: { label: 'Port-au-Prince', coordonnees: FALLBACK_ORIGIN_COORDS },
      totalCorrespondances: 0,
      etablissements: [],
      avertissementDonneesManquantes: 'Base SQLite EduMaps absente sur disque.',
    }
  }

  const originInput =
    !input.villeDepart && input.commune && input.expandNearCommune
      ? { ...input, villeDepart: input.commune }
      : input
  const origin = resolveOriginCoordinates(db, originInput, settings)
  const verifieSeulement = input.verifieSeulement ?? settings.fiabilite.etablissementsVerifiesSeulement
  const distanceMaxKm = input.distanceMaxKm !== undefined ? input.distanceMaxKm : settings.contraintesEleve.distanceMaxKm
  const budgetMax = input.budgetMax !== undefined ? input.budgetMax : settings.contraintesEleve.budgetMax
  const boursesSeulement = input.boursesSeulement ?? settings.contraintesEleve.boursesSeulement
  const dureeMaxMois = input.dureeMaxMois !== undefined ? input.dureeMaxMois : settings.contraintesEleve.dureeMaxMois
  const domaineTokens = expandDomaineTokens(input.domaine || '')

  const executeQueryPass = (
    communeFilter: string | undefined,
    radiusKm: number | null,
    preferDistanceSort: boolean,
  ): EdumapsCandidate[] => {
    const where: string[] = []
    const params: Array<string | number> = []

    if (verifieSeulement) {
      where.push(`verification_status = 'confirmed'`)
    }
    if (input.departement) {
      where.push(`LOWER(department) = LOWER(?)`)
      params.push(normalizeDepartmentArg(input.departement))
    }
    if (communeFilter) {
      const normCommune = normalizeText(communeFilter)
      where.push(`(LOWER(commune) LIKE LOWER(?) OR search_text LIKE ?)`)
      params.push(`%${communeFilter.trim()}%`, `%${normCommune}%`)
    }
    if (input.typeEtablissement) {
      const mappedCats = mapCategoryGroup(input.typeEtablissement)
      if (mappedCats.length > 0) {
        const catClauses = mappedCats.map(() => `(category = ? OR categories_json LIKE ?)`)
        where.push(`(${catClauses.join(' OR ')})`)
        for (const cat of mappedCats) {
          params.push(cat, `%"${cat}"%`)
        }
      }
    }
    if (boursesSeulement) {
      where.push(`has_scholarship_info = 1`)
    }
    if (budgetMax !== null && Number.isFinite(budgetMax)) {
      where.push(`(tuition_htg_est IS NULL OR tuition_htg_est <= ?)`)
      params.push(budgetMax)
    }
    if (dureeMaxMois !== null && Number.isFinite(dureeMaxMois)) {
      where.push(`(duration_months_min IS NULL OR duration_months_min <= ?)`)
      params.push(dureeMaxMois)
    }

    // Boîte englobante SQL avant Haversine pour ne pas calculer sur des candidats trop éloignés.
    if (radiusKm !== null && Number.isFinite(radiusKm) && radiusKm > 0) {
      const latDelta = radiusKm / 111.0
      const lngDelta = radiusKm / (111.0 * Math.max(0.2, Math.cos((origin.coordonnees[1] * Math.PI) / 180)))
      where.push(`lat BETWEEN ? AND ? AND lng BETWEEN ? AND ?`)
      params.push(
        origin.coordonnees[1] - latDelta,
        origin.coordonnees[1] + latDelta,
        origin.coordonnees[0] - lngDelta,
        origin.coordonnees[0] + lngDelta,
      )
    }

    if (domaineTokens.length > 0) {
      const tokenClauses = domaineTokens.map(() => `search_text LIKE ?`)
      where.push(`(${tokenClauses.join(' OR ')})`)
      for (const token of domaineTokens) {
        params.push(`%${token}%`)
      }
    }

    const sqlLimit = radiusKm !== null || Boolean(communeFilter) ? 500 : 150
    const sql = `
      SELECT *
      FROM establishments
      ${where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''}
      LIMIT ${sqlLimit}
    `
    const rows = db.prepare(sql).all(...params) as unknown as EdumapsSqlRow[]
    const normWantedCommune = communeFilter ? normalizeText(communeFilter) : ''

    const list: EdumapsCandidate[] = []
    for (const row of rows) {
      const coords: [number, number] = [row.lng, row.lat]
      const distanceKm = haversineDistanceKm(origin.coordonnees, coords)
      if (radiusKm !== null && Number.isFinite(radiusKm) && distanceKm > radiusKm) {
        continue
      }
      if (communeFilter && !normalizeText(row.commune).includes(normWantedCommune) && !normalizeText(row.neighborhood || '').includes(normWantedCommune)) {
        continue
      }

      let score = row.verification_status === 'confirmed' ? 2 : row.verification_status === 'partial' ? 1 : 0
      for (const token of domaineTokens) {
        if (row.search_text.includes(token)) score += 3
      }
      if (boursesSeulement && row.has_scholarship_info === 1) score += 2
      if (input.commune && normalizeText(row.commune).includes(normalizeText(input.commune))) score += 6
      else if (input.commune && normalizeText(row.neighborhood || '').includes(normalizeText(input.commune))) score += 3

      const programs = JSON.parse(row.programs_json || '[]') as string[]
      const categories = JSON.parse(row.categories_json || '[]') as string[]

      list.push({
        id: row.id,
        resourceId: row.resource_id,
        nom: row.name,
        nomCourt: row.short_name,
        categorie: row.category,
        categories,
        departement: row.department,
        commune: row.commune,
        quartier: row.neighborhood || 'inconnu',
        adresse: row.address || 'inconnu',
        coordonnees: coords,
        precisionCoordonnees: row.coord_precision,
        statutVerification: row.verification_status,
        sourceVerification: row.verification_source,
        dateVerification: row.verified_at,
        reconnaissance: row.recognition_level || 'inconnu',
        organismeReference: row.reference_body || 'inconnu',
        siteWeb: row.website || 'inconnu',
        telephone: row.phone || 'inconnu',
        formations: programs,
        conditionsAdmission: row.admission_conditions || 'inconnu',
        duree: row.duration || 'inconnu',
        frais: row.tuition || 'inconnu (à confirmer auprès de l’établissement)',
        boursesOuPublic: row.has_scholarship_info === 1,
        resume: row.summary || 'inconnu',
        distanceKm,
        scorePertinence: score,
      })
    }

    list.sort((a, b) => {
      if (preferDistanceSort) {
        return (a.distanceKm ?? Number.MAX_SAFE_INTEGER) - (b.distanceKm ?? Number.MAX_SAFE_INTEGER)
      }
      if (b.scorePertinence !== a.scorePertinence) return b.scorePertinence - a.scorePertinence
      return (a.distanceKm ?? Number.MAX_SAFE_INTEGER) - (b.distanceKm ?? Number.MAX_SAFE_INTEGER)
    })
    return list
  }

  let candidates = executeQueryPass(input.commune, distanceMaxKm, false)

  // Si l'élève demande « dans la zone de X » et que la commune exacte compte peu d'options (< 3),
  // on élargit dans un rayon de proximité autour du centre de cette commune sans rien inventer.
  if (input.commune && input.expandNearCommune && candidates.length < 3) {
    const zoneRadius = input.zoneProximiteKm ?? (distanceMaxKm && distanceMaxKm > 0 ? Math.min(distanceMaxKm, 12) : 10)
    const nearby = executeQueryPass(undefined, zoneRadius, true)
    const seen = new Set(candidates.map((c) => c.id))
    for (const item of nearby) {
      if (!seen.has(item.id)) {
        seen.add(item.id)
        candidates.push(item)
      }
    }
  }

  const limited = candidates.slice(0, settings.limites.maxResultatsEdumaps)
  const hasUnknownTuition = limited.some((item) => item.frais.startsWith('inconnu'))

  return {
    available: true,
    pointDepartUtilise: origin,
    totalCorrespondances: candidates.length,
    etablissements: limited,
    ...(hasUnknownTuition
      ? {
          avertissementDonneesManquantes:
            'Certains frais ou téléphones sont marqués « inconnu » dans EduMaps : ne pas les inventer et inviter à vérifier directement.',
        }
      : {}),
  }
}
