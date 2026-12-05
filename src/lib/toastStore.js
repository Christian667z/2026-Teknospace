/* Store externe léger pour les notifications toast afin d'éviter
   de re-rendre toute l'application via AppContext à chaque notification. */

let toasts = []
const listeners = new Set()

function notify() {
  for (const listener of listeners) {
    try {
      listener(toasts)
    } catch {
      /* ignore */
    }
  }
}

export function getToasts() {
  return toasts
}

export function subscribeToasts(listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function dismissToast(id) {
  const next = toasts.filter((toast) => toast.id !== id)
  if (next.length === toasts.length) return
  toasts = next
  notify()
}

export function addToast(message, tone = 'success') {
  const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  toasts = [...toasts, { id, message, tone }]
  notify()
  if (typeof window !== 'undefined') {
    window.setTimeout(() => dismissToast(id), 3800)
  }
  return id
}
