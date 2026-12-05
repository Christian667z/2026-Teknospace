/* Ce fichier contient uniquement les filtres d’affichage côté navigateur.
   Il ne contient AUCUNE donnée de catalogue : les ressources viennent de l’API
   et l’autorisation est décidée par le serveur. */

export function normalizeText(value = '') {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

const SEARCH_INDEX_CACHE = typeof WeakMap !== 'undefined' ? new WeakMap() : null

export function createSearchIndex(resource) {
  if (resource && typeof resource === 'object' && SEARCH_INDEX_CACHE?.has(resource)) {
    return SEARCH_INDEX_CACHE.get(resource)
  }
  const index = normalizeText(
    [
      resource.title,
      resource.category,
      resource.subcategory,
      resource.summary,
      resource.details,
      resource.source,
      ...(resource.tags || []),
    ].join(' '),
  )
  if (resource && typeof resource === 'object' && SEARCH_INDEX_CACHE) {
    SEARCH_INDEX_CACHE.set(resource, index)
  }
  return index
}

export function getSeriesById(seriesList = [], id) {
  return seriesList.find((series) => series.id === id) || null
}

export function getResourceById(resources = [], id) {
  return resources.find((resource) => resource.id === id) || null
}

export function categoryLabel(categoryId, categories = []) {
  return categories.find((category) => category.id === categoryId)?.label || categoryId || 'Autre'
}

export function collectTags(resources = []) {
  return [...new Set(resources.flatMap((resource) => resource.tags || []))].sort((a, b) => a.localeCompare(b, 'fr'))
}

export function filterResources(
  resources = [],
  { query = '', category = 'all', tags = [], sort = 'pertinence' } = {},
) {
  const normalizedQuery = normalizeText(query)
  const queryTokens = normalizedQuery.split(/\s+/).filter(Boolean)

  let results = resources.filter((resource) => {
    if (category !== 'all' && resource.category !== category) return false
    if (tags.length > 0 && !tags.every((tag) => (resource.tags || []).includes(tag))) return false
    if (queryTokens.length > 0) {
      const index = createSearchIndex(resource)
      if (!queryTokens.every((token) => index.includes(token))) return false
    }
    return true
  })

  if (sort === 'alpha') {
    results = [...results].sort((a, b) => a.title.localeCompare(b.title, 'fr'))
  } else if (sort === 'recent') {
    results = [...results].sort((a, b) => String(b.verifiedAt).localeCompare(String(a.verifiedAt)))
  } else if (sort === 'category') {
    results = [...results].sort(
      (a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title, 'fr'),
    )
  } else if (normalizedQuery) {
    results = [...results].sort((a, b) => {
      const aTitle = normalizeText(a.title).includes(normalizedQuery) ? 0 : 1
      const bTitle = normalizeText(b.title).includes(normalizedQuery) ? 0 : 1
      return aTitle - bTitle
    })
  }

  return results
}

const FR_DATE_FORMATTER =
  typeof Intl !== 'undefined'
    ? new Intl.DateTimeFormat('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null

export function toDateLabel(value) {
  if (!value) return ''
  try {
    // Une date « 2026-11-08 » est civile, pas un instant UTC.
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(String(value))
      ? new Date(`${value}T12:00:00`)
      : new Date(value)
    return FR_DATE_FORMATTER ? FR_DATE_FORMATTER.format(normalized) : String(value)
  } catch {
    return value
  }
}

const SERIES_DOMAIN_KEYWORDS = {
  svt: ['sante', 'biologie', 'medecine', 'infirm', 'agronomie', 'environnement', 'chimie', 'sciences', 'laboratoire', 'pharmac'],
  smp: ['mathematiques', 'physique', 'informatique', 'ingenierie', 'genie', 'technologie', 'numerique', 'batiment', 'programmation', 'web', 'data'],
  ses: ['economie', 'gestion', 'droit', 'commerce', 'comptabilite', 'administration', 'sciences politiques', 'entrepreneur', 'finance', 'marketing'],
  lla: ['langues', 'lettres', 'arts', 'francais', 'anglais', 'creole', 'communication', 'journalisme', 'education', 'enseignement', 'culture'],
  sti: ['genie', 'ingenierie', 'electricite', 'mecanique', 'informatique', 'technique', 'industrie', 'batiment', 'electronique'],
  stt: ['commerce', 'gestion', 'comptabilite', 'tourisme', 'hotellerie', 'secretariat', 'administration', 'marketing'],
  stms: ['sante', 'social', 'infirm', 'paramedical', 'laboratoire', 'hygiene', 'soin'],
  stdr: ['agronomie', 'agriculture', 'environnement', 'rural', 'foresterie', 'elevage'],
  si: ['informatique', 'numerique', 'programmation', 'reseau', 'web', 'data', 'python', 'cybersecurite', 'logiciel'],
  pedagogique: ['education', 'enseignement', 'pedagogie', 'formation des maitres', 'ecole', 'didactique'],
}

const SERIES_CATEGORY_BOOST = {
  svt: ['universites', 'bourses'],
  smp: ['universites', 'en-ligne', 'technique'],
  ses: ['universites', 'en-ligne', 'emploi'],
  lla: ['langues', 'universites', 'en-ligne'],
  sti: ['technique', 'universites', 'en-ligne'],
  stt: ['technique', 'universites', 'emploi'],
  stms: ['universites', 'technique', 'bourses'],
  stdr: ['technique', 'universites'],
  si: ['en-ligne', 'technique', 'universites'],
  pedagogique: ['universites', 'en-ligne'],
}

export function findRelatedResourcesForSeries(serie, resources = [], limit = 6) {
  if (!serie || !Array.isArray(resources) || resources.length === 0) return []
  const key = normalizeText(serie.id || serie.sigle || '')
  const domainKeywords = SERIES_DOMAIN_KEYWORDS[key] || []
  const textTokens = normalizeText(
    [
      serie.nom,
      serie.phrase,
      ...(serie.matieres_dominantes || []),
      ...(serie.debouches || []),
      ...(serie.competences || []),
    ].join(' '),
  )
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 4)

  const keywords = [...new Set([...domainKeywords, ...textTokens])]
  const boostedCategories = SERIES_CATEGORY_BOOST[key] || ['universites', 'en-ligne']

  const scored = resources
    .map((resource) => {
      const index = createSearchIndex(resource)
      let score = 0
      if (boostedCategories.includes(resource.category)) score += 2
      for (const kw of domainKeywords) {
        if (index.includes(kw)) score += 4
      }
      for (const kw of keywords) {
        if (!domainKeywords.includes(kw) && index.includes(kw)) score += 1
      }
      return { resource, score }
    })
    .filter((entry) => entry.score > 2)
    .sort(
      (a, b) =>
        b.score - a.score ||
        String(a.resource.title || '').localeCompare(String(b.resource.title || ''), 'fr'),
    )
    .slice(0, limit)
    .map((entry) => entry.resource)

  if (scored.length > 0) return scored
  return resources.filter((resource) => boostedCategories.includes(resource.category)).slice(0, Math.min(limit, 3))
}

export default {
  normalizeText,
  createSearchIndex,
  getSeriesById,
  getResourceById,
  categoryLabel,
  collectTags,
  filterResources,
  findRelatedResourcesForSeries,
  toDateLabel,
}
