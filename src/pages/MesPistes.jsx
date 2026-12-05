/* « Mes pistes » : suggestions d’universités, CFP, bourses et cours en ligne
   à partir du profil. Le classement et les mots-clés sont dans scoring.js.
   Aucun verdict : ce sont des correspondances indicatives à vérifier. */
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  Compass,
  GraduationCap,
  MapPin,
  Settings2,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Badge from '../components/Badge'
import CollapsibleSection, { useCollapsibleGroups } from '../components/CollapsibleSection'
import DisclaimerBanner from '../components/DisclaimerBanner'
import EmptyState from '../components/EmptyState'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { suggestPistes } from '../data/scoring'
import { toDateLabel } from '../lib/search'
import { safeHttpUrl } from '../lib/url'

const GROUP_ICONS = { universites: GraduationCap, technique: Wrench, bourses: Sparkles, 'en-ligne': Compass }
const STORAGE_KEY = 'teknospace:demo:pistes-groupes'
// Nombre de pistes affichées avant le bouton « Voir les N autres ».
const VISIBLE_PER_GROUP = 6

function locationTone(keyOrLabel) {
  if (keyOrLabel === 'same' || keyOrLabel === fr.pistes.locations.same) return 'success'
  if (keyOrLabel === 'online' || keyOrLabel === fr.pistes.locations.online) return 'tech'
  if (keyOrLabel === 'unknown' || keyOrLabel === fr.pistes.locations.unknown) return 'neutral'
  return 'primary'
}

