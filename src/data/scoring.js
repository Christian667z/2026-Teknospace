/* ==========================================================================
   scoring.js — COMMENT LE QUESTIONNAIRE PROPOSE DES PISTES
   --------------------------------------------------------------------------
   MODIFIER ICI : ajustez les poids ci-dessous pour changer le classement.
   Chaque poids est une petite contribution. Le résultat n’est jamais une note
   scolaire ni une prédiction de réussite : c’est une correspondance indicative.
   ========================================================================== */

// Les quatre séries générales. Les séries technologiques restent visibles
// dans le module Filières, mais le questionnaire ne les classe pas comme
// des voies principales : leurs conditions d’ouverture ne sont pas confirmées.
export const SERIES_IDS = ['svt', 'smp', 'ses', 'lla']

const SERIES_LABELS = {
  svt: 'Sciences de la Vie et de la Terre',
  smp: 'Sciences Mathématiques et Physiques',
  ses: 'Sciences Économiques et Sociales',
  lla: 'Lettres, Langues et Arts',
}

// Pour chaque réponse : les séries renforcées et une raison lisible.
// MODIFIER ICI : ajoutez une réponse ou modifiez un poids.
const SUBJECT_WEIGHTS = {
  maths: { smp: 3, svt: 1, ses: 1, reason: 'tu aimes les mathématiques' },
  sciences: { svt: 3, smp: 2, reason: 'tu aimes les sciences naturelles' },
  francais: { lla: 3, ses: 1, reason: 'tu aimes lire et écrire' },
  histoire: { ses: 2, lla: 2, reason: 'tu t’intéresses à l’histoire et à la société' },
  economie: { ses: 3, lla: 1, reason: 'tu t’intéresses à l’économie et aux questions sociales' },
  informatique: { smp: 3, ses: 1, reason: 'tu aimes la logique et le numérique' },
  langues: { lla: 3, ses: 1, reason: 'tu aimes les langues' },
  arts: { lla: 3, reason: 'tu aimes créer et t’exprimer' },
}

const INTEREST_WEIGHTS = {
  sante: { svt: 3, reason: 'la santé et le soin t’attirent' },
  technologie: { smp: 3, reason: 'la technologie et le numérique t’intéressent' },
  commerce: { ses: 3, reason: 'le commerce et la gestion te parlent' },
  education: { lla: 2, svt: 1, ses: 1, reason: 'tu t’intéresses à l’éducation et au social' },
  environnement: { svt: 3, reason: 'l’agriculture et l’environnement te motivent' },
  communication: { lla: 3, ses: 1, reason: 'la communication et les médias t’intéressent' },
  droit: { ses: 3, lla: 2, reason: 'le droit et la justice te motivent' },
  batiment: { smp: 3, reason: 'le bâtiment et les travaux t’intéressent' },
}

const GOAL_WEIGHTS = {
  universite: { svt: 1, smp: 2, ses: 1, lla: 1, reason: 'tu envisages des études supérieures' },
  'formation-courte': { smp: 1, ses: 1, reason: 'tu cherches une formation concrète' },
  emploi: { ses: 1, smp: 1, reason: 'tu penses à une entrée rapide dans l’activité professionnelle' },
  entreprendre: { ses: 2, smp: 1, reason: 'tu envisages de créer une activité' },
  decouvrir: { svt: 1, smp: 1, ses: 1, lla: 1, reason: 'tu veux d’abord explorer plusieurs possibilités' },
}

// Les contraintes ne départagent pas les séries : elles sont rappelées
// dans les résultats pour t’aider à poser les bonnes questions.
const CONSTRAINT_REASONS = {
  budget: 'Ton budget est une contrainte : demande les frais réels avant de choisir.',
  proche: 'Tu veux rester proche : vérifie quelles séries sont réellement ouvertes près de chez toi.',
  soir: 'Tu as besoin d’horaires souples : toutes les écoles ne proposent pas de cours du soir.',
  partiel: 'Tu penses travailler en parallèle : vérifie les horaires et la charge de travail.',
  aucune: 'Tu n’as pas signalé de contrainte particulière.',
}

/**
 * Calcule un classement indicatif pour les quatre séries générales.
 * @param {object} answers — les 5 réponses du questionnaire
 * @returns {Array<{id, sigle, nom, score, reasons}>}
 */
