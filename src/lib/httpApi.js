/* ==========================================================================
   httpApi.js — client HTTP réel vers les fonctions serverless /api/*.
   --------------------------------------------------------------------------
   Dégrade proprement : sur erreur réseau, 404 (route non implémentée) ou
   503 (base non configurée), il retombe sur l'API démo locale (hors ligne).
   C'est le cœur de la résilience : sans réseau ni serveur, le site continue.
   ========================================================================== */
let demoApiPromise = null
async function getDemoApi() {
  if (!demoApiPromise) {
    demoApiPromise = import('./demoApi').then((mod) => mod.demoApi)
  }
  return demoApiPromise
}

const BASE = '/api'
const FALLBACK_STATUSES = new Set([501, 503])
const LOCAL_ONLY_PATTERNS = [
  /^\/auth\/(profile|export|account|register)(?:$|\?)/,
  /^\/resources\/(preview|mine)(?:$|\?)/,
  /^\/resources\/[^/]+\/save(?:$|\?)/,
  /^\/documents(?:\/|$|\?)/,
  /^\/chat\/(history|feedback)(?:$|\?)/,
]

function isLocalOnlyPath(path) {
  const cleanPath = String(path || '')
  return LOCAL_ONLY_PATTERNS.some((pattern) => pattern.test(cleanPath))
}

let csrfToken = null
export function setCsrfToken(token) {
  if (token) csrfToken = token
}
export function getCsrfToken() {
  return csrfToken
}

class ApiError extends Error {
  constructor(message, status, code) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

async function demoCall(method, path, body) {
  const demo = await getDemoApi()
  return demo[String(method).toLowerCase()](path, body)
}

async function request(method, path, body) {
  if (isLocalOnlyPath(path)) {
    return demoCall(method, path, body)
  }

  const headers = {}
  let payload = body
  if (body instanceof FormData) {
    /* multipart : ne pas définir Content-Type (le navigateur l'ajoute). */
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  if (csrfToken && method !== 'GET') headers['x-csrf-token'] = csrfToken

  let res
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: payload, credentials: 'include' })
  } catch {
    return demoCall(method, path, body)
  }

  const data = await res.json().catch(() => ({}))
  if (res.ok) return data
  if (FALLBACK_STATUSES.has(res.status)) return demoCall(method, path, body)
  throw new ApiError(data.error || 'Erreur serveur.', res.status, data.code)
}

async function upload(path, formData) {
  if (isLocalOnlyPath(path)) {
    return demoCall('upload', path, formData)
  }
  let res
  try {
    res = await fetch(`${BASE}${path}`, { method: 'POST', body: formData, credentials: 'include' })
  } catch {
    return demoCall('upload', path, formData)
  }
  if (res.ok) return await res.json().catch(() => ({}))
  if (FALLBACK_STATUSES.has(res.status)) return demoCall('upload', path, formData)
  const data = await res.json().catch(() => ({}))
  throw new ApiError(data.error || 'Envoi impossible.', res.status, data.code)
}

async function download(path) {
  if (isLocalOnlyPath(path)) {
    return demoCall('download', path)
  }
  let res
  try {
    res = await fetch(`${BASE}${path}`, { credentials: 'include' })
  } catch {
    return demoCall('download', path)
  }
  if (res.ok) return await res.blob()
  if (FALLBACK_STATUSES.has(res.status)) return demoCall('download', path)
  throw new ApiError('Téléchargement indisponible.', res.status)
}

export const httpApi = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path, body) => request('DELETE', path, body),
  upload,
  download,
}
