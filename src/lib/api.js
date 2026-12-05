/* ==========================================================================
   api.js — point d'accès unique aux données.
   --------------------------------------------------------------------------
   Au démarrage, on sonde /api/health :
     • si le backend réel est prêt (base configurée et seedée) → httpApi
       (contenu persistant, admin en base de données) ;
     • sinon → demoApi (mode hors ligne, données embarquées + localStorage).
   Ce basculement est transparent pour les pages : elles appellent toujours
   api.get / api.post / api.put / api.delete.
   ========================================================================== */
import { httpApi, setCsrfToken as setHttpCsrfToken } from './httpApi'

/* Compatibilité : indique si le mode démo forcé est actif via VITE_DEMO_MODE.
   La détection réelle du backend reste pilotée par initApi() / detectBackend(). */
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'

let csrfToken = null
export function setCsrfToken(token) {
  if (token) csrfToken = token
  setHttpCsrfToken(token)
}
export function getCsrfToken() {
  return csrfToken
}

let active = null
let resolvedMode = DEMO_MODE ? 'demo' : 'pending'
let detectionPromise = null
let demoModPromise = null

function loadDemoModule() {
  if (!demoModPromise) {
    demoModPromise = import('./demoApi')
  }
  return demoModPromise
}

export function isDemoMode() {
  return DEMO_MODE || resolvedMode === 'demo'
}

async function detectBackend() {
  if (DEMO_MODE) {
    const mod = await loadDemoModule()
    active = mod.demoApi
    resolvedMode = 'demo'
    return
  }
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = controller ? window.setTimeout(() => controller.abort(), 2500) : null
  try {
    const res = await fetch('/api/health', {
      cache: 'no-store',
      signal: controller?.signal,
    })
    if (res.ok) {
      const health = await res.json().catch(() => ({}))
      if (health && health.ok === true) {
        active = httpApi
        resolvedMode = 'http'
        return
      }
    }
  } catch {
    /* pas de backend ou timeout : on bascule en mode démo */
  } finally {
    if (timer) window.clearTimeout(timer)
  }
  const mod = await loadDemoModule()
  active = mod.demoApi
  resolvedMode = 'demo'
}

/* Démarre la détection une seule fois ; les appels api.* l'attendent sans bloquer le rendu initial. */
export function initApi() {
  if (!detectionPromise) {
    detectionPromise = detectBackend()
  }
  return detectionPromise
}

/* Chaque appel est délégué à l'adaptateur actif (http ou démo). */
export const api = new Proxy(
  {},
  {
    get(_target, method) {
      return async (...args) => {
        await initApi()
        return active[method](...args)
      }
    },
  },
)

export async function demoDownload(path) {
  const mod = await loadDemoModule()
  return mod.demoDownload(path)
}
export default api
