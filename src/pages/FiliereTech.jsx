/* Séries technologiques annoncées : cinq cartes, statut et limite documentaire.
   MODIFIER ICI : aucune affirmation sur l’ouverture d’une série dans une école. */
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  GitCompareArrows,
  Info,
  Megaphone,
  ShieldCheck,
  TriangleAlert,
  Wrench,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import FilieresSubnav from '../components/FilieresSubnav'
import Badge from '../components/Badge'
import DisclaimerBanner from '../components/DisclaimerBanner'
import ExpandableItems from '../components/ExpandableItems'
import ExpandableText from '../components/ExpandableText'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { seriesStyle } from '../lib/display'

export default function FiliereTech() {
  const { series, comparedSeriesIds, toggleComparedSeries, addToast } = useApp()
  const techSeries = series.filter((item) => item.type === 'technologique')

  return (
    <div className="page-container py-7 md:py-9">
      <PageHeader
        eyebrow={fr.filieres.series.tech.eyebrow}
        title={fr.filieres.series.tech.title}
        copy={fr.filieres.series.tech.copy}
        actions={
          <>
            <Badge tone="accent" icon="announced">{fr.filieres.series.tech.status}</Badge>
            <Link to="/filieres/comparateur" className="btn btn-secondary !min-h-[44px]"><GitCompareArrows size={16} aria-hidden="true" /> {fr.filieres.compareCta}</Link>
          </>
        }
      />
      <FilieresSubnav />
      <DisclaimerBanner tone="warning" className="mb-4">{fr.filieres.banner}</DisclaimerBanner>

      <section className="mb-5 overflow-hidden rounded-card border border-[var(--color-warning)] bg-warning-soft">
        <div className="flex flex-col gap-4 p-[16px] sm:p-5 md:flex-row md:items-start">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface text-[var(--color-warning)]">
            <Megaphone size={20} aria-hidden="true" />
          </span>
          <div className="flex-1">
            <h2 className="font-title text-lg font-semibold text-[var(--color-warning)] sm:text-xl">{fr.filieres.series.tech.limitTitle}</h2>
            <ExpandableText text={fr.filieres.series.tech.limitCopy} className="mt-1 text-sm leading-relaxed text-[var(--color-warning)]" />
            <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-[var(--color-warning)]">
              <TriangleAlert size={14} className="shrink-0" aria-hidden="true" /> {fr.filieres.series.tech.noSchool}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {techSeries.map((item) => {
          const isCompared = comparedSeriesIds.includes(item.id)
          return (
            <article key={item.id} className="card card-hover relative flex h-full flex-col overflow-hidden p-[16px] sm:p-5" style={seriesStyle(item)}>
              <div className="absolute inset-x-0 top-0 h-1.5 bg-[var(--serie-tech)]" aria-hidden="true" />
              <div className="flex flex-wrap items-start justify-between gap-2 pt-1">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--serie-tech-soft)] font-title text-sm font-bold text-[var(--serie-tech)]">
                  {item.sigle}
                </span>
                <Badge tone="accent" icon="announced">{fr.filieres.series.statusAnnounced}</Badge>
              </div>
              <h2 className="mt-4 font-title text-base font-semibold leading-snug text-text sm:text-lg">{item.nom}</h2>
              <ExpandableText text={item.phrase} className="mt-1 text-sm leading-relaxed text-muted" />

              <div className="mt-3">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.filieres.series.matieres}</p>
                <ExpandableItems
                  items={item.matieres_dominantes || []}
                  className="mt-1.5 flex flex-wrap gap-1.5"
                  renderItem={(matiere) => <span className="chip !py-1 !text-xs">{matiere}</span>}
                />
              </div>

              <div className="mt-3">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.filieres.comparator.rows.debouches}</p>
                <ExpandableItems
                  items={item.debouches || []}
                  className="mt-1 space-y-1"
                  renderItem={(debouche) => (
                    <span className="flex items-start gap-2 rounded-lg p-1.5 text-sm leading-relaxed text-text-soft">
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[var(--serie-tech)]" aria-hidden="true" />
                      {debouche}
                    </span>
                  )}
                />
              </div>

              <div className="mt-3 flex items-start gap-2 rounded-lg bg-surface-2 p-3">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
                <ExpandableText text={item.vigilance} className="text-sm leading-relaxed text-muted" />
              </div>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                <Link to={`/filieres/series/${item.id}`} className="btn btn-primary btn-sm !min-h-[44px]">{fr.filieres.series.tech.cardCta} <ArrowRight size={15} aria-hidden="true" /></Link>
                <button
                  type="button"
                  onClick={() => {
                    const allowed = toggleComparedSeries(item.id)
                    if (!allowed) addToast(fr.filieres.series.compareFull, 'info')
                  }}
                  className={`btn btn-sm !min-h-[44px] ${isCompared ? 'btn-secondary !border-primary !text-primary' : 'btn-ghost'}`}
                  aria-pressed={isCompared}
                >
                  {isCompared ? <Check size={13} aria-hidden="true" /> : null}
                  {isCompared ? fr.common.selected : fr.common.compare}
                </button>
              </div>
            </article>
          )
        })}
      </div>

      <section className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="card p-[16px] sm:p-5">
          <div className="flex items-center gap-2">
            <Wrench size={17} className="shrink-0 text-[var(--serie-tech)]" aria-hidden="true" />
            <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.filieres.series.tech.verifyTitle}</h2>
          </div>
          <ol className="mt-3 space-y-2 text-sm leading-relaxed text-text-soft">
            {fr.filieres.series.tech.verifySteps.map((step, index) => (
              <li key={step} className="flex items-start gap-2"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-bold text-muted">{index + 1}</span> {step}</li>
            ))}
          </ol>
        </div>

        <div className="space-y-3">
          <div className="card flex items-start gap-2.5 p-[16px] text-sm leading-relaxed text-muted">
            <Info size={17} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
            <span>{fr.filieres.series.tech.verifyNotice}</span>
          </div>
          <div className="card p-[16px]">
            <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.filieres.series.tech.moreTitle}</h2>
            <div className="mt-2 flex flex-col gap-1.5">
              <Link to="/filieres/sources" className="link-primary min-h-[44px]">{fr.filieres.sources.title}</Link>
              <Link to="/filieres/guide" className="link-primary min-h-[44px]">{fr.filieres.guideCta}</Link>
              <Link to="/chat" className="link-primary min-h-[44px]">{fr.filieres.series.pedagogique.cta}</Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link to="/evaluation" className="btn btn-primary !min-h-[44px] !whitespace-normal text-left">{fr.filieres.comparator.tryQuestions}</Link>
        <Link to="/filieres/comparateur" className="btn btn-secondary !min-h-[44px] !whitespace-normal">{fr.filieres.comparator.anotherSeries}</Link>
        <Link to="/edumaps" className="btn btn-secondary !min-h-[44px] !whitespace-normal">{fr.filieres.comparator.schools}</Link>
      </div>
    </div>
  )
}
