/* Bandeau d’information permanent. Utilisé pour les avertissements de vérification. */
import { AlertTriangle, Info } from 'lucide-react'

export default function DisclaimerBanner({ children, tone = 'info', icon, className = '' }) {
  const isWarning = tone === 'warning'
  const Icon = icon || (isWarning ? AlertTriangle : Info)
  return (
    <div
      className={`flex items-start gap-3 rounded-soft border px-4 py-3 text-sm leading-relaxed ${
        isWarning
          ? 'border-[var(--color-warning)] bg-warning-soft text-[var(--color-warning)]'
          : 'border-[var(--color-primary-muted)] bg-primary-soft text-text-soft'
      } ${className}`}
      role="note"
    >
      <Icon size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}
