/* Explorer mon Parcours Futur : trois parcours (lycée, Terminale & Bac,
   université & professionnel) et sélection de 3 séries maximum pour le
   comparateur. MODIFIER ICI : textes dans fr.filieres.chooser, données de
   séries via l’API. */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  Columns3,
  FileText,
  GitCompareArrows,
  GraduationCap,
  Info,
  ListChecks,
  School,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import FilieresSubnav from '../components/FilieresSubnav'
import SeriesCard from '../components/SeriesCard'
import DisclaimerBanner from '../components/DisclaimerBanner'
import Badge from '../components/Badge'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'

const PARCOURS = ['lycee', 'bac', 'universite']
const PARCOURS_ICONS = { lycee: School, bac: BookOpenCheck, universite: GraduationCap }

export default function FiliereChooser() {
  const navigate = useNavigate()
  const {
    series,
    comparedSeriesIds,
    toggleComparedSeries,
    addToast,
  } = useApp()
  const [parcours, setParcours] = useState('lycee')
  const general = series.filter((item) => item.type === 'generale')
  const selectedSeries = comparedSeriesIds
    .map((id) => series.find((item) => item.id === id))
    .filter(Boolean)
  const selectionFull = selectedSeries.length >= 3

  const launchCompare = () => {
    if (comparedSeriesIds.length < 2) {
      addToast(fr.filieres.chooser.noCompare, 'info')
      return
    }
    navigate('/filieres/comparateur')
  }

  const activeParcours = fr.filieres.chooser.parcours[parcours]

  return (
    <div className="page-container py-7 md:py-9">
      <PageHeader
        eyebrow={fr.filieres.chooser.eyebrow}
        title={fr.filieres.chooser.title}
        copy={fr.filieres.chooser.copy}
        actions={
          <>
            <Badge tone="success" icon="verified">{fr.filieres.statusVerified}</Badge>
            <Link to="/filieres/comparateur" className="btn btn-secondary">
              <Columns3 size={16} aria-hidden="true" /> {fr.filieres.compareCta}
            </Link>
          </>
        }
      />
      <FilieresSubnav />
      <DisclaimerBanner tone="warning" className="mb-5">{fr.filieres.banner}</DisclaimerBanner>

      {/* === LES 3 PARCOURS === */}
      <section className="mb-5" aria-label={fr.filieres.chooser.parcoursLabel}>
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">{fr.filieres.chooser.parcoursLabel}</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-3" role="tablist" aria-label={fr.filieres.chooser.parcoursLabel}>
          {PARCOURS.map((id) => {
            const Icon = PARCOURS_ICONS[id]
            const item = fr.filieres.chooser.parcours[id]
            const active = parcours === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setParcours(id)}
                className={`flex items-start gap-3 rounded-card border-2 p-[14px] text-left transition-all sm:p-[16px] ${
                  active
                    ? 'border-primary bg-primary-soft shadow-soft'
                    : 'border-line bg-surface hover:-translate-y-0.5 hover:border-primary-muted hover:shadow-soft'
                }`}
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${active ? 'bg-primary text-on-primary' : 'bg-surface-2 text-primary'}`}>
                  <Icon size={19} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span title={item.label} className={`text-ellipsis-1 font-title text-sm font-semibold ${active ? 'text-primary' : 'text-text'}`}>{item.label}</span>
                  <span className="text-ellipsis-1 mt-0.5 text-xs text-muted">{item.short}</span>
                </span>
                {active && <Check size={15} className="ml-auto shrink-0 text-primary" aria-hidden="true" />}
              </button>
            )
          })}
        </div>
        <div className="mt-3 rounded-card border border-line bg-surface-2 px-[14px] py-[12px] sm:px-4">
          <h2 className="font-title text-base font-semibold text-text sm:text-lg">{activeParcours.title}</h2>
          <p className="mt-0.5 text-sm leading-relaxed text-muted">{activeParcours.copy}</p>
        </div>
      </section>

      {/* === PARCOURS LYCÉE === */}
      {parcours === 'lycee' && (
        <>
          {/* Barre de sélection multiple */}
          <section className="card mb-5 p-[16px]">
            <div className="flex flex-wrap items-center gap-[10px]">
              <span className="flex items-center gap-1.5 text-xs font-bold text-primary">
                <GitCompareArrows size={15} aria-hidden="true" /> {fr.common.comparator}
              </span>
              <span className="text-xs text-muted">{fr.filieres.chooser.compareHint}</span>
              <div className="flex min-w-0 flex-1 flex-wrap gap-[6px]">
                {selectedSeries.map((item) => (
                  <span key={item.id} className="chip !py-[2px] !pl-[10px] !pr-[4px] !bg-primary-soft !text-primary">
                    {item.sigle}
                    <button type="button" onClick={() => toggleComparedSeries(item.id)} aria-label={fr.common.compareRemove} className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--color-primary-muted)]">
                      <X size={12} aria-hidden="true" />
                    </button>
                  </span>
                ))}
                {selectedSeries.length === 0 && <span className="text-xs text-muted">{fr.filieres.comparator.emptyCopy}</span>}
              </div>
              <span className={`text-xs font-bold ${selectionFull ? 'text-[var(--color-warning)]' : 'text-muted'}`} aria-live="polite">
                {selectedSeries.length} / 3 {fr.filieres.chooser.selectedCount}
              </span>
              <button type="button" onClick={launchCompare} disabled={selectedSeries.length < 2} className="btn btn-primary btn-sm !min-h-[44px] lg:!min-h-[38px]">
                {fr.filieres.chooser.compareButton} ({selectedSeries.length})
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
              <p className="text-xs text-muted sm:text-sm">{fr.filieres.chooser.lycee.selectHint}</p>
              {selectionFull ? (
                <p className="text-xs font-semibold text-[var(--color-warning)] sm:text-sm" role="status">{fr.filieres.chooser.maxWarning}</p>
              ) : (
                <Badge tone="neutral">{fr.filieres.chooser.maxBadge}</Badge>
              )}
            </div>
          </section>

          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="section-title">{fr.filieres.chooser.generalLabel}</h2>
                <p className="mt-1 text-sm text-muted sm:text-base">{fr.filieres.chooser.lycee.intro}</p>
              </div>
              <Badge tone="neutral"><GraduationCap size={11} aria-hidden="true" /> {fr.filieres.series.statusDocumented}</Badge>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {general.map((item) => (
                <SeriesCard key={item.id} series={item} />
              ))}
            </div>
          </section>

          {/* Technologiques */}
          <section className="mt-6 overflow-hidden rounded-card border border-[var(--color-primary-muted)] bg-primary-soft p-[16px] sm:p-5 md:p-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--serie-tech-soft)] text-[var(--serie-tech)]">
                  <Wrench size={20} aria-hidden="true" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.filieres.overview.techTitle}</h2>
                    <Badge tone="accent" icon="announced">{fr.filieres.series.statusAnnounced}</Badge>
                  </div>
                  <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">{fr.filieres.overview.techCopy}</p>
                </div>
              </div>
              <Link to="/filieres/technologiques" className="btn btn-primary !min-h-[44px] shrink-0">
                {fr.filieres.overview.techCta} <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </section>

          {/* Filière pédagogique */}
          <section className="mt-4 flex flex-col justify-between gap-3 rounded-card border border-line bg-surface p-[16px] sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <Info size={16} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
              <div>
                <p className="font-title text-sm font-semibold text-text sm:text-base">{fr.filieres.series.pedagogique.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted">{fr.filieres.series.pedagogique.infoCopy}</p>
              </div>
            </div>
            <Link to="/filieres/pedagogique" className="link-primary min-h-[40px] shrink-0 text-xs">{fr.common.seeMore} →</Link>
          </section>

          <section className="mt-6 rounded-card border border-line bg-surface p-[16px] sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-[var(--color-warning)]">
                <Sparkles size={16} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.filieres.overview.guideTitle}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">{fr.filieres.overview.guideCopy}</p>
                <Link to="/filieres/guide" className="btn btn-secondary btn-sm !min-h-[44px] mt-2 lg:!min-h-[38px]">{fr.filieres.guideCta}</Link>
              </div>
            </div>
          </section>
        </>
      )}

      {/* === PARCOURS TERMINALE & BAC === */}
      {parcours === 'bac' && (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            {fr.filieres.chooser.bac.steps.map((step, index) => {
              const icons = [CalendarDays, ListChecks, GraduationCap, FileText]
              const Icon = icons[index] || BookOpen
              return (
                <article key={step.title} className="card p-[16px] sm:p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-title text-base font-semibold text-text">{step.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{step.copy}</p>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

          <section className="card p-[16px] sm:p-5 md:p-6">
            <h3 className="font-title text-base font-semibold text-text">{fr.filieres.chooser.bac.subjectsLabel}</h3>
            <div className="mt-3 flex flex-wrap gap-[6px]">
              {fr.filieres.chooser.bac.subjects.map((subject) => (
                <span key={subject} className="chip !bg-surface-2 !text-xs">{subject}</span>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-[8px]">
              <Link to="/filieres/guide" className="btn btn-primary btn-sm !min-h-[44px] lg:!min-h-[38px]">{fr.filieres.chooser.bac.cta} <ArrowRight size={14} aria-hidden="true" /></Link>
              <Link to="/ressources" className="btn btn-secondary btn-sm !min-h-[44px] lg:!min-h-[38px]">{fr.filieres.chooser.bac.resourcesCta}</Link>
            </div>
          </section>

          <DisclaimerBanner tone="warning">{fr.filieres.banner}</DisclaimerBanner>
        </div>
      )}

      {/* === PARCOURS UNIVERSITAIRE & PRO === */}
      {parcours === 'universite' && (
        <div className="space-y-5">
          <section className="flex flex-col justify-between gap-3 rounded-card border border-[var(--color-primary-muted)] bg-primary-soft p-[16px] sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-primary"><GraduationCap size={19} aria-hidden="true" /></span>
              <div>
                <p className="font-title text-sm font-semibold text-text sm:text-base">{fr.path.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted">{fr.path.copy}</p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-[8px]">
              <Link to="/mon-parcours" className="btn btn-primary btn-sm !min-h-[44px] lg:!min-h-[38px]"><GraduationCap size={14} aria-hidden="true" /> {fr.dashboard.myPath}</Link>
              <Link to="/mes-pistes" className="btn btn-secondary btn-sm !min-h-[44px] lg:!min-h-[38px]">{fr.path.seePistes}</Link>
            </div>
          </section>

          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="section-title">{fr.filieres.chooser.universite.universityLabel}</h2>
              <Link to="/ressources" className="link-primary min-h-[40px] text-sm">{fr.filieres.chooser.universite.universityCta} <ArrowRight size={12} className="inline" aria-hidden="true" /></Link>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {fr.filieres.chooser.universite.universityPrograms.map((program) => (
                <article key={program.title} className="card card-hover flex h-full flex-col p-[16px]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary"><GraduationCap size={16} aria-hidden="true" /></span>
                  <h3 title={program.title} className="text-ellipsis-1 mt-3 font-title text-base font-semibold text-text">{program.title}</h3>
                  <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{program.copy}</p>
                  <Link to="/ressources" className="mt-2 inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-primary">
                    {fr.common.seeMore} <ArrowRight size={11} aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          </section>

          <section className="rounded-card border border-line bg-surface-2 p-[16px] sm:p-5 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--serie-tech-soft)] text-[var(--serie-tech)]"><BriefcaseBusiness size={17} aria-hidden="true" /></span>
                <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.filieres.chooser.universite.proLabel}</h2>
              </div>
              <Link to="/filieres/technologiques" className="btn btn-secondary btn-sm !min-h-[44px] lg:!min-h-[38px]">{fr.filieres.chooser.universite.proCta}</Link>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">{fr.filieres.chooser.universite.proNote}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {fr.filieres.chooser.universite.proPrograms.map((program) => (
                <div key={program.title} className="rounded-xl border border-line bg-surface p-[12px]">
                  <p className="font-title text-sm font-semibold text-text">{program.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted">{program.copy}</p>
                </div>
              ))}
            </div>
          </section>

          <div className="flex flex-wrap gap-[8px]">
            <Link to="/chat" className="btn btn-primary btn-sm !min-h-[44px] lg:!min-h-[38px]">{fr.filieres.chooser.universite.askCta}</Link>
            <Link to="/filieres/comparateur" className="btn btn-secondary btn-sm !min-h-[44px] lg:!min-h-[38px]"><Columns3 size={14} aria-hidden="true" /> {fr.filieres.compareCta}</Link>
          </div>
        </div>
      )}
    </div>
  )
}
