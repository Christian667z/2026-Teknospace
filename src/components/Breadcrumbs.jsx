/* ==========================================================================
   Breadcrumbs.jsx — FIL D'ARIANE UNIFIÉ POUR LES PAGES INTÉRIEURES
   ========================================================================== */
import { Fragment } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronRight, Home } from 'lucide-react'

const ROUTE_LABELS = {
  'tableau-de-bord': 'Tableau de bord',
  'avant-de-commencer': 'Avant de commencer',
  'mon-parcours': 'Mon parcours',
  'mes-pistes': 'Mes pistes',
  'mes-documents': 'Mes documents',
  ressources: 'Ressources',
  edumaps: 'EduMaps Haïti',
  carte: 'EduMaps Haïti',
  evaluation: 'Questionnaire',
  progression: 'Progression',
  assistant: 'Assistant IA',
  chat: 'Assistant Edupath AI',
  profil: 'Profil',
  aide: 'Aide',
  confidentialite: 'Confidentialité',
  filieres: 'Filières',
  choisir: 'Choisir sa série',
  technologiques: 'Séries technologiques',
  pedagogique: 'Filière pédagogique',
  comparateur: 'Comparateur',
  guide: 'Guide pratique',
  resume: 'Résumé',
  'ancien-nouveau': 'Ancien & Nouveau système',
  sources: 'Sources officielles',
  series: 'Séries',
  admin: 'Administration',
}

export default function Breadcrumbs({ items = null, className = '' }) {
  const { pathname } = useLocation()

  const resolved =
    items ||
    (() => {
      const segments = pathname.split('/').filter(Boolean)
      if (segments.length === 0) return []
      const trail = [{ label: 'Accueil', to: '/' }]
      let acc = ''
      segments.forEach((seg, index) => {
        acc += `/${seg}`
        const isLast = index === segments.length - 1
        const label = ROUTE_LABELS[seg] || decodeURIComponent(seg).toUpperCase()
        trail.push({ label, to: isLast ? null : acc })
      })
      return trail
    })()

  if (!resolved || resolved.length <= 1) return null

  return (
    <nav aria-label="Fil d'Ariane" className={`mb-3 flex flex-wrap items-center gap-1 text-xs text-muted ${className}`}>
      {resolved.map((item, idx) => {
        const isLast = idx === resolved.length - 1
        return (
          <Fragment key={`${item.label}-${idx}`}>
            {idx > 0 && <ChevronRight size={13} className="shrink-0 opacity-60" aria-hidden="true" />}
            {item.to && !isLast ? (
              <Link
                to={item.to}
                className="inline-flex items-center gap-1 rounded-md px-1 py-0.5 font-medium transition-colors hover:text-primary"
              >
                {idx === 0 && <Home size={12} aria-hidden="true" />}
                <span>{item.label}</span>
              </Link>
            ) : (
              <span className="truncate px-1 font-semibold text-text-soft" aria-current="page">
                {item.label}
              </span>
            )}
          </Fragment>
        )
      })}
    </nav>
  )
}
