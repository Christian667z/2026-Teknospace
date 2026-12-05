/* Page « Ressources ». Un élève consulte tout le catalogue en lecture seule
   (recherche, catégories, tags, onglets). L’admin gère le catalogue dans
   /admin ; aucun bouton d’écriture n’est affiché ici. Un visiteur ne reçoit
   qu’un aperçu limité. Le serveur décide des données renvoyées. */
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  Compass,
  Filter,
  LibraryBig,
  LockKeyhole,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Tag,
  UserRound,
  X,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Select from '../components/ui/Select'
import DisclaimerBanner from '../components/DisclaimerBanner'
import CollapsibleSection, { useCollapsibleGroups } from '../components/CollapsibleSection'
import ResourceCard from '../components/ResourceCard'
import EmptyState from '../components/EmptyState'
import Modal from '../components/Modal'
import Badge from '../components/Badge'
import { CardSkeleton } from '../components/LoadingState'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { categoryLabel, collectTags, filterResources, toDateLabel } from '../lib/search'

const PAGE_SIZE = 9

export default function Resources() {
  const {
    authLoading,
    isStudent,
    isAdmin,
    catalogResources,
    myResources,
    previewResources,
    resources,
    categories,
    comparedResourceIds,
    toggleComparedResource,
  } = useApp()
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(() => searchParams.get('q') || '')
  const [sort, setSort] = useState('pertinence')
  const [category, setCategory] = useState(() => searchParams.get('category') || 'all')
  const [tag, setTag] = useState(() => searchParams.get('tag') || 'all')
  const [examFilter, setExamFilter] = useState('all')
  const [tab, setTab] = useState(() => searchParams.get('tab') || 'all')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [compareOpen, setCompareOpen] = useState(false)

  useEffect(() => {
    const q = searchParams.get('q')
    const cat = searchParams.get('category')
    const t = searchParams.get('tag')
    const tb = searchParams.get('tab')
    if (q !== null) setQuery(q)
    if (cat !== null) setCategory(cat)
    if (t !== null) setTag(t)
    if (tb !== null) setTab(tb)
  }, [searchParams])

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [query, category, tag, examFilter, sort, tab])

  const tabs = useMemo(
    () =>
      isStudent
        ? [
            { id: 'all', label: fr.resources.tabAll, items: catalogResources },
            { id: 'saved', label: fr.resources.tabSaved, items: myResources.saved || [] },
            { id: 'cited', label: fr.resources.tabCited, items: myResources.cited || [] },
          ]
        : [],
    [isStudent, catalogResources, myResources.saved, myResources.cited],
  )

  const baseItems = useMemo(
    () =>
      isStudent
        ? tabs.find((entry) => entry.id === tab)?.items || []
        : isAdmin
          ? resources
          : previewResources,
    [isStudent, isAdmin, tabs, tab, resources, previewResources],
  )

  const availableTags = useMemo(() => collectTags(baseItems), [baseItems])

  const filtered = useMemo(
    () => filterResources(baseItems, { query, category, tags: tag === 'all' ? [] : [tag], sort }),
    [baseItems, query, category, tag, sort],
  )
  const examFiltered = useMemo(
    () =>
      examFilter === 'all'
        ? filtered
        : filtered.filter((resource) =>
            examFilter === 'with' ? resource.requiresEntranceExam : !resource.requiresEntranceExam,
          ),
    [filtered, examFilter],
  )
  const compared = comparedResourceIds
    .map((id) => resources.find((resource) => resource.id === id))
    .filter(Boolean)
  const visible = examFiltered.slice(0, visibleCount)

  /* ==========================================================================
     ACCORDÉONS PAR CATÉGORIE (mode étudiant, consultation simple).
     Quand une recherche ou un filtre est actif, on garde la liste à plat
     pour que les résultats restent immédiatement visibles.
     ========================================================================== */
  const noActiveFilter = !query && category === 'all' && tag === 'all' && examFilter === 'all'
  const grouped = isStudent && noActiveFilter
  const categoryGroups = useMemo(() => {
    if (!grouped) return []
    const map = new Map()
    for (const resource of examFiltered) {
      const list = map.get(resource.category) || []
      list.push(resource)
      map.set(resource.category, list)
    }
    return [...map.entries()].map(([id, items]) => ({ id, items, label: categoryLabel(id, categories) }))
  }, [grouped, examFiltered, categories])
  // Réouvre automatiquement les groupes contenant une ressource sauvegardée
  // ou mise de côté pour comparaison.
  const savedIds = useMemo(() => (myResources.saved || []).map((item) => item.id), [myResources.saved])
  const autoOpenIds = useMemo(
    () =>
      categoryGroups
        .filter((group) => group.items.some((item) => savedIds.includes(item.id) || comparedResourceIds.includes(item.id)))
        .map((group) => group.id),
    [categoryGroups, savedIds, comparedResourceIds],
  )
  const { openMap, toggleGroup, openAll, closeAll } = useCollapsibleGroups('teknospace:demo:ressources-groupes', {
    groupIds: categoryGroups.map((group) => group.id),
    defaultOpenId: categoryGroups[0]?.id || '',
    autoOpenIds,
  })
  // Ressources affichées par groupe avant le bouton « Voir les N autres ».
  const [shownGroups, setShownGroups] = useState({})

  const pageCopy = isAdmin ? fr.resources.adminCopy : isStudent ? fr.resources.myCopy : fr.resources.guestCopy
  const pageTitle = isAdmin ? fr.resources.adminTitle : isStudent ? fr.resources.myTitle : fr.resources.guestTitle
  const pageEyebrow = isAdmin ? fr.resources.adminEyebrow : isStudent ? fr.resources.myEyebrow : fr.resources.guestEyebrow

  const selectTab = (id) => {
    setTab(id)
    setQuery('')
    setTag('all')
    setExamFilter('all')
    setCategory('all')
    setVisibleCount(PAGE_SIZE)
  }

  return (
    <div className="page-container py-7 md:py-9">
      <PageHeader
        eyebrow={pageEyebrow}
        title={pageTitle}
        copy={pageCopy}
        actions={
          isStudent ? (
            <>
              <Badge tone="success" icon="verified">{fr.resources.readOnlyBadge}</Badge>
              <Link
                to={`/chat?q=${encodeURIComponent(query ? `Explique-moi les ressources sur « ${query} » dans le répertoire.` : 'Quelles ressources vérifiées me recommandes-tu selon mon profil ?')}`}
                className="btn btn-primary btn-sm !min-h-[44px]"
              >
                <Sparkles size={15} aria-hidden="true" /> Demander à Edupath AI
              </Link>
              <Link to="/progression" className="btn btn-secondary !min-h-[44px]"><Compass size={16} aria-hidden="true" /> {fr.nav.journey}</Link>
            </>
          ) : null
        }
      />

      {!isAdmin && <DisclaimerBanner tone="warning" className="mb-5">{fr.filieres.banner}</DisclaimerBanner>}

      {isStudent && (
        <div className="tabs-scroll -mx-[16px] mb-4 flex gap-[8px] px-[16px] sm:mx-0 sm:px-0" role="tablist" aria-label={fr.resources.myTabsLabel}>
          {tabs.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={tab === entry.id}
              onClick={() => selectTab(entry.id)}
              className={`chip min-h-[44px] shrink-0 !px-[14px] !text-sm ${tab === entry.id ? 'chip-active' : 'hover:border-primary-muted'}`}
            >
              {entry.label} <span className="font-normal">({entry.items.length})</span>
            </button>
          ))}
        </div>
      )}

      {isAdmin && (
        <div className="mb-4 flex items-start gap-2 rounded-card border border-[var(--color-primary-muted)] bg-primary-soft p-[16px] text-sm leading-relaxed text-text-soft">
          <ShieldCheck size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          {fr.resources.adminBrowseNote}
        </div>
      )}

      <section className="card p-[16px] md:p-5" aria-label={fr.common.filters}>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <label htmlFor="resource-search" className="sr-only">{fr.resources.searchLabel}</label>
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input id="resource-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={isStudent ? fr.resources.searchMinePlaceholder : fr.resources.searchPlaceholder} className="input !min-h-[44px] !py-3 !pl-11 !pr-10 !text-base" />
            {query && <button type="button" onClick={() => setQuery('')} className="absolute right-1.5 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-text" aria-label={fr.common.clear}><X size={16} aria-hidden="true" /></button>}
          </div>
          <div className="grid grid-cols-1 gap-[8px] sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
            {(isAdmin || (isStudent && tab === 'all')) && (
              <Select
                value={category}
                onChange={setCategory}
                options={[
                  { value: 'all', label: fr.resources.allCategories },
                  ...categories.map((item) => ({ value: item.id, label: item.label })),
                ]}
                icon={<Filter size={14} />}
                className="w-full lg:w-auto lg:max-w-[240px]"
                buttonClassName="!w-full lg:!w-auto !max-w-full !py-2.5 !px-3 text-sm"
                aria-label={fr.resources.filterCategory}
              />
            )}
            {(isAdmin || (isStudent && tab === 'all')) && availableTags.length > 0 && (
              <Select
                value={tag}
                onChange={setTag}
                options={[
                  { value: 'all', label: fr.resources.allTags },
                  ...availableTags.map((item) => ({ value: item, label: item })),
                ]}
                icon={<Tag size={14} />}
                className="w-full lg:w-auto lg:max-w-[190px]"
                buttonClassName="!w-full lg:!w-auto !max-w-full !py-2.5 !px-3 text-sm"
                aria-label={fr.resources.tagsLabel}
              />
            )}
            {(isAdmin || (isStudent && tab === 'all')) && (
              <Select
                value={examFilter}
                onChange={setExamFilter}
                options={[
                  { value: 'all', label: fr.resources.examAll },
                  { value: 'with', label: fr.resources.examWith },
                  { value: 'without', label: fr.resources.examWithout },
                ]}
                className="w-full lg:w-auto lg:max-w-[220px]"
                buttonClassName="!w-full lg:!w-auto !max-w-full !py-2.5 !px-3 text-sm"
                aria-label={fr.resources.examFilter}
              />
            )}
            <Select
              value={sort}
              onChange={setSort}
              options={Object.entries(fr.resources.sortOptions).map(([value, label]) => ({ value, label }))}
              className="w-full lg:w-auto lg:max-w-[240px]"
              buttonClassName="!w-full lg:!w-auto !max-w-full !py-2.5 !px-3 text-sm"
              aria-label={fr.resources.sortLabel}
            />
          </div>
        </div>
      </section>

      {compared.length > 0 && (
        <div className="sticky top-[var(--topbar-height)] z-30 mt-4 animate-fade-in">
          <div className="flex flex-wrap items-center gap-[8px] rounded-card border border-primary-muted bg-surface/95 p-[12px] shadow-soft backdrop-blur-md">
            <span className="flex items-center gap-1.5 text-xs font-bold text-primary"><Bookmark size={14} aria-hidden="true" /> {fr.resources.compareTitle}</span>
            <div className="flex min-w-0 flex-1 flex-wrap gap-[6px]">
              {compared.map((resource) => (
                <span key={resource.id} className="chip !py-[2px] !pl-[10px] !pr-[4px] !bg-primary-soft !text-primary">
                  {resource.title.length > 26 ? `${resource.title.slice(0, 26)}…` : resource.title}
                  <button type="button" onClick={() => toggleComparedResource(resource.id)} aria-label={`${fr.resources.compareRemove} ${resource.title}`} className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--color-primary-muted)]"><X size={13} aria-hidden="true" /></button>
                </span>
              ))}
            </div>
            <button type="button" onClick={() => setCompareOpen(true)} className="btn btn-primary btn-sm !min-h-[44px]">{fr.common.compare} ({compared.length})</button>
          </div>
        </div>
      )}

      <h2 className="sr-only">{fr.resources.resultsTitle}</h2>
      <div className="mt-6 flex items-center justify-between gap-2">
        <p className="text-sm text-muted" aria-live="polite">
          <strong className="font-semibold text-text tabular-nums">{examFiltered.length}</strong>{' '}
          {examFiltered.length === 1 ? fr.resources.countOne : fr.resources.countMany}
          {isStudent && tab === 'all' && <span> · {fr.resources.readOnlyHint}</span>}
        </p>
        {examFiltered.length > PAGE_SIZE && <p className="text-sm tabular-nums text-muted">{Math.min(visibleCount, examFiltered.length)} / {examFiltered.length} {fr.resources.resultsLabel}</p>}
      </div>

      <div className="mt-4">
        {authLoading ? (
          <CardSkeleton count={6} />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={isStudent && tab === 'saved' ? Bookmark : Search}
            title={isStudent && tab === 'saved' ? fr.resources.emptySavedTitle : isStudent && tab === 'cited' ? fr.resources.emptyCitedTitle : fr.resources.emptyTitle}
            copy={isStudent && tab === 'saved' ? fr.resources.emptySavedCopy : isStudent && tab === 'cited' ? fr.resources.emptyCitedCopy : fr.resources.emptyCopy}
            action={
              !noActiveFilter ? (
                <button type="button" onClick={() => selectTab(tab)} className="btn btn-primary !min-h-[44px]">
                  {fr.resources.clearFilters}
                </button>
              ) : isStudent && tab === 'all' ? (
                <Link to="/filieres/choisir" className="btn btn-primary">{fr.dashboard.tracksEmptyCta}</Link>
              ) : null
            }
          />
        ) : grouped ? (
          /* Consultation simple : accordéons par catégorie. */
          <>
            <div className="mb-3 flex flex-wrap justify-end gap-[8px]">
              <button type="button" onClick={openAll} className="btn btn-ghost btn-sm !min-h-[44px]">
                <ChevronDown size={14} aria-hidden="true" /> {fr.common.expandGroups}
              </button>
              <button type="button" onClick={closeAll} className="btn btn-ghost btn-sm !min-h-[44px]">
                <ChevronDown size={14} aria-hidden="true" className="-rotate-90" /> {fr.common.collapseGroups}
              </button>
            </div>
            <div className="space-y-3">
              {categoryGroups.map((group) => {
                const shown = shownGroups[group.id] ?? PAGE_SIZE
                const visibleItems = group.items.slice(0, shown)
                return (
                  <CollapsibleSection
                    key={group.id}
                    id={`ressources-${group.id}`}
                    title={group.label}
                    icon={<LibraryBig size={16} aria-hidden="true" />}
                    count={group.items.length}
                    preview={group.items.slice(0, 2).map((item) => item.title)}
                    open={Boolean(openMap[group.id])}
                    onToggle={() => toggleGroup(group.id)}
                  >
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {visibleItems.map((resource) => <ResourceCard key={resource.id} resource={resource} />)}
                    </div>
                    {group.items.length > shown && (
                      <div className="mt-4 text-center">
                        <button type="button" onClick={() => setShownGroups((current) => ({ ...current, [group.id]: group.items.length }))} className="btn btn-secondary btn-sm !min-h-[44px]">
                          {fr.common.seeMoreItems.replace('{n}', String(group.items.length - shown))} <ChevronDown size={14} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                    {shown > PAGE_SIZE && shown >= group.items.length && (
                      <div className="mt-4 text-center">
                        <button type="button" onClick={() => setShownGroups((current) => ({ ...current, [group.id]: PAGE_SIZE }))} className="btn btn-ghost btn-sm !min-h-[44px]">
                          <ChevronDown size={14} aria-hidden="true" className="-rotate-90" /> {fr.common.seeLessItems}
                        </button>
                      </div>
                    )}
                  </CollapsibleSection>
                )
              })}
            </div>
          </>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visible.map((resource) => <ResourceCard key={resource.id} resource={resource} />)}
            </div>
            {visibleCount < examFiltered.length && (
              <div className="mt-6 text-center"><button type="button" onClick={() => setVisibleCount((current) => current + PAGE_SIZE)} className="btn btn-secondary !min-h-[44px]">{fr.resources.loadMore} <ArrowRight size={16} aria-hidden="true" /></button></div>
            )}
          </>
        )}
      </div>

      {isStudent && (
        <div className="mt-6 flex items-start gap-2 rounded-card border border-line bg-surface p-[16px] text-xs leading-relaxed text-muted">
          <Sparkles size={15} className="mt-0.5 shrink-0 text-[var(--color-warning)]" aria-hidden="true" />
          {fr.resources.citedHint}
        </div>
      )}

      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title={fr.resources.compareTitle}
        description={compared.length < 2 ? fr.resources.compareEmpty : fr.resources.compareCopy}
        size="xl"
        footer={
          <>
            <button type="button" className="btn btn-ghost !min-h-[44px]" onClick={() => compared.forEach((resource) => toggleComparedResource(resource.id))}>{fr.resources.compareClear}</button>
            <button type="button" className="btn btn-primary !min-h-[44px]" onClick={() => setCompareOpen(false)}>{fr.common.close}</button>
          </>
        }
      >
        {compared.length === 0 ? (
          <EmptyState icon={Bookmark} title={fr.resources.compareTitle} copy={fr.resources.compareEmpty} />
        ) : (
          <div className={`grid gap-3 ${compared.length === 1 ? '' : compared.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
            {compared.map((resource) => (
              <article key={resource.id} className="rounded-card border border-line bg-surface-2 p-[16px]">
                <div className="flex items-start justify-between gap-2">
                  <Badge tone="primary">{categoryLabel(resource.category, categories)}</Badge>
                  <button type="button" onClick={() => toggleComparedResource(resource.id)} className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-danger" aria-label={fr.resources.compareRemove}><X size={16} aria-hidden="true" /></button>
                </div>
                <h3 className="mt-3 font-title text-base font-semibold leading-snug text-text sm:text-lg">{resource.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{resource.summary}</p>
                <dl className="mt-4 space-y-2 border-t border-line pt-3 text-xs">
                  <div><dt className="font-semibold text-text-soft">{fr.resources.compareTable.tags}</dt><dd className="mt-1 flex flex-wrap gap-1">{(resource.tags || []).map((tag) => <span key={tag} className="chip !py-0.5 !text-xs">{tag}</span>)}</dd></div>
                  <div><dt className="font-semibold text-text-soft">{fr.resources.compareTable.verified}</dt><dd className="mt-0.5 text-muted">{toDateLabel(resource.verifiedAt)}</dd></div>
                  <div><dt className="font-semibold text-text-soft">{fr.resources.compareTable.source}</dt><dd className="mt-0.5 break-words text-muted">{resource.source}</dd></div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link to={`/ressources/${resource.id}`} className="btn btn-secondary btn-sm !min-h-[44px]" onClick={() => setCompareOpen(false)}>{fr.resources.detail}</Link>
                </div>
              </article>
            ))}
          </div>
        )}
        {compared.length === 1 && <div className="alert alert-warning mt-4" role="status">{fr.resources.compareCopy}</div>}
      </Modal>
    </div>
  )
}