export function scoreSeries(answers = {}) {
  const totals = {}
  const reasons = {}
  SERIES_IDS.forEach((id) => {
    totals[id] = 0
    reasons[id] = []
  })

  const add = (weights, id) => {
    if (!weights || !weights[id]) return
    totals[id] += weights[id]
    if (weights.reason) reasons[id].push(weights.reason)
  }

  ;(answers.subjects || []).forEach((subject) => {
    SERIES_IDS.forEach((id) => add(SUBJECT_WEIGHTS[subject], id))
  })
  ;(answers.interests || []).forEach((interest) => {
    SERIES_IDS.forEach((id) => add(INTEREST_WEIGHTS[interest], id))
  })
  if (answers.goal) {
    SERIES_IDS.forEach((id) => add(GOAL_WEIGHTS[answers.goal], id))
  }

  const max = Math.max(1, ...Object.values(totals))
  return SERIES_IDS.map((id) => {
    // La correspondance est volontairement plafonnée et jamais présentée
    // comme une probabilité de réussite. MODIFIER ICI : plage 40 → 96.
    const match = Math.round(40 + (totals[id] / max) * 56)
    const uniqueReasons = [...new Set(reasons[id])]
    return {
      id,
      sigle: id.toUpperCase(),
      nom: SERIES_LABELS[id],
      score: match,
      reasons:
        uniqueReasons.length > 0
          ? uniqueReasons.slice(0, 3)
          : ['tes réponses ne pointent pas encore vers une dominante forte : explore les fiches pour préciser ton choix'],
    }
  }).sort((a, b) => b.score - a.score)
}

// Pistes d’études / formations pour NS4 et après.
// Chaque piste renvoie vers des mots-clés du répertoire.
const STUDY_TRACKS = [
  {
    id: 'sante',
    title: 'Santé, soin et sciences du vivant',
    copy: 'Universités, écoles d’infirmières et ressources scientifiques. Les concours et prérequis doivent être vérifiés.',
    interests: ['sante'],
    subjects: ['sciences'],
    keywords: ['santé', 'infirm', 'médecine', 'biologie'],
    categories: ['universites'],
    reason: 'tu t’intéresses à la santé et aux sciences du vivant',
  },
  {
    id: 'numerique',
    title: 'Numérique, data et informatique',
    copy: 'Formations en ligne, écoles techniques et universités tournées vers la technologie.',
    interests: ['technologie'],
    subjects: ['informatique', 'maths'],
    keywords: ['informatique', 'technologie', 'python', 'data', 'web'],
    categories: ['en-ligne', 'universites'],
    reason: 'tu aimes la logique, le numérique et les outils technologiques',
  },
  {
    id: 'gestion',
    title: 'Gestion, commerce et entrepreneuriat',
    copy: 'Formations en gestion, marketing, comptabilité ou création d’activité.',
    interests: ['commerce'],
    subjects: ['economie'],
    keywords: ['gestion', 'commerce', 'entrepreneur', 'marketing', 'comptab'],
    categories: ['universites', 'en-ligne', 'technique'],
    reason: 'le commerce, la gestion ou l’entrepreneuriat t’attirent',
  },
  {
    id: 'education',
    title: 'Éducation, langues et communication',
    copy: 'Langues, enseignement, communication et métiers du lien avec les autres.',
    interests: ['education', 'communication'],
    subjects: ['francais', 'langues'],
    keywords: ['langue', 'anglais', 'français', 'communication', 'enseign', 'journal'],
    categories: ['langues', 'universites', 'en-ligne'],
    reason: 'tu t’intéresses aux langues, à l’éducation ou à la communication',
  },
  {
    id: 'terrain',
    title: 'Technique, agriculture et environnement',
    copy: 'Formations professionnelles, agriculture, environnement et métiers de terrain.',
    interests: ['environnement', 'batiment'],
    subjects: ['sciences'],
    keywords: ['technique', 'formation professionnelle', 'agric', 'environnement', 'bâtiment'],
    categories: ['technique', 'universites'],
    reason: 'les métiers concrets, l’environnement ou le travail de terrain te motivent',
  },
  {
    id: 'sciences-sociales',
    title: 'Droit, société et administration',
    copy: 'Universités, sciences sociales, droit, administration et politiques publiques.',
    interests: ['droit'],
    subjects: ['histoire', 'economie'],
    keywords: ['droit', 'diplomatie', 'administration', 'société'],
    categories: ['universites', 'emploi'],
    reason: 'les questions de droit, de société et d’organisation te motivent',
  },
  {
    id: 'financement',
    title: 'Bourses et financement des études',
    copy: 'Commencer par vérifier les possibilités de financement avant de choisir une formation.',
    interests: [],
    subjects: [],
    keywords: ['bourse', 'financement'],
    categories: ['bourses'],
    goal: ['universite', 'formation-courte'],
    reason: 'tu cherches une formation et il est utile de vérifier les aides possibles',
  },
]

