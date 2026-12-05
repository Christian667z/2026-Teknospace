/* Carte d’une ressource du répertoire. Utilisée dans les listes et les blocs
   « ressources liées ». MODIFIER ICI : les boutons affichés sur chaque carte. */
import { memo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Check,
  GraduationCap,
  Languages,
  MonitorPlay,
  ShieldCheck,
  Wrench,
  BadgeDollarSign,
  Sparkles,
} from 'lucide-react'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { categoryLabel, toDateLabel } from '../lib/search'
import { safeHttpUrl } from '../lib/url'
import ExpandableItems from './ExpandableItems'

const CATEGORY_ICONS = {
  universites: GraduationCap,
  technique: Wrench,
  langues: Languages,
  'en-ligne': MonitorPlay,
  bourses: BadgeDollarSign,
  emploi: Briefcase,
}

const CATEGORY_TONES = {
  universites: 'bg-primary-soft text-primary',
  technique: 'bg-[var(--serie-tech-soft)] text-[var(--serie-tech)]',
  langues: 'bg-[var(--serie-lla-soft)] text-[var(--serie-lla)]',
  'en-ligne': 'bg-info-soft text-info',
  bourses: 'bg-accent-soft text-[var(--color-warning)]',
  emploi: 'bg-success-soft text-success',
}

function tagTone(tag) {
  if (/gratuit/i.test(tag)) return 'bg-success-soft text-success border-transparent'
  if (/payant/i.test(tag)) return 'bg-accent-soft text-[var(--color-warning)] border-transparent'
  return ''
}

function ResourceCard({ resource, compact = false, className = '' }) {
  const {
    categories,
    savedResourceIds,
    comparedResourceIds,
    toggleSavedResource,
    toggleComparedResource,
    addToast,
  } = useApp()
  const isSaved = savedResourceIds.includes(resource.id)
  const isCompared = comparedResourceIds.includes(resource.id)
  const Icon = CATEGORY_ICONS[resource.category] || Sparkles

  const handleCompare = () => {
    const allowed = toggleComparedResource(resource.id)
    if (!allowed) addToast(fr.resources.compareMax, 'info')
  }

  return (
    <article className={`card card-hover flex h-full flex-col p-[16px] sm:p-5 ${className}`}>
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${CATEGORY_TONES[resource.category] || 'bg-primary-soft text-primary'}`}>
            <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold uppercase tracking-[0.08em] text-muted">
              {categoryLabel(resource.category, categories)}
            </p>
            {resource.subcategory && <p className="truncate text-xs text-muted">{resource.subcategory}</p>}
          </div>
        </div>
          <button
            type="button"
            onClick={() => toggleSavedResource(resource.id)}
            className={`btn btn-ghost !h-11 !w-11 shrink-0 !p-0 ${isSaved ? '!text-primary' : ''}`}
            aria-label={isSaved ? fr.common.unsave : fr.common.save}
            aria-pressed={isSaved}
            title={isSaved ? fr.common.unsave : fr.common.save}
          >
            {isSaved ? <BookmarkCheck size={18} aria-hidden="true" /> : <Bookmark size={18} aria-hidden="true" />}
          </button>
      </div>

      <div className="mt-4 flex-1">
        <h3 className="font-title text-base font-semibold leading-snug text-text sm:text-lg">
          <Link to={`/ressources/${resource.id}`} className="transition-colors hover:text-primary">
            {resource.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
          {resource.summary || fr.resources.detailNoSummary}
        </p>

        {!compact && (resource.tags || []).length > 0 && (
          <div className="mt-3">
            <ExpandableItems
              items={resource.tags || []}
              className="flex flex-wrap gap-1.5"
              renderItem={(tag) => <span className={`chip !py-1 !text-xs ${tagTone(tag)}`}>{tag}</span>}
            />
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-1.5 border-t border-line pt-3 text-xs text-muted">
        <ShieldCheck size={12} className="text-success" aria-hidden="true" />
        <span>
          {fr.resources.verifiedOn} {toDateLabel(resource.verifiedAt)}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-[8px]">
        <Link to={`/ressources/${resource.id}`} className="btn btn-secondary btn-sm !min-h-[44px]">
          {fr.resources.detail}
        </Link>
        <div className="flex items-center gap-[6px]">
          {safeHttpUrl(resource.url) && (
            <a
              href={safeHttpUrl(resource.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost btn-sm !min-h-[44px] !min-w-[44px] !px-2.5"
              aria-label={`${fr.resources.external} — ${fr.common.external}`}
              title={fr.resources.external}
            >
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            onClick={handleCompare}
            className={`btn btn-sm !min-h-[44px] !min-w-[44px] ${isCompared ? 'border-primary bg-primary-soft text-primary' : 'btn-ghost'} !px-2.5`}
            aria-pressed={isCompared}
            aria-label={isCompared ? `${fr.common.compareRemove} : ${resource.title}` : `${fr.common.compare} : ${resource.title}`}
            title={isCompared ? fr.common.compareRemove : fr.common.compareAdd}
          >
            {isCompared ? <Check size={15} aria-hidden="true" /> : <span className="font-semibold">{fr.common.compare}</span>}
          </button>
        </div>
      </div>
    </article>
  )
}

export default memo(ResourceCard)
