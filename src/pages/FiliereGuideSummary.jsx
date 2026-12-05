/* Résumé imprimable pour préparer une discussion avec un conseiller.
   MODIFIER ICI : ajoutez ou retirez des rubriques dans le bloc imprimable. */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, Info, Printer, Save, ShieldCheck } from 'lucide-react'
import FilieresSubnav from '../components/FilieresSubnav'
import DisclaimerBanner from '../components/DisclaimerBanner'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { toDateLabel } from '../lib/search'

export default function FiliereGuideSummary() {
  const { profile, updateProfile, addToast, checklist, comparedSeriesIds, series, isDemo, filieresData } = useApp()
  const [school, setSchool] = useState(() => profile?.school || '')
  const [notes, setNotes] = useState(() => profile?.academicNotes || '')
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const steps = filieresData.guide_choix.etapes
  const checkedSteps = steps.filter((step) => checklist.includes(step.id))
  const selectedSeries = comparedSeriesIds.map((id) => series.find((item) => item.id === id)).filter(Boolean)
  const levelLabel = fr.onboarding.levels.find((item) => item.id === profile?.level)?.label

  useEffect(() => {
    if (dirty || !profile) return
    setSchool(profile.school || '')
    setNotes(profile.academicNotes || '')
  }, [profile, dirty])

  const saveSummaryFields = async (showFeedback = true) => {
    if (saving) return
    setSaving(true)
    try {
      await updateProfile({ school: school.trim(), academicNotes: notes.trim() })
      setDirty(false)
      if (showFeedback) addToast(fr.profile.saved)
    } catch (error) {
      if (showFeedback) addToast(error?.message || fr.path.saveError, 'danger')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-container py-7 md:py-9">
      <div className="no-print">
        <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <p className="eyebrow">{fr.filieres.guide.summaryEyebrow}</p>
            <h1 className="mt-2 font-title text-2xl font-bold tracking-tight text-text min-[380px]:text-3xl sm:text-4xl lg:text-5xl">{fr.filieres.guide.summaryTitle}</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-base">{fr.filieres.guide.summaryCopy}</p>
          </div>
          <div className="flex flex-wrap gap-[8px]">
            <Link to="/filieres/guide" className="btn btn-secondary !min-h-[44px]"><ArrowLeft size={15} aria-hidden="true" /> {fr.filieres.guide.backGuide}</Link>
            <button type="button" onClick={() => saveSummaryFields(true)} disabled={saving} className="btn btn-secondary !min-h-[44px]"><Save size={15} aria-hidden="true" /> {fr.profile.save}</button>
            <button type="button" onClick={() => window.print()} className="btn btn-primary !min-h-[44px]"><Printer size={15} aria-hidden="true" /> {fr.filieres.guide.print}</button>
          </div>
        </div>
        <FilieresSubnav />
        <DisclaimerBanner tone="warning" className="mb-5">{fr.filieres.banner}</DisclaimerBanner>

        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="summary-school" className="label">{fr.filieres.guide.summarySchool}</label>
            <input
              id="summary-school"
              className="input"
              value={school}
              onChange={(event) => {
                setDirty(true)
                setSchool(event.target.value)
              }}
              onBlur={() => dirty && saveSummaryFields(false)}
              placeholder={fr.filieres.guide.schoolPlaceholder}
            />
          </div>
          <div>
            <label htmlFor="summary-notes" className="label">{fr.filieres.guide.saveNotes}</label>
            <input
              id="summary-notes"
              className="input"
              value={notes}
              onChange={(event) => {
                setDirty(true)
                setNotes(event.target.value)
              }}
              onBlur={() => dirty && saveSummaryFields(false)}
              placeholder={fr.filieres.guide.notesPlaceholder}
            />
          </div>
        </div>
        <p className="mb-4 flex items-center gap-1.5 text-xs text-muted sm:text-sm">
          <Info size={13} aria-hidden="true" /> {fr.filieres.guide.generated} · {fr.common.generated}
        </p>
      </div>

      <article className="print-sheet card mx-auto max-w-3xl p-[16px] sm:p-6 md:p-9">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[var(--color-primary)] pb-5">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">{fr.app.name} · {fr.filieres.guide.summaryEyebrow}</p>
            <h2 className="mt-2 font-title text-xl font-bold text-text sm:text-2xl">{fr.filieres.guide.summaryTitle}</h2>
            <p className="mt-1 text-xs text-muted sm:text-sm">{fr.filieres.guide.generated} {toDateLabel(new Date().toISOString())}</p>
          </div>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft font-title text-xs font-bold text-primary">EP</span>
        </header>

        {isDemo && <p className="alert alert-warning mt-3">{fr.common.demo}. {fr.dashboard.demoText}</p>}

        <section className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.filieres.guide.summaryName}</p>
            <p className="mt-1 text-sm font-semibold text-text sm:text-base">{profile?.firstName || fr.profile.guest}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.filieres.guide.summaryLevel}</p>
            <p className="mt-1 text-sm font-semibold text-text sm:text-base">{levelLabel || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.filieres.guide.summarySchool}</p>
            <p className="mt-1 text-sm text-text sm:text-base">{school || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.filieres.guide.summaryInterests}</p>
            <p className="mt-1 text-sm leading-relaxed text-text sm:text-base">{(profile?.interests || []).join(' · ') || '—'}</p>
          </div>
        </section>

        <section className="mt-5 border-t border-line pt-4">
          <h3 className="font-title text-base font-semibold text-text">{fr.filieres.guide.summaryCompared}</h3>
          {selectedSeries.length > 0 ? (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {selectedSeries.map((item) => (
                <div key={item.id} className="rounded-lg border border-line p-2.5">
                  <p className="text-sm font-semibold text-text">{item.sigle} — {item.nom}</p>
                  <p className="mt-0.5 text-xs text-muted">{item.matieres_dominantes?.slice(0, 3).join(' · ')}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-sm text-muted">{fr.filieres.guide.summaryNoCompare}</p>
          )}
        </section>

        <section className="mt-4 border-t border-line pt-4">
          <h3 className="font-title text-base font-semibold text-text">{fr.filieres.guide.summaryChecklist}</h3>
          {checkedSteps.length > 0 ? (
            <ul className="mt-2 space-y-1">
              {checkedSteps.map((step) => (
                <li key={step.id} className="flex items-start gap-1.5 text-sm leading-relaxed text-text-soft">
                  <Check size={13} className="mt-0.5 shrink-0 text-success" aria-hidden="true" /> {step.titre}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-muted">{fr.filieres.guide.summaryNoChecklist}</p>
          )}
        </section>

        <section className="mt-4 border-t border-line pt-4">
          <h3 className="font-title text-base font-semibold text-text">{fr.filieres.guide.summaryQuestions}</h3>
          <ol className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {filieresData.guide_choix.questions.map((question, index) => (
              <li key={question} className="flex items-start gap-1.5 text-sm leading-relaxed text-text-soft">
                <span className="font-semibold text-muted">{index + 1}.</span> {question}
              </li>
            ))}
          </ol>
        </section>

        {notes && (
          <section className="mt-4 border-t border-line pt-4">
            <h3 className="font-title text-base font-semibold text-text">{fr.filieres.guide.saveNotes}</h3>
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-text-soft">{notes}</p>
          </section>
        )}

        <footer className="mt-5 flex items-start gap-2 border-t border-line pt-4 text-xs leading-relaxed text-muted">
          <ShieldCheck size={13} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
          <span>{fr.filieres.banner} {fr.filieres.comparator.fixedNote}</span>
        </footer>
      </article>

      <div className="no-print mt-4 mx-auto max-w-3xl">
        <DisclaimerBanner>
          {fr.privacy.sharingCopy}
        </DisclaimerBanner>
      </div>
    </div>
  )
}