/**
 * Propose plusieurs pistes d’études à partir du répertoire.
 * @param {object} answers
 * @param {Array} resources — ressources fusionnées (origine + ajouts locaux)
 */
export function scoreStudyTracks(answers = {}, resources = []) {
  const shuffled = STUDY_TRACKS.map((track) => {
    let points = 0
    ;(answers.interests || []).forEach((interest) => {
      if (track.interests.includes(interest)) points += 3
    })
    ;(answers.subjects || []).forEach((subject) => {
      if (track.subjects.includes(subject)) points += 2
    })
    if (answers.goal && track.goal?.includes(answers.goal)) points += 2
    if (points === 0) points = 0.4 // Une piste de secours reste proposée, sans la présenter comme un verdict.
    return { ...track, points }
  })

  return shuffled
    .sort((a, b) => b.points - a.points)
    .slice(0, 3)
    .map((track) => {
      const words = track.keywords.map((keyword) => keyword.toLowerCase())
      const related = resources
        .filter((resource) => {
          const haystack = `${resource.title} ${resource.summary} ${resource.subcategory} ${(resource.tags || []).join(' ')}`.toLowerCase()
          return (
            track.categories.includes(resource.category) &&
            words.some((keyword) => haystack.includes(keyword))
          )
        })
        .slice(0, 3)
      const fallback = resources.filter((resource) => track.categories.includes(resource.category)).slice(0, 3)
      return {
        ...track,
        resources: related.length > 0 ? related : fallback,
        reasons: [track.reason],
      }
    })
}

export function isSeriesLevel(level) {
  return ['ns1', 'ns2', 'ns3'].includes(level)
}

export function constraintReasons(answers = {}) {
  return (answers.constraints || [])
    .filter((constraint) => constraint !== 'aucune')
    .map((constraint) => CONSTRAINT_REASONS[constraint])
    .filter(Boolean)
}

/* ==========================================================================
   PARCOURS FUTUR — suggestions à partir du profil de l’élève
   MODIFIER ICI : ajoutez des mots-clés, des catégories ou des séries.
   Aucune invention de lieu : le champ `departements` d’une ressource n’est
   utilisé que s’il a été rempli explicitement dans les données.
   ========================================================================== */

export const PROFILE_LEVELS = [
  { id: 'ns1', label: 'NS1' },
  { id: 'ns2', label: 'NS2' },
  { id: 'ns3', label: 'NS3' },
  { id: 'ns4', label: 'NS4' },
  { id: 'bachelier', label: 'Bachelier / Bac obtenu' },
  { id: 'autre', label: 'Autre' },
]

export const PROFILE_DEPARTMENTS = [
  { id: 'ouest', label: 'Ouest' },
  { id: 'nord', label: 'Nord' },
  { id: 'nord-est', label: 'Nord-Est' },
  { id: 'nord-ouest', label: 'Nord-Ouest' },
  { id: 'artibonite', label: 'Artibonite' },
  { id: 'centre', label: 'Centre' },
  { id: 'sud', label: 'Sud' },
  { id: 'sud-est', label: 'Sud-Est' },
  { id: 'grand-anse', label: "Grand'Anse" },
  { id: 'nippes', label: 'Nippes' },
  { id: 'deplacement', label: 'Je peux me déplacer' },
  { id: 'en-ligne', label: 'Surtout en ligne' },
]

