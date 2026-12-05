/* « Mon parcours » : formulaire en 3 étapes (niveau, département, intérêts).
   Sauvegarde automatique dans AppContext (demoApi/localStorage ou serveur).
   MODIFIER ICI : les listes viennent de src/data/scoring.js. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  GraduationCap,
  Heart,
  MapPin,
  RotateCcw,
  Sparkles,
  Target,
  UserRound,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Badge from '../components/Badge'
import Modal from '../components/Modal'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import {
  PROFILE_CONSTRAINTS,
  PROFILE_DEPARTMENTS,
  PROFILE_GOALS,
  PROFILE_INTERESTS,
  PROFILE_LEVELS,
  normalizeProfileIds,
} from '../data/scoring'

const STEPS = ['level', 'department', 'interests']

function emptyForm() {
  return { level: '', department: '', commune: '', interests: [], goals: [], constraints: [] }
}

function formFromProfile(profile) {
  if (!profile) return emptyForm()
  const normalized = normalizeProfileIds(profile)
  return {
    level: profile.level || '',
    department: profile.department || '',
    commune: profile.commune || '',
    interests: normalized.interests,
    goals: normalized.goals,
    constraints: normalized.constraints,
  }
}

export default function MyPath() {
  const navigate = useNavigate()
  const { profile, updateProfile, addToast } = useApp()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(() => formFromProfile(profile))
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState(null)
  const [saveError, setSaveError] = useState('')
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)
  const dirtyRef = useRef(false)
  const initialisedRef = useRef(false)
  const lastSavedRef = useRef('')

  // Recharge le formulaire quand le profil serveur/démo arrive.
  useEffect(() => {
    if (!profile || initialisedRef.current) return
    initialisedRef.current = true
    const next = formFromProfile(profile)
    setForm(next)
    lastSavedRef.current = JSON.stringify(next)
  }, [profile])

  const save = useCallback(
    async (data) => {
      setSaving(true)
      setSaveError('')
      try {
        await updateProfile(data)
        lastSavedRef.current = JSON.stringify(data)
        setSavedAt(Date.now())
        return true
      } catch (error) {
        setSaveError(error.message || fr.path.saveError)
        return false
      } finally {
        setSaving(false)
      }
    },
    [updateProfile],
  )

  // Enregistrement automatique (anti-rebond) après chaque modification.
  useEffect(() => {
    if (!dirtyRef.current) return undefined
    if (JSON.stringify(form) === lastSavedRef.current) return undefined
    const timer = window.setTimeout(() => save(form), 700)
    return () => window.clearTimeout(timer)
  }, [form, save])

  const update = (patch) => {
    dirtyRef.current = true
    setForm((current) => ({ ...current, ...patch }))
  }

  const toggleList = (field, value) => {
    dirtyRef.current = true
    setForm((current) => {
      const list = current[field] || []
      return {
        ...current,
        [field]: list.includes(value) ? list.filter((item) => item !== value) : [...list, value],
      }
    })
  }

  const confirmReset = async () => {
    if (saving) return
    const empty = emptyForm()
    const ok = await save(empty)
    if (!ok) return
    dirtyRef.current = false
    setForm(empty)
    setStep(0)
    setResetConfirmOpen(false)
    addToast(fr.path.resetDone, 'info')
  }

  const progress = useMemo(() => Math.round(((step + 1) / STEPS.length) * 100), [step])
  const selectedInterests = form.interests.length

  return (
    <div className="page-container py-7 md:py-9">
      <PageHeader
        eyebrow={fr.path.eyebrow}
        title={fr.path.title}
        copy={fr.path.copy}
        actions={
          <>
            <Link
              to={`/chat?q=${encodeURIComponent('Aide-moi à clarifier mon parcours et trouve des établissements adaptés à ma commune.')}`}
              className="btn btn-secondary"
            >
              <Sparkles size={15} aria-hidden="true" /> Demander à Edupath AI
            </Link>
            <button type="button" onClick={() => { setStep(0); window.scrollTo({ top: 0, behavior: 'smooth' }) }} className="btn btn-secondary">
              <UserRound size={15} aria-hidden="true" /> {fr.path.editProfile}
            </button>
            <Link to="/mes-pistes" className="btn btn-primary">
              <Compass size={15} aria-hidden="true" /> {fr.path.seePistes}
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-4xl">
        <div className="card p-[16px] sm:p-5 md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-[8px]">
            <div className="flex flex-wrap items-center gap-[8px] text-xs font-semibold text-muted">
              <Badge tone="primary">{fr.path.stepOf.replace('{current}', String(step + 1))}</Badge>
              {saving ? <span>{fr.path.saving}</span> : savedAt ? <span className="text-success">{fr.path.saved}</span> : null}
            </div>
            <button type="button" onClick={() => setResetConfirmOpen(true)} className="btn btn-ghost btn-sm !min-h-[44px] !text-danger">
              <RotateCcw size={13} aria-hidden="true" /> {fr.path.reset}
            </button>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-pill bg-surface-3" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={fr.path.eyebrow}>
            <span className="block h-full rounded-pill bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>

          {saveError && <div className="alert alert-danger mt-3 font-medium" role="alert">{saveError}</div>}

          {/* Étape 1 — niveau */}
          {step === 0 && (
            <section className="mt-6" aria-labelledby="path-level-title">
              <div className="flex items-center gap-2">
                <GraduationCap size={18} className="shrink-0 text-primary" aria-hidden="true" />
                <h2 id="path-level-title" className="font-title text-lg font-semibold text-text sm:text-xl">{fr.path.stepLevel}</h2>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-muted">{fr.path.levelHint}</p>
              <div className="mt-4 grid grid-cols-1 gap-[8px] min-[380px]:grid-cols-2 sm:grid-cols-3">
                {PROFILE_LEVELS.map((item) => {
                  const active = form.level === item.id
                  return (
                    <button key={item.id} type="button" onClick={() => update({ level: item.id })} aria-pressed={active} className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-2 px-[14px] py-[10px] text-left text-sm font-semibold transition-colors ${active ? 'border-primary bg-primary-soft text-primary' : 'border-line bg-surface text-text hover:border-primary-muted'}`}>
                      {item.label}
                      {active && <Check size={15} className="shrink-0" aria-hidden="true" />}
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          {/* Étape 2 — département */}
          {step === 1 && (
            <section className="mt-6" aria-labelledby="path-dept-title">
              <div className="flex items-center gap-2">
                <MapPin size={18} className="shrink-0 text-primary" aria-hidden="true" />
                <h2 id="path-dept-title" className="font-title text-lg font-semibold text-text sm:text-xl">{fr.path.stepDept}</h2>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-muted">{fr.path.deptHint}</p>
              <div className="mt-4 grid grid-cols-1 gap-[8px] min-[380px]:grid-cols-2 sm:grid-cols-3">
                {PROFILE_DEPARTMENTS.map((item) => {
                  const active = form.department === item.id
                  return (
                    <button key={item.id} type="button" onClick={() => update({ department: item.id })} aria-pressed={active} className={`min-h-[48px] rounded-xl border-2 px-[12px] py-[10px] text-sm font-semibold transition-colors ${active ? 'border-primary bg-primary-soft text-primary' : 'border-line bg-surface text-text hover:border-primary-muted'}`}>
                      {item.label}
                    </button>
                  )
                })}
              </div>
              <div className="mt-4 max-w-sm">
                <label htmlFor="path-commune" className="label">{fr.path.commune}</label>
                <input id="path-commune" className="input" value={form.commune} onChange={(event) => update({ commune: event.target.value })} placeholder={fr.path.communePlaceholder} />
              </div>
            </section>
          )}

          {/* Étape 3 — intérêts, objectif, contraintes */}
          {step === 2 && (
            <section className="mt-6" aria-labelledby="path-interests-title">
              <div className="flex items-center gap-2">
                <Heart size={18} className="shrink-0 text-primary" aria-hidden="true" />
                <h2 id="path-interests-title" className="font-title text-lg font-semibold text-text sm:text-xl">{fr.path.stepInterests}</h2>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-muted">{fr.path.interestsHint}</p>

              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-muted">{fr.path.interestsLabel}</p>
              <div className="mt-2 flex flex-wrap gap-[8px]">
                {PROFILE_INTERESTS.map((item) => {
                  const active = form.interests.includes(item.id)
                  return (
                    <button key={item.id} type="button" onClick={() => toggleList('interests', item.id)} aria-pressed={active} className={`chip min-h-[42px] !py-2 ${active ? 'chip-active' : 'hover:border-primary-muted'}`}>
                      {active && <Check size={11} aria-hidden="true" />} {item.label}
                    </button>
                  )
                })}
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted"><Target size={12} aria-hidden="true" /> {fr.path.goal}</p>
                  <div className="mt-2 space-y-1.5">
                    {PROFILE_GOALS.map((item) => {
                      const active = form.goals.includes(item.id)
                      return (
                        <button key={item.id} type="button" onClick={() => toggleList('goals', item.id)} aria-pressed={active} className={`flex min-h-[44px] w-full items-center gap-2 rounded-lg border px-[12px] py-[10px] text-left text-sm ${active ? 'border-primary bg-primary-soft text-primary' : 'border-line bg-surface text-text-soft hover:border-primary-muted'}`}>
                          <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${active ? 'border-primary bg-primary text-on-primary' : 'border-[var(--color-border-strong)]'}`}>{active && <Check size={10} aria-hidden="true" />}</span>
                          {item.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted"><Sparkles size={12} aria-hidden="true" /> {fr.path.constraints}</p>
                  <div className="mt-2 space-y-1.5">
                    {PROFILE_CONSTRAINTS.map((item) => {
                      const active = form.constraints.includes(item.id)
                      return (
                        <button key={item.id} type="button" onClick={() => toggleList('constraints', item.id)} aria-pressed={active} className={`flex min-h-[44px] w-full items-center gap-2 rounded-lg border px-[12px] py-[10px] text-left text-sm ${active ? 'border-primary bg-primary-soft text-primary' : 'border-line bg-surface text-text-soft hover:border-primary-muted'}`}>
                          <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${active ? 'border-primary bg-primary text-on-primary' : 'border-[var(--color-border-strong)]'}`}>{active && <Check size={10} aria-hidden="true" />}</span>
                          {item.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {selectedInterests === 0 && <div className="alert alert-warning mt-4" role="status">{fr.pistes.needsProfile}</div>}
            </section>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-between gap-[8px] border-t border-line pt-4">
            <div>
              {step > 0 && (
                <button type="button" onClick={() => setStep((current) => current - 1)} className="btn btn-ghost min-h-[44px]">
                  <ChevronLeft size={15} aria-hidden="true" /> {fr.path.previous}
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-[8px]">
              {step < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await save(form)
                    if (ok) {
                      setStep((current) => current + 1)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }
                  }}
                  className="btn btn-primary min-h-[44px]"
                  disabled={saving || (step === 0 && !form.level)}
                >
                  {fr.path.next} <ChevronRight size={15} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await save(form)
                    if (ok) navigate('/mes-pistes')
                  }}
                  className="btn btn-primary min-h-[44px]"
                  disabled={saving}
                >
                  {fr.path.seePistes} <ArrowRight size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={resetConfirmOpen}
        onClose={() => !saving && setResetConfirmOpen(false)}
        title={fr.path.reset}
        description={fr.path.resetConfirm}
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setResetConfirmOpen(false)} disabled={saving}>
              {fr.common.cancel}
            </button>
            <button type="button" className="btn btn-danger" onClick={confirmReset} disabled={saving}>
              {saving ? fr.path.saving : fr.common.confirm}
            </button>
          </>
        }
      />
    </div>
  )
}