export default function MesPistes() {
  const {
    profile,
    resources,
    series,
    savedResourceIds,
    toggleSavedResource,
    comparedResourceIds,
    toggleComparedResource,
    addToast,
  } = useApp()

  const suggestions = useMemo(
    () => suggestPistes(profile || {}, resources, series),
    [profile, resources, series],
  )
  const total = suggestions.groups.reduce((sum, group) => sum + group.items.length, 0)

  const save = (resource) => toggleSavedResource(resource.id)

  /* Groupes repliables : par défaut, le premier groupe est ouvert ; si un seul
     groupe contient des résultats, il est ouvert. Les groupes contenant une
     piste sauvegardée ou comparée sont rouververts automatiquement. */
  const autoOpenIds = useMemo(
    () =>
      suggestions.groups
        .filter((group) =>
          group.items.some(
            (item) => savedResourceIds.includes(item.id) || comparedResourceIds.includes(item.id),
          ),
        )
        .map((group) => group.id),
    [suggestions, savedResourceIds, comparedResourceIds],
  )
  const firstWithItems = suggestions.groups.find((group) => group.items.length > 0)
  const { openMap, toggleGroup, openAll, closeAll } = useCollapsibleGroups(STORAGE_KEY, {
    groupIds: suggestions.groups.map((group) => group.id),
    defaultOpenId: firstWithItems?.id || '',
    autoOpenIds,
  })
  // Pistes affichées par groupe avant le bouton « Voir les N autres ».
  const [shownCounts, setShownCounts] = useState({})

  const groupLabels = {
    universites: fr.pistes.groupUniversites,
    technique: fr.pistes.groupTechnique,
    bourses: fr.pistes.groupBourses,
    'en-ligne': fr.pistes.groupEnLigne,
  }

  /* Une carte de piste, réutilisée dans chaque groupe repliable. */
  const pisteCard = (item) => {
    const isSaved = savedResourceIds.includes(item.id)
    const isCompared = comparedResourceIds.includes(item.id)
    const locText = (item.locationKey && fr.pistes.locations[item.locationKey]) || item.locationLabel
    return (
      <article key={item.id} className="card flex h-full flex-col p-[16px]">
        <div className="flex flex-wrap items-start justify-between gap-[8px]">
          <Badge tone={locationTone(item.locationKey || item.locationLabel)}><MapPin size={10} aria-hidden="true" /> {locText}</Badge>
          <span className="text-xs text-muted">{fr.pistes.verified} {toDateLabel(item.verifiedAt)}</span>
        </div>
        <h3 className="mt-2 font-title text-base font-semibold leading-snug text-text sm:text-lg">{item.title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted">{item.summary}</p>

        <div className="mt-3 rounded-xl bg-surface-2 p-[12px]">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.pistes.why}</p>
          <ul className="mt-1 space-y-0.5">
            {(item.why || []).slice(0, 2).map((reason) => (
              <li key={reason} className="flex items-start gap-1 text-sm text-text-soft">
                <Check size={11} className="mt-1 shrink-0 text-success" aria-hidden="true" /> {reason}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-3 rounded-xl border border-[var(--color-warning)] bg-warning-soft p-[12px]">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-warning)]">{fr.pistes.checkTitle}</p>
          <ul className="mt-1 space-y-0.5 text-xs leading-relaxed text-[var(--color-warning)] sm:text-sm">
            {fr.pistes.checkItems.map((check) => <li key={check}>• {check}</li>)}
          </ul>
        </div>

        <p className="mt-3 flex items-start gap-1 text-xs leading-relaxed text-muted sm:text-sm">
          <ShieldCheck size={12} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
          {fr.pistes.source} : {item.source || fr.resources.linkUnavailable}
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-[6px] pt-3">
          <Link to={`/ressources/${item.id}`} className="btn btn-primary btn-sm !min-h-[44px] lg:!min-h-[38px]">{fr.pistes.open}</Link>
          {safeHttpUrl(item.url) && <a href={safeHttpUrl(item.url)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm !min-h-[44px] !min-w-[44px] !px-2 lg:!min-h-[38px] lg:!min-w-[38px]" aria-label={`${fr.common.external} — ${item.title}`}><ArrowUpRight size={14} aria-hidden="true" /></a>}
          <button type="button" onClick={() => save(item)} className={`btn btn-ghost btn-sm !min-h-[44px] !min-w-[44px] !px-2 lg:!min-h-[38px] lg:!min-w-[38px] ${isSaved ? '!text-primary' : ''}`} aria-pressed={isSaved} aria-label={isSaved ? fr.common.unsave : fr.common.save}>
            {isSaved ? <BookmarkCheck size={14} aria-hidden="true" /> : <Bookmark size={14} aria-hidden="true" />}
          </button>
          <button type="button" onClick={() => { if (!toggleComparedResource(item.id)) addToast(fr.resources.compareMax, 'info') }} className={`btn btn-sm !min-h-[44px] lg:!min-h-[38px] ${isCompared ? 'border-primary bg-primary-soft text-primary' : 'btn-ghost'} !px-2.5`} aria-pressed={isCompared} aria-label={isCompared ? `${fr.common.compareRemove} : ${item.title}` : `${fr.common.compare} : ${item.title}`}>
            {isCompared ? <Check size={13} aria-hidden="true" /> : <span className="text-xs font-semibold">{fr.common.compare}</span>}
          </button>
        </div>
      </article>
    )
  }

  return (
    <div className="page-container py-7 md:py-9">
      <PageHeader
        eyebrow={fr.pistes.eyebrow}
        title={fr.pistes.title}
        copy={fr.pistes.copy}
        actions={
          <>
            <Link to="/mon-parcours" className="btn btn-secondary"><Settings2 size={15} aria-hidden="true" /> {fr.pistes.modify}</Link>
            <Link to="/ressources" className="btn btn-primary"><Compass size={15} aria-hidden="true" /> {fr.resources.myTitle}</Link>
          </>
        }
      />

      <DisclaimerBanner tone="warning" className="mb-5">{fr.pistes.disclaimer}</DisclaimerBanner>

      {!suggestions.hasProfile && (
        <div className="mb-5 flex flex-col items-start justify-between gap-3 rounded-card border border-[var(--color-primary-muted)] bg-primary-soft p-[16px] sm:flex-row sm:items-center">
          <p className="flex items-start gap-2 text-sm leading-relaxed text-text-soft">
            <Sparkles size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            {fr.pistes.needsProfile}
          </p>
          <Link to="/mon-parcours" className="btn btn-primary btn-sm !min-h-[44px] shrink-0 lg:!min-h-[38px]">{fr.pistes.createProfile}</Link>
        </div>
      )}

      {suggestions.series.length > 0 && (
        <section className="card mb-5 p-[16px] sm:p-5 md:p-6">
          <div className="flex items-center gap-2">
            <GraduationCap size={17} className="shrink-0 text-primary" aria-hidden="true" />
            <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.pistes.seriesTitle}</h2>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-muted">{fr.pistes.seriesCopy}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {suggestions.series.map((item) => (
              <Link key={item.id} to={`/filieres/series/${item.id}`} className="rounded-xl border border-line bg-surface-2 p-[12px] transition-colors hover:border-primary-muted">
                <p className="font-title text-sm font-semibold text-text sm:text-base">{item.sigle} — {item.nom}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">{item.reason}</p>
                <span className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-primary">{fr.pistes.seriesCta} <ArrowUpRight size={10} aria-hidden="true" /></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {total === 0 ? (
        <EmptyState
          icon={Compass}
          title={fr.pistes.emptyGroup}
          copy={fr.pistes.widen}
          action={<Link to="/mon-parcours" className="btn btn-primary">{fr.pistes.modify}</Link>}
        />
      ) : (
        <div className="space-y-3">
          {/* Boutons globaux : tout déplier / tout replier. */}
          <div className="flex flex-wrap justify-end gap-[8px]">
            <button type="button" onClick={openAll} className="btn btn-ghost btn-sm !min-h-[44px]">
              <ChevronDown size={14} aria-hidden="true" /> {fr.common.expandGroups}
            </button>
            <button type="button" onClick={closeAll} className="btn btn-ghost btn-sm !min-h-[44px]">
              <ChevronDown size={14} aria-hidden="true" className="-rotate-90" /> {fr.common.collapseGroups}
            </button>
          </div>

          {suggestions.groups.map((group) => {
            const Icon = GROUP_ICONS[group.id] || Compass
            const shown = shownCounts[group.id] ?? VISIBLE_PER_GROUP
            const visibleItems = group.items.slice(0, shown)
            return (
              <CollapsibleSection
                key={group.id}
                id={`pistes-${group.id}`}
                title={groupLabels[group.id]}
                icon={<Icon size={16} aria-hidden="true" />}
                count={group.items.length}
                preview={group.items.slice(0, 2).map((item) => item.title)}
                open={Boolean(openMap[group.id])}
                onToggle={() => toggleGroup(group.id)}
              >
                {group.items.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line bg-surface-2 p-3 text-sm text-muted">{fr.pistes.emptyGroup}</p>
                ) : (
                  <>
                    {group.widened && <div className="alert alert-warning mb-3">{fr.pistes.widen}</div>}
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {visibleItems.map((item) => pisteCard(item))}
                    </div>
                    {/* Plus de 6 pistes : « Voir les N autres » puis « Voir moins ». */}
                    {group.items.length > shown && (
                      <div className="mt-4 text-center">
                        <button type="button" onClick={() => setShownCounts((current) => ({ ...current, [group.id]: group.items.length }))} className="btn btn-secondary btn-sm !min-h-[44px]">
                          {fr.common.seeMoreItems.replace('{n}', String(group.items.length - shown))} <ChevronDown size={14} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                    {shown > VISIBLE_PER_GROUP && shown >= group.items.length && (
                      <div className="mt-4 text-center">
                        <button type="button" onClick={() => setShownCounts((current) => ({ ...current, [group.id]: VISIBLE_PER_GROUP }))} className="btn btn-ghost btn-sm !min-h-[44px]">
                          <ChevronDown size={14} aria-hidden="true" className="-rotate-90" /> {fr.common.seeLessItems}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </CollapsibleSection>
            )
          })}
        </div>
      )}

      <p className="mt-6 rounded-card border border-line bg-surface p-[16px] text-center text-xs leading-relaxed text-muted sm:text-sm">{fr.pistes.disclaimer}</p>
    </div>
  )
}
