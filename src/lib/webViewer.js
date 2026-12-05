/* Store léger pour la visionneuse web intégrée à TeknoSpace.
   Permet à TS-Agent 01 (via ActionDispatcher) et aux composants UI d'ouvrir une page web externe dans le site. */

let state = {
  open: false,
  url: '',
  title: '',
}

const listeners = new Set()

function notify() {
  for (const listener of listeners) {
    try {
      listener(state)
    } catch {
      /* ignore */
    }
  }
}

export function isSafeHttpUrl(rawUrl) {
  const value = String(rawUrl || '').trim()
  if (!value || value.length > 500 || /\s/.test(value)) return false
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function getWebViewerState() {
  return state
}

export function openInAppWebPage(input) {
  const rawUrl = typeof input === 'string' ? input : input?.url
  const title = typeof input === 'string' ? '' : String(input?.title || '').trim()
  if (!isSafeHttpUrl(rawUrl)) return false
  state = {
    open: true,
    url: String(rawUrl).trim(),
    title: title || new URL(String(rawUrl).trim()).hostname,
  }
  notify()
  return true
}

export function closeInAppWebPage() {
  if (!state.open) return
  state = { open: false, url: '', title: '' }
  notify()
}

export function subscribeWebViewer(listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
