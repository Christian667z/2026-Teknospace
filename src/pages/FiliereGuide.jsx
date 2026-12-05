/* Guide « Choisir de façon responsable » : checklist interactive et questions.
   MODIFIER ICI : les étapes viennent de filieres.json (guide_choix). */
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardList,
  Info,
  MessageCircle,
  Printer,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import FilieresSubnav from '../components/FilieresSubnav'
import DisclaimerBanner from '../components/DisclaimerBanner'
import Badge from '../components/Badge'
import ExpandableItems from '../components/ExpandableItems'
import ExpandableText from '../components/ExpandableText'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'

export default function FiliereGuide() {
  const { checklist, toggleChecklistItem, resetChecklist, addToast, comparedSeriesIds, series, filieresData } = useApp()
  const steps = filieresData.guide_choix.etapes
  const done = steps.filter((step) => checklist.includes(step.id)).length
  const percent = steps.length > 0 ? Math.round((done / steps.length) * 100) : 0
  const selectedSeries = comparedSeriesIds.map((id) => series.find((item) => item.id === id)).filter(Boolean)

  const handleReset = () => {
    resetChecklist()
    addToast(fr.filieres.guide.resetDone, 'info')
  }

  return (
    <div className="page-container py-7 md:py-9">
      <PageHeader
        eyebrow={fr.filieres.guide.eyebrow}
        title={fr.filieres.guide.title}
        copy={fr.filieres.guide.copy}
        actions={
          <>
            <Badge tone="primary"><ClipboardList size={11} aria-hidden="true" /> {fr.filieres.guide.checklistCount.replace('{done}', done).replace('{total}', steps.length)}</Badge>
            <Link to="/filieres/guide/resume" className="btn btn-primary">
              <Printer size={15} aria-hidden="true" /> {fr.filieres.guide.summaryCta}
            </Link>
          </>
        }
      />
      <FilieresSubnav />
      <DisclaimerBanner tone="warning" className="mb-5">{fr.filieres.banner}</DisclaimerBanner>

      <section className="card mb-5 p-[16px] md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success">
              <CheckCircle2 size={17} aria-hidden="true" />
            </span>
            <div>
              <p className="font-title text-base font-semibold text-text">{fr.filieres.guide.checklist}</p>
              <p className="text-xs text-muted sm:text-sm">{fr.filieres.guide.stepOf.replace('{current}', done + 1 > steps.length ? steps.length : done + 1).replace('{total}', steps.length)}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-[10px]">
            <div className="h-2 w-28 overflow-hidden rounded-pill bg-surface-3 min-[380px]:w-36 sm:w-48">
              <span className="block h-full rounded-pill bg-success transition-all" style={{ width: `${percent}%` }} />
            </div>
            <span className="text-xs font-bold text-success">{percent}%</span>
            <button type="button" onClick={handleReset} className="btn btn-ghost btn-sm !min-h-[44px]" disabled={done === 0}>
              <RotateCcw size={13} aria-hidden="true" /> {fr.filieres.guide.reset}
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <ol className="space-y-3">
            {steps.map((step, index) => {
              const checked = checklist.includes(step.id)
              return (
                <li key={step.id} className={`card overflow-hidden transition-colors ${checked ? 'border-[var(--color-success)]' : ''}`}>
                  <div className="p-[16px] md:p-5">
                    <input
                      id={`checklist-${step.id}`}
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleChecklistItem(step.id)}
                      className="peer sr-only"
                    />
                    <label htmlFor={`checklist-${step.id}`} className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-accent)]">
                      <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-sm font-bold transition-colors ${checked ? 'border-success bg-success text-[var(--color-inverse)]' : 'border-[var(--color-border-strong)] bg-surface-2 text-muted'}`}>
                        {checked ? <Check size={16} aria-hidden="true" /> : index + 1}
                      </span>
                      <span className={`flex min-h-[44px] items-center font-title text-base font-semibold leading-snug ${checked ? 'text-success' : 'text-text'}`}>{step.titre}</span>
                    </label>
                    <div className="mt-2 pl-0 sm:pl-11">
                      <ExpandableText text={step.description} className="text-sm leading-relaxed text-muted" />
                      <div className="mt-2">
                        <ExpandableItems
                          items={step.actions}
                          className="flex flex-wrap gap-1.5"
                          renderItem={(action) => <span className="chip !py-1 !text-xs">{action}</span>}
                        />
                      </div>
                      <p className="mt-2 text-xs font-semibold text-muted">
                        {fr.filieres.guide.checklist} · {checked ? fr.common.done : fr.common.notStarted}
                      </p>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>

          <div className="mt-5 flex flex-col justify-between gap-3 rounded-card border border-[var(--color-primary-muted)] bg-primary-soft p-[16px] sm:flex-row sm:items-center sm:p-5">
            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-primary">
                <MessageCircle size={17} aria-hidden="true" />
              </span>
              <div>
                <p className="font-title text-base font-semibold text-text">{fr.filieres.guide.summaryCta}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{fr.filieres.guide.summaryCopy}</p>
              </div>
            </div>
            <Link to="/filieres/guide/resume" className="btn btn-primary btn-sm !min-h-[44px] shrink-0">{fr.common.see} <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>

        <aside className="space-y-4">
          <section className="card p-[16px] sm:p-5">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-[var(--color-warning)]" aria-hidden="true" />
              <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.filieres.guide.questionsTitle}</h2>
            </div>
            <ExpandableItems
              items={filieresData.guide_choix.questions}
              className="mt-3 space-y-2"
              renderItem={(question, index) => (
                <span className="flex items-start gap-2 rounded-lg p-2 text-sm leading-relaxed text-text-soft">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-bold text-muted">{index + 1}</span>
                  {question}
                </span>
              )}
            />
          </section>

          <section className="card p-[16px] sm:p-5">
            <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.filieres.chooser.compareHint}</h2>
            {selectedSeries.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedSeries.map((item) => <span key={item.id} className="chip !bg-primary-soft !text-primary">{item.sigle}</span>)}
              </div>
            ) : (
              <p className="mt-1.5 text-sm text-muted">{fr.filieres.comparator.emptyCopy}</p>
            )}
            <Link to="/filieres/comparateur" className="btn btn-secondary btn-sm !min-h-[44px] mt-3 w-full">{fr.filieres.compareCta}</Link>
          </section>

          <div className="card p-[16px]">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-text"><Info size={14} className="shrink-0 text-info" aria-hidden="true" /> {fr.filieres.overview.disclaimerTitle}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{fr.filieres.oldNew.transitionCopy}</p>
            <Link to="/filieres/ancien-nouveau" className="mt-1 inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-primary">{fr.filieres.oldNew.eyebrow} →</Link>
          </div>

          <div className="rounded-xl border border-line bg-surface p-[14px] text-xs leading-relaxed text-muted">
            <Check size={12} className="mr-1 inline text-success" aria-hidden="true" />
            {fr.privacy.consent}
          </div>
        </aside>
      </div>
    </div>
  )
}
