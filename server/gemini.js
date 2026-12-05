/* ==========================================================================
   server/gemini.js — client Gemini (@google/genai) partagé côté serveur.
   --------------------------------------------------------------------------
   • La clé API provient uniquement de process.env.GEMINI_API_KEY.
   • L'en-tête User-Agent 'aistudio-build' est systématiquement transmis.
   • Chargement paresseux du SDK @google/genai pour préserver la RAM au repos.
   ========================================================================== */

export const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen'
export const FAST_GEMINI_MODEL = 'gemini-3.1-flash-lite'

export const FREE_GEMINI_MODELS = new Set([
  DEFAULT_GEMINI_MODEL,
  FAST_GEMINI_MODEL,
])

export const PROHIBITED_GEMINI_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
  'gemini-4-carbon',
  'gemini-4-neon',
  'gemini-4-argon',
  'deep-research-preview-04-2026',
])

/** @returns {string} */
export function getGeminiApiKey() {
  return String(process.env.GEMINI_API_KEY || '').trim()
}

/** @returns {boolean} */
export function isGeminiConfigured() {
  return Boolean(getGeminiApiKey())
}

/** @returns {string} */
export function getGeminiBaseUrl() {
  return String(process.env.GEMINI_BASE_URL || '').replace(/\/+$/, '')
}

/** @returns {boolean} */
export function isGeminiLiveSearchEnabled() {
  return String(process.env.GEMINI_ENABLE_SEARCH || '').toLowerCase() === 'true'
}

/**
 * Résout un nom de modèle Gemini gratuit valide ('gemini-4-hydrogen' ou 'gemini-3.1-flash-lite').
 * Les modèles payants ou obsolètes basculent vers le modèle gratuit par défaut.
 * @param {string} [requestedModel]
 * @returns {string}
 */
export function resolveGeminiModel(requestedModel = '') {
  const reqClean = String(requestedModel || '').trim().toLowerCase()
  if (reqClean === 'fast' || reqClean === 'rapide' || reqClean === 'lite') {
    return FAST_GEMINI_MODEL
  }
  if (FREE_GEMINI_MODELS.has(reqClean) && !PROHIBITED_GEMINI_MODELS.has(reqClean)) {
    return reqClean
  }
  const envClean = String(process.env.GEMINI_MODEL || '').trim().toLowerCase()
  if (FREE_GEMINI_MODELS.has(envClean) && !PROHIBITED_GEMINI_MODELS.has(envClean)) {
    return envClean
  }
  return DEFAULT_GEMINI_MODEL
}

/**
 * Sélectionne le ThinkingLevel compatible avec le modèle Gemini choisi :
 * - gemini-3.1-flash-lite : MINIMAL (latence minimale)
 * - gemini-4-hydrogen : LOW (MINIMAL provoquerait une erreur 400 sur Gemini 4)
 * @param {string} model
 * @param {typeof import('@google/genai').ThinkingLevel} [ThinkingLevel]
 * @returns {import('@google/genai').ThinkingLevel | undefined}
 */
export function resolveThinkingLevel(model, ThinkingLevel) {
  if (!ThinkingLevel) return undefined
  if (model === FAST_GEMINI_MODEL) {
    return ThinkingLevel.MINIMAL ?? ThinkingLevel.LOW
  }
  return ThinkingLevel.LOW
}

/** @type {Promise<typeof import('@google/genai')> | null} */
let sdkPromise = null

/** @returns {Promise<typeof import('@google/genai')>} */
export async function loadGenAiSdk() {
  if (!sdkPromise) {
    sdkPromise = import('@google/genai')
  }
  return sdkPromise
}

/** @returns {Promise<import('@google/genai').GoogleGenAI>} */
export async function createGeminiClient() {
  const { GoogleGenAI } = await loadGenAiSdk()
  const baseUrl = getGeminiBaseUrl()
  /** @type {{ headers: Record<string, string>; baseUrl?: string }} */
  const httpOptions = {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  }
  if (baseUrl) {
    httpOptions.baseUrl = baseUrl
  }
  return new GoogleGenAI({
    apiKey: getGeminiApiKey(),
    httpOptions,
  })
}
