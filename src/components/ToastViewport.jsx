import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { fr } from '../i18n/fr'
import { dismissToast, getToasts, subscribeToasts } from '../lib/toastStore'

export default function ToastViewport() {
  const [toasts, setToasts] = useState(() => getToasts())
  const location = useLocation()

  useEffect(() => subscribeToasts(setToasts), [])

  if (toasts.length === 0) return null

  const p = location.pathname
  const hasMobileBottomNav = !(
    p === '/' ||
    p === '/connexion' ||
    p === '/login' ||
    p === '/bienvenue' ||
    p === '/admin' ||
    p.startsWith('/edumaps') ||
    p.startsWith('/carte') ||
    p === '/chat' ||
    p.startsWith('/chat/')
  )

  return (
    <div
      className={`pointer-events-none fixed inset-x-[12px] z-[90] flex flex-col items-center gap-[8px] lg:inset-x-auto lg:bottom-6 lg:right-6 lg:items-end ${
        hasMobileBottomNav
          ? 'bottom-[calc(var(--mobile-nav-height)+14px+env(safe-area-inset-bottom))]'
          : 'bottom-[calc(14px+env(safe-area-inset-bottom))]'
      }`}
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => {
        const Icon = toast.tone === 'danger' ? AlertTriangle : toast.tone === 'info' ? Info : CheckCircle2
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-fade-up flex w-full max-w-sm items-start gap-2.5 rounded-xl border px-[14px] py-[12px] text-sm shadow-lift ${
              toast.tone === 'danger'
                ? 'border-danger bg-danger-soft text-danger'
                : toast.tone === 'info'
                  ? 'border-primary-muted bg-primary-soft text-text'
                  : 'border-success bg-success-soft text-success'
            }`}
          >
            <Icon size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="inline-flex min-h-[44px] min-w-[44px] -my-2 -mr-2 shrink-0 items-center justify-center rounded-lg opacity-75 transition-opacity hover:opacity-100"
              aria-label={fr.common.close}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
