/* Widget de chat flottant, en bas à droite.
   Masqué sur la page /chat (le chat y est déjà en plein écran).
   Accessibilité : bouton avec aria-expanded, panneau role="dialog",
   fermeture par Échap, focus rendu au bouton à la fermeture. */
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Loader2, MessageCircle, X } from 'lucide-react'
import { fr } from '../i18n/fr'

const ChatPanel = lazy(() => import('./chat/ChatPanel'))

const HIDDEN_PATHS = ['/chat', '/assistant']

export default function ChatWidget() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const buttonRef = useRef(null)
  const panelRef = useRef(null)

  const hidden = HIDDEN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))

  // Fermeture par Échap, et focus géré à l'ouverture/fermeture.
  useEffect(() => {
    if (!open) return undefined
    panelRef.current?.focus()
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // Ferme le widget quand on change de page.
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  if (hidden) return null

  return (
    <>
      {open && (
        <div
          ref={panelRef}
          id="teknospace-chat-widget"
          role="dialog"
          aria-modal="false"
          aria-label={fr.chatAgent.name}
          tabIndex={-1}
          className="animate-fade-up fixed inset-x-[10px] bottom-[calc(5.2rem+env(safe-area-inset-bottom))] z-50 flex h-[min(72dvh,calc(100dvh-var(--topbar-height)-5.5rem-env(safe-area-inset-bottom)),590px)] flex-col overflow-hidden rounded-card border border-line bg-surface shadow-lift outline-none sm:inset-x-auto sm:right-[16px] sm:w-[min(92vw,395px)] lg:bottom-24 lg:right-[20px]"
        >
          <Suspense
            fallback={
              <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-sm text-muted">
                <Loader2 size={22} className="animate-spin text-primary" aria-hidden="true" />
                <span>{fr.common.loading}</span>
              </div>
            }
          >
            <ChatPanel variant="widget" onClose={() => { setOpen(false); buttonRef.current?.focus() }} />
          </Suspense>
        </div>
      )}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="teknospace-chat-widget"
        aria-label={open ? fr.chatAgent.close : fr.chatAgent.open}
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-[12px] z-50 flex h-[52px] w-[52px] items-center justify-center rounded-2xl bg-primary text-on-primary shadow-glow transition-transform duration-200 hover:scale-105 hover:bg-primary-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:bottom-6 lg:right-[20px]"
      >
        <span aria-hidden="true" className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs font-extrabold text-on-accent shadow-sm">
          IA
        </span>
        {open ? <X size={21} aria-hidden="true" /> : <MessageCircle size={21} aria-hidden="true" />}
      </button>
    </>
  )
}
