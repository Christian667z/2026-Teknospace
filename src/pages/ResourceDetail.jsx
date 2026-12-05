/* Fiche d’une ressource. L’API autorise la lecture à tout élève connecté
   (catalogue en lecture seule) et à l’admin. */
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  Check,
  ChevronRight,
  FileText,
  GraduationCap,
  Link2,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { api } from '../lib/api'
import Badge from '../components/Badge'
import CollapsibleSection from '../components/CollapsibleSection'
import DisclaimerBanner from '../components/DisclaimerBanner'
import EmptyState from '../components/EmptyState'
import ExpandableItems from '../components/ExpandableItems'
import ExpandableText from '../components/ExpandableText'
import { PageLoading } from '../components/LoadingState'
import { categoryLabel, toDateLabel } from '../lib/search'
import { safeHttpUrl } from '../lib/url'

function buildPoints(resource) {
  if (!resource) return []
  const points = [resource.summary].filter(Boolean)
  ;(resource.tags || []).forEach((tag) => {
    if (/gratuit|payant|anglais|créole|en ligne/i.test(tag)) points.push(`${fr.common.type} : ${tag}.`)
  })
  return points.slice(0, 3)
}

export default function ResourceDetail() {
  const { id } = useParams()
  const {
    categories,
    isStudent,
    savedResourceIds,
    comparedResourceIds,
    toggleSavedResource,
    toggleComparedResource,
    viewResource,
    addToast,
  } = useApp()
  const [resource, setResource] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [openSections, setOpenSections] = useState({ points: true })

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    api.get(`/resources/${id}`)
      .then((data) => {
        if (!active) return
        setResource(data.resource)
        viewResource(data.resource.id)
      })
      .catch((apiError) => {
        if (active) setError(apiError)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id, viewResource])

  if (loading) return <PageLoading label={fr.common.loading} />

  if (error) {
    const forbidden = error.status === 403
    return (
      <div className="page-container py-10">
        <EmptyState
          icon={forbidden ? LockKeyhole : FileText}
          title={forbidden ? fr.resources.accessReservedTitle : fr.resources.detailNotAvailable}
          copy={
            forbidden
              ? isStudent
                ? fr.resources.accessReservedCopy
                : fr.resources.accessGuestCopy
              : fr.resources.detailNotFound
          }
          action={
            <Link to="/ressources" className="btn btn-primary">{fr.resources.detailBack}</Link>
          }
        />
      </div>
    )
  }

  if (!resource) return null

  const isSaved = savedResourceIds.includes(resource.id)
  const isCompared = comparedResourceIds.includes(resource.id)
  const points = buildPoints(resource)
  const detailsSentences = String(resource.details || '')
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean)

  const handleCompare = () => {
    const allowed = toggleComparedResource(resource.id)
    if (!allowed) addToast(fr.resources.compareMax, 'info')
  }

  const bac = resource.bacPointsRequired || null
  const bacMatieres = Array.isArray(bac?.matieres)
    ? bac.matieres
    : bac?.matieres
      ? [bac.matieres]
      : []
  const showAdmission = resource.category === 'universites' || resource.requiresEntranceExam || Boolean(bac)
  const sections = [
    { id: 'resource-points', key: 'points', label: fr.resources.detailTips },
    ...(showAdmission ? [{ id: 'resource-admission', key: 'admission', label: fr.resources.admissionTitle }] : []),
    { id: 'resource-verification', label: fr.resources.verifyNoticeTitle },
    { id: 'resource-details', key: 'details', label: fr.resources.detailDetails },
  ]
  const toggleSection = (sectionKey) => {
    setOpenSections((current) => ({ ...current, [sectionKey]: !current[sectionKey] }))
  }

  return (
    <div className="page-container py-7 md:py-9">
      <nav className="mb-4 flex flex-wrap items-center gap-[6px] text-xs text-muted" aria-label={fr.common.breadcrumb}>
        <Link to="/ressources" className="inline-flex shrink-0 items-center gap-1 hover:text-primary"><ArrowLeft size={13} aria-hidden="true" /> {fr.nav.resources}</Link>
        <ChevronRight size={12} className="shrink-0" aria-hidden="true" />
        <span className="min-w-0 truncate">{resource.title}</span>
      </nav>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="min-w-0">
          <header className="animate-fade-up">
            <div className="flex flex-wrap items-center gap-[8px]">
              <Badge tone="primary">{categoryLabel(resource.category, categories)}</Badge>
              {resource.subcategory && <Badge tone="neutral">{resource.subcategory}</Badge>}
              <Badge tone="success" icon="verified">{fr.components.verifiedBadge}</Badge>
              {resource.category === 'universites' && (
                resource.requiresEntranceExam ? (
                  <Badge tone="warning" icon={AlertTriangle}>{fr.resources.examRequired}</Badge>
                ) : (
                  <Badge tone="success" icon="success">{fr.resources.noExam}</Badge>
                )
              )}
            </div>
            <h1 className="mt-4 max-w-3xl font-title text-2xl font-bold leading-[1.15] tracking-[-0.03em] text-text min-[380px]:text-3xl sm:text-4xl lg:text-5xl">{resource.title}</h1>
            <ExpandableText text={resource.summary} className="mt-3 text-sm leading-relaxed text-muted sm:text-base" />
            {(resource.tags || []).length > 0 && (
              <div className="mt-4">
                <ExpandableItems
                  items={resource.tags || []}
                  className="flex flex-wrap gap-[6px]"
                  renderItem={(tag) => <span className="chip !py-1 !text-xs">{tag}</span>}
                />
              </div>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-[8px]">
              <button type="button" onClick={() => toggleSavedResource(resource.id)} className={`btn !min-h-[44px] ${isSaved ? 'btn-secondary !border-primary !text-primary' : 'btn-primary'}`} aria-pressed={isSaved}>
                {isSaved ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
                {isSaved ? fr.resources.saved : fr.resources.detailSave}
              </button>
              <button type="button" onClick={handleCompare} className={`btn btn-secondary !min-h-[44px] ${isCompared ? '!border-primary !text-primary' : ''}`} aria-pressed={isCompared}>
                {isCompared ? <Check size={16} aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
                {isCompared ? fr.common.compareRemove : fr.resources.detailCompare}
              </button>
              {safeHttpUrl(resource.url) && <a href={safeHttpUrl(resource.url)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost !min-h-[44px]">{fr.resources.detailLink} <ArrowUpRight size={16} aria-hidden="true" /></a>}
            </div>
          </header>

          <nav className="tabs-scroll sticky top-[var(--topbar-height)] z-20 -mx-[16px] mt-5 flex gap-[8px] bg-surface/95 px-[16px] pb-2 pt-1 backdrop-blur sm:mx-0 sm:px-0" aria-label={fr.resources.detailDetails}>
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                onClick={(event) => {
                  event.preventDefault()
                  if (section.key) setOpenSections((current) => ({ ...current, [section.key]: true }))
                  window.requestAnimationFrame(() => {
                    document.getElementById(section.id)?.scrollIntoView({
                      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                      block: 'start',
                    })
                  })
                }}
                className="chip min-h-[44px] shrink-0 !px-[12px] !text-sm hover:border-primary-muted hover:text-primary"
              >
                {section.label}
              </a>
            ))}
          </nav>

          <div className="mt-6 space-y-4">
            <CollapsibleSection
              id="resource-points"
              title={fr.resources.detailTips}
              icon={<Check size={17} aria-hidden="true" />}
              open={openSections.points ?? true}
              onToggle={() => toggleSection('points')}
            >
              <ul className="mt-4 space-y-2.5">
                {points.map((point, index) => <li key={index} className="flex items-start gap-2.5 text-base leading-relaxed text-text-soft"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-success" aria-hidden="true" />{point}</li>)}
              </ul>
            </CollapsibleSection>

            {showAdmission && (
              <CollapsibleSection
                id="resource-admission"
                title={fr.resources.admissionTitle}
                icon={<GraduationCap size={17} aria-hidden="true" />}
                open={openSections.admission ?? false}
                onToggle={() => toggleSection('admission')}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {resource.requiresEntranceExam ? (
                    <Badge tone="warning" icon={AlertTriangle}>{fr.resources.examRequired}</Badge>
                  ) : (
                    <Badge tone="success" icon="success">{fr.resources.noExam}</Badge>
                  )}
                </div>

                <div className="mt-4 space-y-3 text-sm leading-relaxed text-text-soft">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.resources.examDetailsTitle}</p>
                    <ExpandableText text={resource.entranceExamDetails || (resource.requiresEntranceExam ? fr.resources.bacNote : fr.resources.noExam)} className="mt-1 text-sm leading-relaxed text-text-soft" />
                  </div>

                  <div className="rounded-xl border border-line bg-surface-2 p-3.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.resources.bacTitle}</p>
                    {bac ? (
                      <dl className="mt-2 space-y-1.5">
                        {bacMatieres.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <dt className="text-sm font-semibold text-text">{fr.resources.bacMatters} :</dt>
                            <dd className="flex flex-wrap gap-1.5">{bacMatieres.map((matiere) => <span key={matiere} className="chip !py-1 !text-xs">{matiere}</span>)}</dd>
                          </div>
                        )}
                        {bac.seuil && <div><dt className="inline text-xs font-semibold text-text">{fr.resources.bacThreshold} : </dt><dd className="inline text-sm">{bac.seuil}</dd></div>}
                        {bac.note && <div className="text-sm text-muted"><dt className="inline font-semibold">{fr.resources.bacNote} : </dt><dd className="inline">{bac.note}</dd></div>}
                      </dl>
                    ) : (
                      <p className="mt-1 text-sm text-muted">{fr.resources.noBacInfo}</p>
                    )}
                  </div>
                </div>
              </CollapsibleSection>
            )}

            <section id="resource-verification" className="scroll-mt-24 overflow-hidden rounded-card border border-[var(--color-warning)] bg-warning-soft">
              <div className="flex items-center gap-2 border-b border-[var(--color-warning)] px-[16px] py-[12px] sm:px-5 sm:py-3.5">
                <AlertTriangle size={18} className="shrink-0 text-[var(--color-warning)]" aria-hidden="true" />
                <h2 className="font-title text-base font-semibold text-[var(--color-warning)] sm:text-lg">{fr.resources.verifyNoticeTitle}</h2>
              </div>
              <div className="space-y-2 px-[16px] py-[14px] text-sm leading-relaxed text-[var(--color-warning)] sm:px-5 sm:py-4">
                {detailsSentences.length > 0 ? detailsSentences.map((sentence, index) => <ExpandableText key={index} text={sentence} className="text-sm leading-relaxed text-[var(--color-warning)]" />) : <p>{fr.resources.detailTipsEmpty}</p>}
                <ExpandableText text={fr.dashboard.eventsCopy} className="border-t border-[var(--color-warning)] pt-2 text-sm font-medium leading-relaxed text-[var(--color-warning)]" />
              </div>
            </section>

            <CollapsibleSection
              id="resource-details"
              title={fr.resources.detailDetails}
              icon={<FileText size={17} aria-hidden="true" />}
              open={openSections.details ?? false}
              onToggle={() => toggleSection('details')}
            >
              <ExpandableText text={resource.details || fr.resources.detailTipsEmpty} className="text-sm leading-relaxed text-text-soft sm:text-base" />
              <div className="mt-4 flex flex-wrap gap-4 border-t border-line pt-3 text-sm text-muted">
                <span className="flex items-center gap-1.5"><CalendarDays size={13} aria-hidden="true" />{fr.resources.detailVerified} : {toDateLabel(resource.verifiedAt)}</span>
                <span className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-success" aria-hidden="true" />{fr.resources.detailSource} : {resource.source}</span>
              </div>
            </CollapsibleSection>
          </div>
        </div>

        <aside className="space-y-4">
          <section className="card overflow-hidden">
            <div className="bg-primary-soft px-[16px] py-[14px] sm:px-5 sm:py-4">
              <p className="eyebrow !text-xs">{fr.resources.detailLink}</p>
              <div className="mt-2 flex items-start gap-2"><Link2 size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" /><p className="break-all text-sm leading-relaxed text-text-soft">{safeHttpUrl(resource.url) || fr.resources.linkUnavailable}</p></div>
            </div>
            <div className="p-[16px] sm:p-5">
              {safeHttpUrl(resource.url) ? (
                <a href={safeHttpUrl(resource.url)} target="_blank" rel="noopener noreferrer" className="btn btn-primary !min-h-[44px] w-full">{fr.resources.external} <ArrowUpRight size={16} aria-hidden="true" /></a>
              ) : (
                <p className="rounded-xl border border-dashed border-line bg-surface-2 px-[12px] py-[10px] text-center text-xs text-muted">
                  {fr.resources.linkUnavailable}
                </p>
              )}
              <p className="mt-3 text-xs leading-relaxed text-muted sm:text-sm">{fr.common.external}</p>
            </div>
          </section>
          <DisclaimerBanner tone="warning">{fr.resources.notice}</DisclaimerBanner>
          <div className="card p-[16px]">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-text"><ShieldCheck size={14} className="shrink-0 text-success" aria-hidden="true" /> {fr.resources.privateSelectionTitle}</p>
            <ExpandableText text={fr.resources.privateSelectionCopy} className="mt-1 text-xs leading-relaxed text-muted sm:text-sm" />
          </div>
        </aside>
      </div>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link to="/ressources" className="btn btn-ghost !min-h-[44px]"><ArrowLeft size={16} aria-hidden="true" /> {fr.resources.detailBack}</Link>
        <Link to="/evaluation" className="btn btn-primary !min-h-[44px] !whitespace-normal text-left">{fr.filieres.comparator.tryQuestions}</Link>
        <Link to="/filieres/comparateur" className="btn btn-secondary !min-h-[44px] !whitespace-normal">{fr.filieres.comparator.anotherSeries}</Link>
        <Link to="/edumaps" className="btn btn-secondary !min-h-[44px] !whitespace-normal">{fr.filieres.comparator.schools}</Link>
      </div>
    </div>
  )
}