export const PROFILE_INTERESTS = [
  { id: 'sante', label: 'Santé et sciences infirmières', categories: ['universites', 'bourses'], keywords: ['santé', 'infirm', 'médecine', 'biologie', 'chimie', 'mspp', 'pharmac', 'laboratoire'] },
  { id: 'informatique', label: 'Informatique et numérique', categories: ['en-ligne', 'universites', 'technique'], keywords: ['informatique', 'numérique', 'programmation', 'web', 'réseau', 'data', 'python', 'esih', 'unitech'] },
  { id: 'droit', label: 'Droit', categories: ['universites'], keywords: ['droit', 'juridique', 'diplomatie', 'sciences politiques', 'avocat'] },
  { id: 'gestion', label: 'Gestion, comptabilité et commerce', categories: ['universites', 'en-ligne', 'technique'], keywords: ['gestion', 'comptab', 'commerce', 'marketing', 'finance', 'administration', 'entrepreneur'] },
  { id: 'education', label: 'Éducation et enseignement', categories: ['universites', 'en-ligne'], keywords: ['éducation', 'enseignement', 'pédagog', 'formation des maîtres', 'infp'] },
  { id: 'agronomie', label: 'Agronomie et environnement', categories: ['universites', 'technique'], keywords: ['agronomie', 'agric', 'environnement', 'rural', 'animal', 'végétal'] },
  { id: 'ingenierie', label: 'Ingénierie et techniques industrielles', categories: ['technique', 'universites'], keywords: ['génie', 'ingénieur', 'électricité', 'mécanique', 'technique', 'industri', 'bâtiment', 'soudure'] },
  { id: 'sciences', label: 'Sciences et mathématiques', categories: ['universites'], keywords: ['sciences', 'mathématiques', 'physique', 'chimie', 'biologie'] },
  { id: 'langues', label: 'Langues, lettres et communication', categories: ['langues', 'universites'], keywords: ['langue', 'anglais', 'français', 'créole', 'communication', 'journal', 'traduction', 'lettres'] },
  { id: 'arts', label: 'Arts et culture', categories: ['langues', 'en-ligne'], keywords: ['art', 'culture', 'création', 'design', 'musique', 'théâtre'] },
  { id: 'entrepreneuriat', label: 'Entrepreneuriat', categories: ['en-ligne', 'universites'], keywords: ['entrepreneur', 'entreprise', 'création d’activité', 'gestion', 'marketing'] },
]

export const PROFILE_GOALS = [
  { id: 'universite', label: 'Poursuivre à l’université', categories: ['universites'] },
  { id: 'formation-courte', label: 'Formation professionnelle courte', categories: ['technique'] },
  { id: 'emploi', label: 'Travailler vite', categories: ['technique', 'emploi'] },
  { id: 'bourse', label: 'Obtenir une bourse', categories: ['bourses'] },
]

export const PROFILE_CONSTRAINTS = [
  { id: 'budget', label: 'Budget limité', keywords: ['gratuit', 'bourse', 'financement', 'aide'] },
  { id: 'soir', label: 'Cours du soir', keywords: ['soir', 'horaire', 'temps partiel'] },
  { id: 'en-ligne', label: 'En ligne', keywords: ['en ligne', 'distance', 'mooc'] },
]

export const SERIES_SUGGESTIONS = {
  sante: { id: 'svt', reason: 'la santé et le vivant sont au cœur de la série SVT' },
  informatique: { id: 'smp', reason: 'les mathématiques et la logique de SMP préparent au numérique' },
  droit: { id: 'ses', reason: 'SES ouvre vers le droit, l’économie et les sciences sociales' },
  gestion: { id: 'ses', reason: 'SES correspond à la gestion, au commerce et à l’économie' },
  education: { id: 'lla', reason: 'LLA prépare aux métiers de l’enseignement et de la communication' },
  agronomie: { id: 'svt', reason: 'SVT est la série la plus proche de l’agronomie et de l’environnement' },
  ingenierie: { id: 'smp', reason: 'SMP est la série scientifique la plus proche de l’ingénierie' },
  sciences: { id: 'smp', reason: 'SMP renforce les mathématiques, la physique et les sciences' },
  langues: { id: 'lla', reason: 'LLA développe les langues, les lettres et la communication' },
  arts: { id: 'lla', reason: 'LLA inclut la création artistique et l’expression' },
  entrepreneuriat: { id: 'ses', reason: 'SES aide à comprendre l’économie et l’entrepreneuriat' },
}

