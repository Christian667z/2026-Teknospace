const KEY_FAVORITES = 'teknospace.edumaps.favorites'
const KEY_COMPARE = 'teknospace.edumaps.compare'
const KEY_UNIT = 'teknospace.edumaps.unit'
const KEY_RECENTS = 'teknospace.edumaps.recents'

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* ignore storage quota errors */
  }
}

export const getEduMapsFavorites = () => {
  const list = readJson(KEY_FAVORITES, [])
  return Array.isArray(list) ? list : []
}

export const saveEduMapsFavorites = (ids) => {
  writeJson(KEY_FAVORITES, [...new Set(ids)])
}

export const getEduMapsCompare = () => {
  const list = readJson(KEY_COMPARE, [])
  return Array.isArray(list) ? list.slice(0, 4) : []
}

export const saveEduMapsCompare = (ids) => {
  writeJson(KEY_COMPARE, [...new Set(ids)].slice(0, 4))
}

export const getDistanceUnit = () => {
  const unit = readJson(KEY_UNIT, 'km')
  return unit === 'mi' ? 'mi' : 'km'
}

export const saveDistanceUnit = (unit) => {
  writeJson(KEY_UNIT, unit === 'mi' ? 'mi' : 'km')
}

export const getRecentSearches = () => {
  const list = readJson(KEY_RECENTS, [])
  return Array.isArray(list) ? list.slice(0, 6) : []
}

export const pushRecentSearch = (term) => {
  const clean = String(term || '').trim()
  if (!clean) return getRecentSearches()
  const next = [clean, ...getRecentSearches().filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6)
  writeJson(KEY_RECENTS, next)
  return next
}
