/* Lecture du flux SSE en mode serveur ; si le serveur est hors ligne ou sans clé IA,
   bascule automatiquement sur l’assistant local de démonstration. */
import { DEMO_MODE, getCsrfToken, setCsrfToken } from './api.js'
import { demoStreamChat } from './demoChat.js'

async function ensureToken() {
  const existing = getCsrfToken()
  if (existing) return existing
  try {
    const response = await fetch('/api/auth/me', { credentials: 'include' })
    if (!response.ok) return null
    const data = await response.json().catch(() => ({}))
    if (data?.csrfToken) {
      setCsrfToken(data.csrfToken)
      return data.csrfToken
    }
  } catch {
    /* ignore */
  }
  return null
}

export async function streamChat(message, callbacks = {}, signal, options = {}) {
  if (DEMO_MODE) {
    return demoStreamChat(message, callbacks, signal)
  }

  const token = await ensureToken()
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['x-csrf-token'] = token

  const sanitizedHistory = Array.isArray(options?.history)
    ? options.history
        .filter((entry) => entry && ['user', 'assistant', 'model'].includes(entry.role) && String(entry.content || '').trim())
        .slice(-8)
        .map((entry) => ({
          role: entry.role === 'user' ? 'user' : 'assistant',
          content: String(entry.content).slice(0, 800),
        }))
    : []

  const requestBody = {
    message,
    stream: true,
    ...(sanitizedHistory.length > 0 ? { history: sanitizedHistory } : {}),
    ...(options?.profile ? { profile: options.profile } : {}),
    ...(options?.langue ? { langue: options.langue } : {}),
    ...(options?.role ? { role: options.role } : {}),
    ...(options?.model ? { model: options.model } : {}),
  }

  let response
  try {
    response = await fetch('/api/chat', {
      method: 'POST',
      credentials: 'include',
      signal,
      headers,
      body: JSON.stringify(requestBody),
    })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    return demoStreamChat(message, callbacks, signal, { skipRemote: true })
  }

  if (!response.ok) {
    if (response.status === 502 || response.status === 503 || response.status === 504 || response.status === 404) {
      return demoStreamChat(message, callbacks, signal, { skipRemote: true })
    }
    let data
    try {
      data = await response.json()
    } catch {
      data = {}
    }
    const error = new Error(data.error || 'L’assistant est momentanément indisponible.')
    error.status = response.status
    error.code = data.code
    throw error
  }

  if (!response.body) {
    return demoStreamChat(message, callbacks, signal, { skipRemote: true })
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let latestSources = []

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const blocks = buffer.split('\n\n')
    buffer = blocks.pop() || ''
    for (const block of blocks) {
      let event = 'message'
      const dataLines = []
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim()
        else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim())
      }
      const rawData = dataLines.join('\n')
      if (!rawData) continue
      let payload
      try {
        payload = JSON.parse(rawData)
      } catch {
        continue
      }
      if (event === 'status') callbacks.onStatus?.(payload)
      if (event === 'delta') callbacks.onDelta?.(payload.text || '')
      if (event === 'meta') callbacks.onMeta?.(payload)
      if (event === 'sources') {
        latestSources = Array.isArray(payload.sources) ? payload.sources : []
        callbacks.onSources?.(latestSources)
      }
      if (event === 'done') {
        callbacks.onDone?.({ ...payload, sources: payload.sources ?? latestSources })
      }
      if (event === 'error') {
        callbacks.onError?.(new Error(payload.message || 'Erreur de l’assistant.'))
      }
    }
  }
}

export default streamChat
