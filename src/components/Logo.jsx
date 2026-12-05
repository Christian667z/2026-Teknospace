/* Logo TeknoSpace — formes SVG originales, sans image téléchargée.
   MODIFIER ICI : remplacez les formes si vous changez d’identité visuelle. */
import { Link } from 'react-router-dom'
import { fr } from '../i18n/fr'

export default function Logo({ compact = false, link = true, showBadge = true, inverted = false, className = '', label = fr.app.shortName }) {
  const content = (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="relative inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-[14px] bg-primary-gradient shadow-glow">
        <svg viewBox="0 0 48 48" className="h-8 w-8" aria-hidden="true">
          <circle cx="15" cy="16" r="5" fill="var(--color-accent)" />
          <path
            d="M8 34c8-17 16-20 32-21-2.5 15-12.5 27-32 21Z"
            fill="var(--color-on-primary)"
            opacity="0.95"
          />
          <path
            d="M11 36c4-9 12-16 24-20"
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="flex items-baseline gap-1.5">
          <span className={`font-title text-lg font-bold tracking-tight ${inverted ? '!text-white' : 'text-text'}`}>
            {label}
          </span>
          {showBadge && (
            <span className="rounded-md bg-accent px-1.5 py-0.5 font-title text-xs font-bold uppercase tracking-wider text-[var(--color-on-accent)]">
              {fr.app.badge}
            </span>
          )}
        </span>
      )}
    </span>
  )

  if (!link) return content
  return (
    <Link to="/" className="rounded-xl" title={fr.nav.home}>
      {content}
    </Link>
  )
}
