/* Fenêtre modale accessible : fermeture par Échap, clic sur le fond et bouton.
   MODIFIER ICI : largeur maximale selon la taille demandée. */
import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { fr } from '../i18n/fr'

const SIZES = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
  full: 'max-w-[96vw]',
}

export default function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  const panelRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => panelRef.current?.focus(), 20)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button
        type="button"
        className="animate-fade-in absolute inset-0 bg-[var(--color-overlay)] backdrop-blur-[2px]"
        aria-label={fr.components.closeModal}
        onClick={onClose}
        tabIndex={-1}
      />
      <section
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
        aria-describedby={description ? 'modal-description' : undefined}
        className={`animate-fade-up relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[22px] border border-line bg-surface shadow-lift sm:rounded-card ${SIZES[size] || SIZES.md}`}
      >
        <div className="flex shrink-0 items-start justify-between gap-[12px] border-b border-line px-[16px] py-[14px] md:px-[24px] md:py-[16px]">
          <div className="min-w-0">
            {title && (
              <h2 id="modal-title" className="font-title text-lg font-semibold leading-snug text-text sm:text-xl">
                {title}
              </h2>
            )}
            {description && (
              <p id="modal-description" className="mt-1 text-sm text-muted">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost btn-sm !h-11 !min-h-[44px] !w-11 shrink-0 !p-0"
            aria-label={fr.components.closeModal}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-[16px] py-[16px] md:px-[24px] md:py-[20px]">{children}</div>
        {footer && (
          <div className="flex shrink-0 flex-wrap justify-end gap-[8px] border-t border-line bg-surface-2 px-[16px] py-[12px] pb-[max(12px,env(safe-area-inset-bottom))] md:px-[24px]">
            {footer}
          </div>
        )}
      </section>
    </div>
  )
}