function normalizePlace(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function resourceHaystack(resource) {
  return normalizePlace(
    `${resource.title} ${resource.summary} ${resource.details} ${resource.subcategory} ${(resource.tags || []).join(' ')}`,
  )
}

/* Les anciens profils (questionnaire, onboarding) stockent des libellés
   français. On les convertit vers les identifiants du parcours futur. */
const LEGACY_INTERESTS = {
  'sciences et santé': 'sante',
  'informatique et technologie': 'informatique',
  'commerce et gestion': 'gestion',
  'langues et communication': 'langues',
  'enseignement et social': 'education',
  'arts et création': 'arts',
  'bâtiment et travaux': 'ingenierie',
  'agriculture et environnement': 'agronomie',
}

const LEGACY_GOALS = {
  'continuer à l’université': 'universite',
  'continuer a l’universite': 'universite',
  'une formation courte et pratique': 'formation-courte',
  'entrer rapidement dans le monde du travail': 'emploi',
  'créer mon activité': 'emploi',
}

const LEGACY_CONSTRAINTS = {
  'budget limité': 'budget',
  'cours du soir ou horaires souples': 'soir',
  'besoin de travailler en parallèle': 'soir',
}

function normalizeProfileList(values, allowed, legacy) {
  return [...new Set(
    (values || [])
      .map((value) => {
        if (allowed.some((item) => item.id === value)) return value
        return legacy[normalizePlace(value)] || null
      })
      .filter(Boolean),
  )]
}

export function normalizeProfileIds(profile = {}) {
  return {
    interests: normalizeProfileList(profile.interests, PROFILE_INTERESTS, LEGACY_INTERESTS),
    goals: normalizeProfileList(profile.goals, PROFILE_GOALS, LEGACY_GOALS),
    constraints: normalizeProfileList(profile.constraints, PROFILE_CONSTRAINTS, LEGACY_CONSTRAINTS),
  }
}

function departmentLabel(profileDepartment) {
  return PROFILE_DEPARTMENTS.find((item) => item.id === profileDepartment)?.label || ''
}

/**
 * Construit les pistes (universités, CFP, bourses, cours en ligne).
 * @param {object} profile { level, department, commune, interests, goals, constraints }
 * @param {Array} resources catalogue autorisé
 * @param {Array} series séries disponibles
 */
export function suggestPistes(profile = {}, resources = [], series = []) {
  const interestIds = normalizeProfileList(profile.interests, PROFILE_INTERESTS, LEGACY_INTERESTS)
  const goalIds = normalizeProfileList(profile.goals, PROFILE_GOALS, LEGACY_GOALS)
  const constraintIds = normalizeProfileList(profile.constraints, PROFILE_CONSTRAINTS, LEGACY_CONSTRAINTS)
  const interests = PROFILE_INTERESTS.filter((item) => interestIds.includes(item.id))
  const goals = PROFILE_GOALS.filter((item) => goalIds.includes(item.id))
  const constraints = PROFILE_CONSTRAINTS.filter((item) => constraintIds.includes(item.id))
  const profileDepartment = PROFILE_DEPARTMENTS.some((item) => item.id === profile.department)
    ? profile.department
    : ''
  const deptLabel = departmentLabel(profileDepartment)
  const hasProfile = Boolean((profile.interests || []).length || profile.department || profile.level)

  const candidates = resources.map((resource) => {
    const haystack = resourceHaystack(resource)
    const reasons = []
    let score = 0

    for (const interest of interests) {
      let matched = false
      if (interest.categories.includes(resource.category)) {
        score += 3
        matched = true
      }
      if (interest.keywords.some((keyword) => haystack.includes(normalizePlace(keyword)))) {
        score += 2
        matched = true
      }
      if (matched) reasons.push(`Tu aimes ${interest.label.toLowerCase()}`)
    }

    for (const goal of goals) {
      if (goal.categories.includes(resource.category)) {
        score += 2
        reasons.push(`Correspond à ton objectif : ${goal.label.toLowerCase()}`)
      }
    }

    for (const constraint of constraints) {
      if (constraint.id === 'en-ligne' && resource.enLigne) {
        score += 2
        reasons.push('Accessible en ligne')
      } else if (constraint.keywords.some((keyword) => haystack.includes(normalizePlace(keyword)))) {
        score += 1
        reasons.push(`Respecte ta contrainte : ${constraint.label.toLowerCase()}`)
      }
    }

    const departments = (resource.departements || []).map(normalizePlace).filter(Boolean)
    const sameDepartment = Boolean(profileDepartment && deptLabel && departments.includes(normalizePlace(deptLabel)))
    const onlineFirst = profileDepartment === 'en-ligne'
    let locationLabel
    let locationKey
    let locationRank
    if (sameDepartment && !onlineFirst) {
      locationLabel = 'Dans ton département'
      locationKey = 'same'
      locationRank = 0
    } else if (resource.enLigne) {
      locationLabel = 'En ligne'
      locationKey = 'online'
      locationRank = onlineFirst ? 0 : 1
    } else if (departments.length > 0) {
      locationLabel = 'Ailleurs en Haïti'
      locationKey = 'other'
      locationRank = 2
    } else {
      locationLabel = 'Lieu non précisé'
      locationKey = 'unknown'
      locationRank = 3
    }

    if (sameDepartment) reasons.push(`Dans ton département (${deptLabel})`)
    else if (resource.enLigne) reasons.push('Accessible en ligne')
    else if (departments.length > 0) reasons.push('Située ailleurs en Haïti')
    else reasons.push('Lieu non précisé dans la fiche')

    return {
      resource,
      score,
      reasons: [...new Set(reasons)].slice(0, 2),
      locationLabel,
      locationKey,
      locationRank,
      sameDepartment,
    }
  })

  const groupIds = ['universites', 'technique', 'bourses', 'en-ligne']
  const groups = groupIds.map((id) => {
    const all = candidates
      .filter((entry) => entry.resource.category === id)
      .sort(
        (a, b) =>
          a.locationRank - b.locationRank ||
          b.score - a.score ||
          a.resource.title.localeCompare(b.resource.title, 'fr'),
      )
    const matched = all.filter((entry) => entry.score > 0)
    // Toujours plusieurs pistes : compléter avec les meilleures fiches du groupe.
    const items = (matched.length >= 2 ? matched : [...matched, ...all.filter((entry) => entry.score === 0)])
    /* MODIFIER ICI : nombre maximum de pistes par groupe (au-delà, le
       bouton « Voir les N autres » les rend accessibles). */
      .slice(0, 20)
      .map((entry) => ({
        ...entry.resource,
        why: entry.reasons.length > 0 ? entry.reasons.slice(0, 2) : ['Piste à explorer avec ton profil'],
        locationLabel: entry.locationLabel,
        locationKey: entry.locationKey,
        locationRank: entry.locationRank,
      }))
    return { id, items, widened: items.length > matched.length }
  })

  // Séries pour les niveaux NS1 à NS3.
  let seriesSuggestions = []
  if (['ns1', 'ns2', 'ns3'].includes(profile.level)) {
    const ids = [...new Set(interests.map((interest) => SERIES_SUGGESTIONS[interest.id]?.id).filter(Boolean))].slice(0, 3)
    seriesSuggestions = ids
      .map((id) => {
        const item = series.find((entry) => entry.id === id || String(entry.sigle).toLowerCase() === id)
        const interest = interests.find((entry) => SERIES_SUGGESTIONS[entry.id]?.id === id)
        return item
          ? {
              id: item.id,
              sigle: item.sigle,
              nom: item.nom,
              reason: SERIES_SUGGESTIONS[interest?.id]?.reason || 'en lien avec tes centres d’intérêt',
            }
          : null
      })
      .filter(Boolean)
  }

  return { groups, series: seriesSuggestions, hasProfile, deptLabel: deptLabel || 'non précisé' }
}

export default {
  scoreSeries,
  scoreStudyTracks,
  isSeriesLevel,
  constraintReasons,
  suggestPistes,
  PROFILE_LEVELS,
  PROFILE_DEPARTMENTS,
  PROFILE_INTERESTS,
  PROFILE_GOALS,
  PROFILE_CONSTRAINTS,
}
