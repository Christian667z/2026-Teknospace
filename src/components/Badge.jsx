/* Petites étiquettes de statut. Les couleurs viennent du design system centralisé (variables.css). */
import { CheckCircle2, Clock3, Info, Megaphone, ShieldCheck, Sparkles } from 'lucide-react'

const TONES = {
  primary: 'bg-primary-soft text-primary border-primary-muted',
  accent: 'bg-accent-soft text-[var(--color-warning)] border-transparent',
  success: 'bg-success-soft text-success border-transparent',
  warning: 'bg-warning-soft text-[var(--color-warning)] border-[var(--color-warning)]',
  danger: 'bg-danger-soft text-danger border-transparent',
  neutral: 'bg-surface-2 text-muted border-line',
  tech: 'bg-[var(--serie-tech-soft)] text-[var(--serie-tech)] border-transparent',
}

const ICONS = {
  verified: ShieldCheck,
  announced: Megaphone,
  demo: Sparkles,
  soon: Clock3,
  info: Info,
  success: CheckCircle2,
}

export default function Badge({ children, tone = 'neutral', icon, className = '' }) {
  const Icon = typeof icon === 'string' ? ICONS[icon] : icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-xs font-semibold leading-none ${TONES[tone] || TONES.neutral} ${className}`}
    >
      {Icon && <Icon size={12} strokeWidth={2.4} aria-hidden="true" />}
      {children}
    </span>
  )
}
