/* Stockage local de la version démo.
   Toutes les lectures/écritures sont protégées par try/catch : navigation
   privée, quota plein ou localStorage désactivé ne doivent jamais planter. */

const PREFIX = 'teknospace:demo:'

export const DEMO_KEYS = {
  session: `${PREFIX}session`,
  profile: `${PREFIX}profile`,
  saved: `${PREFIX}saved`,
  cited: `${PREFIX}cited`,
  resourceOverlay: `${PREFIX}resource-overlay`,
  seriesOverlay: `${PREFIX}series-overlay`,
  categoryOverlay: `${PREFIX}category-overlay`,
  audit: `${PREFIX}audit`,
  chat: `${PREFIX}chat`,
  feedback: `${PREFIX}feedback`,
  admins: `${PREFIX}admins`,
  documentsConsent: `${PREFIX}documents-consent`,
}

export function readDemo(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function writeDemo(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function removeDemo(key) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    /* stockage indisponible */
  }
}

export function emptyOverlay() {
  return { created: [], updated: {}, deleted: [] }
}

export function readOverlay(key) {
  const overlay = readDemo(key, null)
  if (!overlay || typeof overlay !== 'object') return emptyOverlay()
  return {
    created: Array.isArray(overlay.created) ? overlay.created : [],
    updated: overlay.updated && typeof overlay.updated === 'object' ? overlay.updated : {},
    deleted: Array.isArray(overlay.deleted) ? overlay.deleted : [],
  }
}

/** Réinitialise uniquement les contenus éditoriaux (pas le profil ni les favoris). */
export function resetDemoContent() {
  removeDemo(DEMO_KEYS.resourceOverlay)
  removeDemo(DEMO_KEYS.seriesOverlay)
  removeDemo(DEMO_KEYS.categoryOverlay)
  removeDemo(DEMO_KEYS.audit)
}

/** Efface toutes les données de démonstration de ce navigateur. */
export function resetAllDemo() {
  try {
    Object.values(DEMO_KEYS).forEach((key) => window.localStorage.removeItem(key))
  } catch {
    /* stockage indisponible */
  }
}

export function appendDemoAudit(entry) {
  const audit = readDemo(DEMO_KEYS.audit, [])
  const next = [
    { id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, createdAt: new Date().toISOString(), admin: 'admin_demo', ...entry },
    ...audit,
  ].slice(0, 200)
  writeDemo(DEMO_KEYS.audit, next)
  return next[0]
}
