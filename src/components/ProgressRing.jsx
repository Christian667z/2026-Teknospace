/* Anneau de progression en SVG, accessible et sans dépendance.
   MODIFIER ICI : taille, épaisseur et couleur de l’anneau. */
import { fr } from '../i18n/fr'

export default function ProgressRing({
  value = 0,
  size = 120,
  stroke = 10,
  label,
  sublabel,
  showValue = true,
  className = '',
  color = 'var(--color-primary)',
  trackColor = 'var(--color-surface-3)',
  valueClassName = 'text-text',
  sublabelClassName = 'text-muted',
}) {
  const safeValue = Math.max(0, Math.min(100, Math.round(value)))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (safeValue / 100) * circumference
  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      role="img"
      aria-label={`${label || fr.components.progressRing} : ${safeValue}%`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      {showValue && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`font-title text-2xl font-bold leading-none tabular-nums ${valueClassName}`}>
            {safeValue}%
          </span>
          {sublabel && (
            <span className={`mt-1 text-xs font-semibold ${sublabelClassName}`}>
              {sublabel}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
