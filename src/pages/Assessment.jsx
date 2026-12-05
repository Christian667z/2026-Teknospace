/* Questionnaire d’orientation en 5 étapes.
   Les poids sont dans src/data/scoring.js. Le résultat n’est jamais un verdict.
   MODIFIER ICI : questions dans fr.assessment.questions. */
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  ChevronLeft,
  Code2,
  Compass,
  FlaskConical,
  Globe2,
  GraduationCap,
  Hammer,
  HeartPulse,
  Languages,
  Leaf,
  Megaphone,
  MessageCircle,
  Palette,
  RotateCcw,
  Scale,
  School,
  Sigma,
  Sparkles,
  Users,
  Cpu,
} from 'lucide-react'
import Badge from '../components/Badge'
import DisclaimerBanner from '../components/DisclaimerBanner'
import PageHeader from '../components/PageHeader'
import Select from '../components/ui/Select'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { constraintReasons, isSeriesLevel, scoreSeries, scoreStudyTracks } from '../data/scoring'
import { seriesStyle } from '../lib/display'
import { safeHttpUrl } from '../lib/url'
import ResourceCard from '../components/ResourceCard'

const ICONS = {
  sigma: Sigma,
  flask: FlaskConical,
  book: BookOpen,
  globe: Globe2,
  chart: BarChart3,
  code: Code2,
  languages: Languages,
  palette: Palette,
  heart: HeartPulse,
  cpu: Cpu,
  briefcase: BriefcaseBusiness,
  users: Users,
  leaf: Leaf,
  megaphone: Megaphone,
  scale: Scale,
  hammer: Hammer,
}

const QUESTION_ORDER = ['subjects', 'interests', 'goals', 'constraints', 'region']
const MULTI_QUESTIONS = ['subjects', 'interests', 'constraints']

/* Carrières cibles proposées selon la piste dominante. */
const CAREERS_BY_TRACK = {
  sante: ['Médecin', 'Infirmier(ère)', 'Pharmacien(ne)', 'Technicien(ne) de laboratoire'],
  numerique: ['Ingénieur(e) logiciel', 'Développeur(se) web', 'Data analyst', 'Technicien(ne) réseau'],
  gestion: ['Gestionnaire', 'Comptable', 'Entrepreneur(e)', 'Analyste financier(ère)'],
  education: ['Enseignant(e)', 'Traducteur(trice)', 'Journaliste', 'Conseiller(ère) pédagogique'],
  terrain: ['Ingénieur(e) civil', 'Agronome', 'Technicien(ne) environnement', 'Chef(fe) de chantier'],
  'sciences-sociales': ['Juriste / Avocat(e)', 'Administrateur(trice)', 'Analyste politique', 'Journaliste'],
  financement: ['Formation à financer', 'Bourse à préparer', 'Projet d’études'],
}

const EMPTY_ANSWERS = {
  subjects: [],
  interests: [],
  goal: '',
  constraints: [],
  region: '',
}

export default function Assessment() {
  const navigate = useNavigate()
  const {
    profile,
    updateProfile,
    resources,
    assessment,
    saveAssessmentResult,
    resetAssessment,
    setComparedSeriesSelection,
    savedSeriesIds,
    toggleSavedSeries,
    addToast,
    series,
  } = useApp()

  const [level, setLevel] = useState(profile?.level || 'ns3')
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState(assessment?.answers || EMPTY_ANSWERS)
  const [error, setError] = useState('')
  const [showResults, setShowResults] = useState(Boolean(assessment))
  const [result, setResult] = useState(null)
  const [justFinished, setJustFinished] = useState(false)

  const questionKey = QUESTION_ORDER[step]
  const question = fr.assessment.questions[questionKey]
  const isMulti = MULTI_QUESTIONS.includes(questionKey)
  const progress = showResults ? 100 : Math.round(((step + 1) / QUESTION_ORDER.length) * 100)
  const resultData = result || assessment
  const seriesMode = isSeriesLevel(resultData?.level || level)

  const computedMatches = useMemo(() => {
    if (!resultData?.answers) return []
    return scoreSeries(resultData.answers)
  }, [resultData])

  const computedTracks = useMemo(() => {
    if (!resultData?.answers) return []
    return scoreStudyTracks(resultData.answers, resources)
  }, [resultData, resources])

  /* Plan d’action universitaire : carrières, universités, préparation et
     prérequis Bac, calculés à partir de la première piste et du catalogue. */
  const admissionPlan = useMemo(() => {
    if (!computedTracks.length) return null
    const track = computedTracks[0]
    const keywords = (track.keywords || []).map((keyword) => String(keyword).toLowerCase())
    const matches = (resource) => {
      const haystack = `${resource.title} ${resource.summary} ${resource.subcategory} ${(resource.tags || []).join(' ')}`.toLowerCase()
      return keywords.length === 0 || keywords.some((keyword) => haystack.includes(keyword))
    }

    const universities = resources
      .filter(
        (resource) =>
          resource.category === 'universites' &&
          !/MSPP|MENFP|minist[èe]re|programmes? nationaux/i.test(resource.title),
      )
      .map((resource) => ({
        resource,
        score:
          (matches(resource) ? 2 : 0) +
          (resource.requiresEntranceExam || resource.bacPointsRequired ? 1 : 0),
      }))
      .sort((a, b) => b.score - a.score || a.resource.title.localeCompare(b.resource.title, 'fr'))
      .slice(0, 3)
      .map((entry) => entry.resource)

    const targeted = resources.filter((resource) => resource.category === 'en-ligne' && matches(resource))
    const fallbackCourses = resources.filter(
      (resource) => resource.category === 'en-ligne' && !targeted.some((item) => item.id === resource.id),
    )
    const preparation = [...targeted, ...fallbackCourses].slice(0, 2)

    const prerequisites = [...new Set(
      universities.flatMap((university) => {
        const matieres = university.bacPointsRequired?.matieres
        if (Array.isArray(matieres)) return matieres
        return matieres ? [matieres] : []
      }),
    )]

    return {
      careers: CAREERS_BY_TRACK[track.id] || [track.title],
      universities,
      preparation,
      prerequisites,
    }
  }, [computedTracks, resources])

  const constraints = resultData?.answers ? constraintReasons(resultData.answers) : []

  const currentSelected = () => {
    if (questionKey === 'goals') return answers.goal ? [answers.goal] : []
    if (questionKey === 'region') return answers.region ? [answers.region] : []
    return answers[questionKey] || []
  }

  const toggleAnswer = (optionId) => {
    setError('')
    if (isMulti) {
      setAnswers((current) => {
        const currentList = current[questionKey] || []
        let nextList
        if (currentList.includes(optionId)) {
          nextList = currentList.filter((item) => item !== optionId)
        } else {
          if (questionKey === 'constraints' && optionId === 'aucune') nextList = ['aucune']
          else if (questionKey === 'constraints') nextList = [...currentList.filter((item) => item !== 'aucune'), optionId]
          else if (questionKey === 'subjects' && currentList.length >= 4) {
            setError(fr.assessment.maxSubjects)
            return current
          } else nextList = [...currentList, optionId]
        }
        return { ...current, [questionKey]: nextList }
      })
    } else if (questionKey === 'goals') {
      setAnswers((current) => ({ ...current, goal: optionId }))
    } else {
      setAnswers((current) => ({ ...current, region: optionId }))
    }
  }

  const next = () => {
    setError('')
    const selected = currentSelected()
    if (selected.length === 0) {
      setError(isMulti ? fr.assessment.required : fr.assessment.singleRequired)
      return
    }
    if (step < QUESTION_ORDER.length - 1) {
      setStep((current) => current + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    const matches = scoreSeries(answers)
    const tracks = scoreStudyTracks(answers, resources)
    const payload = {
      completedAt: new Date().toISOString(),
      level,
      answers,
      isSeriesLevel: isSeriesLevel(level),
      matches,
      studyTracks: tracks.map((track) => ({
        id: track.id,
        title: track.title,
        copy: track.copy,
        reasons: track.reasons,
        resourceIds: track.resources.map((resource) => resource.id),
      })),
    }
    saveAssessmentResult(payload)
    setResult(payload)
    setShowResults(true)
    setJustFinished(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const restart = () => {
    setShowResults(false)
    setJustFinished(false)
    setResult(null)
    setStep(0)
    setError('')
    resetAssessment()
  }

  const selectLevel = (nextLevel) => {
    setLevel(nextLevel)
    Promise.resolve(updateProfile({ level: nextLevel })).catch((err) => {
      addToast(err?.message || 'Impossible de mettre à jour le niveau.', 'danger')
    })
  }

  const compareTop = () => {
    const ids = seriesMode
      ? computedMatches.slice(0, 3).map((match) => match.id)
      : ['svt', 'smp', 'ses']
    setComparedSeriesSelection(ids)
    addToast(fr.assessment.compareAdded, 'success')
    navigate('/filieres/comparateur')
  }

  const topResources = useMemo(() => {
    if (!resultData?.answers || seriesMode) return []
    const ids = (resultData.studyTracks || []).flatMap((track) => track.resourceIds || []).slice(0, 3)
    return ids.map((id) => resources.find((resource) => resource.id === id)).filter(Boolean)
  }, [resultData, resources, seriesMode])

  /* ====================== VUE RÉSULTATS ====================== */
  if (showResults && resultData) {
    return (
      <div className="page-container py-7 md:py-9">
        <PageHeader
          eyebrow={fr.assessment.resultsEyebrow}
          title={fr.assessment.resultsTitle}
          copy={fr.assessment.resultsCopy}
          actions={
            <>
              <button type="button" onClick={compareTop} className="btn btn-primary">
                <Compass size={16} aria-hidden="true" /> {fr.assessment.compareCta}
              </button>
              <button type="button" onClick={restart} className="btn btn-secondary">
                <RotateCcw size={15} aria-hidden="true" /> {fr.assessment.restart}
              </button>
            </>
          }
        >
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone="neutral">
              <GraduationCap size={12} aria-hidden="true" /> {fr.assessment.currentLevel} : {fr.onboarding.levels.find((item) => item.id === (resultData.level || level))?.label || '—'}
            </Badge>
            {justFinished && <Badge tone="success" icon="success">{fr.assessment.savedResult}</Badge>}
            <Badge tone="primary" icon="info">{fr.assessment.notVerdict}</Badge>
          </div>
        </PageHeader>

        <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="section-title">
                  {seriesMode ? fr.assessment.resultsForSeries : fr.assessment.resultsForStudies}
                </h2>
                <p className="mt-1 text-sm text-muted">{fr.assessment.disclaimer}</p>
              </div>
            </div>

            {seriesMode ? (
              computedMatches.slice(0, 3).map((match, index) => {
                const seriesItem = series.find((item) => item.id === match.id)
                const isSaved = savedSeriesIds.includes(match.id)
                return (
                  <article key={match.id} className="card overflow-hidden" style={seriesStyle(seriesItem || { id: match.id })}>
                    <div className="h-1.5" style={{ background: 'var(--series-color)' }} aria-hidden="true" />
                    <div className="p-[16px] sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-title text-sm font-bold" style={{ background: 'var(--series-soft)', color: 'var(--series-color)' }}>
                            {match.sigle}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-title text-base font-semibold text-text sm:text-lg">{match.nom}</h3>
                              {index === 0 && <Badge tone="accent" icon="demo">{fr.assessment.topPick}</Badge>}
                            </div>
                            <p className="mt-0.5 text-sm text-muted">{seriesItem?.phrase}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-title text-base font-bold tabular-nums" style={{ color: 'var(--series-color)' }}>{match.score}%</p>
                          <p className="text-xs uppercase tracking-wider text-muted">{fr.assessment.match}</p>
                        </div>
                      </div>
                      <div className="mt-4 h-2 overflow-hidden rounded-pill bg-surface-3">
                        <span className="block h-full rounded-pill" style={{ width: `${match.score}%`, background: 'var(--series-color)' }} />
                      </div>
                      <div className="mt-4 rounded-xl bg-surface-2 p-[12px]">
                        <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.assessment.why}</p>
                        <ul className="mt-1.5 space-y-1">
                          {match.reasons.map((reason) => (
                            <li key={reason} className="flex items-start gap-1.5 text-sm leading-relaxed text-text-soft">
                              <CheckCircle2 size={13} className="mt-0.5 shrink-0" style={{ color: 'var(--series-color)' }} aria-hidden="true" />
                              {reason}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-[8px]">
                        <Link to={`/filieres/series/${match.id}`} className="btn btn-primary btn-sm !min-h-[44px] lg:!min-h-[38px]">{fr.assessment.seriesCta}</Link>
                        <button type="button" onClick={() => toggleSavedSeries(match.id)} className={`btn btn-sm !min-h-[44px] lg:!min-h-[38px] ${isSaved ? 'btn-secondary !border-primary !text-primary' : 'btn-secondary'}`}>
                          {isSaved ? <BookmarkCheckIcon /> : null} {isSaved ? fr.assessment.savedResult : fr.assessment.saveResult}
                        </button>
                        <Link to="/filieres/comparateur" className="btn btn-ghost btn-sm !min-h-[44px] lg:!min-h-[38px]">{fr.common.compare}</Link>
                      </div>
                    </div>
                  </article>
                )
              })
            ) : (
              computedTracks.map((track, index) => (
                <article key={track.id} className="card p-[16px] sm:p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      {index === 0 ? <Sparkles size={18} aria-hidden="true" /> : <BarChart3 size={18} aria-hidden="true" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-title text-base font-semibold text-text sm:text-lg">{track.title}</h3>
                        {index === 0 && <Badge tone="accent" icon="demo">{fr.assessment.topPick}</Badge>}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{track.copy}</p>
                      <div className="mt-3 flex items-start gap-1.5 text-sm text-text-soft">
                        <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
                        <span><strong>{fr.assessment.why}</strong> {track.reasons[0]}</span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-[6px]">
                        {track.resources.slice(0, 3).map((resource) => (
                          <Link key={resource.id} to={`/ressources/${resource.id}`} className="chip !bg-surface-2 hover:!border-primary-muted">
                            {resource.title.length > 36 ? `${resource.title.slice(0, 36)}…` : resource.title}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              ))
            )}

            {admissionPlan && (
              <section className="card overflow-hidden" aria-label={fr.assessment.planTitle}>
                <div className="border-b border-line bg-primary-soft px-[16px] py-[14px] sm:px-5 sm:py-4">
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-primary"><School size={18} aria-hidden="true" /></span>
                    <div>
                      <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.assessment.planTitle}</h2>
                      <p className="mt-1 text-sm leading-relaxed text-text-soft">{fr.assessment.planCopy}</p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 p-[16px] sm:p-5 md:grid-cols-2">
                  <div className="rounded-xl border border-line bg-surface-2 p-[14px] sm:p-[16px]">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.assessment.planCareers}</p>
                    <div className="mt-2 flex flex-wrap gap-[6px]">
                      {admissionPlan.careers.map((career) => <span key={career} className="chip !bg-surface !text-xs">{career}</span>)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-line bg-surface-2 p-[14px] sm:p-[16px]">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.assessment.planUniversities}</p>
                    <ul className="mt-2 space-y-2">
                      {admissionPlan.universities.length === 0 && <li className="text-sm leading-relaxed text-muted">{fr.assessment.planNoUniversity}</li>}
                      {admissionPlan.universities.map((university) => (
                        <li key={university.id} className="rounded-lg border border-line bg-surface p-[10px]">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <Link to={`/ressources/${university.id}`} className="min-w-0 flex-1 text-sm font-semibold leading-snug text-text hover:text-primary">{university.title}</Link>
                            <Badge tone={university.requiresEntranceExam ? 'warning' : 'success'} icon={university.requiresEntranceExam ? 'info' : 'success'}>
                              {university.requiresEntranceExam ? fr.assessment.planExamShort : fr.assessment.planNoExamShort}
                            </Badge>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-line bg-surface-2 p-[14px] sm:p-[16px]">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.assessment.planPreparation}</p>
                    <ul className="mt-2 space-y-2">
                      {admissionPlan.preparation.length === 0 && <li className="text-sm leading-relaxed text-muted">{fr.assessment.planPrepEmpty}</li>}
                      {admissionPlan.preparation.map((course) => {
                        const safeCourseUrl = safeHttpUrl(course.url)
                        return (
                          <li key={course.id}>
                            {safeCourseUrl ? (
                              <a href={safeCourseUrl} target="_blank" rel="noopener noreferrer" className="flex items-start gap-1.5 text-sm leading-snug text-primary hover:underline">
                                <BookOpen size={13} className="mt-0.5 shrink-0" aria-hidden="true" /> {course.title} <ArrowUpRight size={11} className="shrink-0" aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="flex items-start gap-1.5 text-sm leading-snug text-text-soft">
                                <BookOpen size={13} className="mt-0.5 shrink-0" aria-hidden="true" /> {course.title}
                              </span>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-line bg-surface-2 p-[14px] sm:p-[16px]">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.assessment.planPrerequisites}</p>
                    {admissionPlan.prerequisites.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-[6px]">
                        {admissionPlan.prerequisites.map((matiere) => <span key={matiere} className="chip !bg-surface !text-xs">{matiere}</span>)}
                      </div>
                    ) : null}
                    <p className="mt-2 text-sm leading-relaxed text-muted">{fr.assessment.planBacHint}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-[16px] py-[12px] sm:px-5">
                  <p className="text-xs text-muted sm:text-sm">{fr.assessment.disclaimer}</p>
                  <Link to="/chat" className="btn btn-primary btn-sm !min-h-[44px] lg:!min-h-[38px]">{fr.assessment.planAskCta}</Link>
                </div>
              </section>
            )}

            <DisclaimerBanner tone="warning">
              <strong>{fr.assessment.disclaimer}</strong> {fr.filieres.banner}
            </DisclaimerBanner>

            <div className="card flex flex-col justify-between gap-4 bg-primary-soft p-[16px] sm:p-5 md:flex-row md:items-center">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-primary">
                  <MessageCircle size={19} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.assessment.advisorTitle}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{fr.assessment.advisorCopy}</p>
                </div>
              </div>
              <Link to="/filieres/guide/resume" className="btn btn-secondary !min-h-[44px] shrink-0">{fr.assessment.advisorCta}</Link>
            </div>
          </div>

          <aside className="space-y-4">
            <section className="card p-[16px] sm:p-5">
              <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.assessment.criteria}</h2>
              <div className="mt-3 space-y-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.assessment.questions.subjects.title}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {(resultData.answers.subjects || []).map((id) => {
                      const option = fr.assessment.questions.subjects.options.find((item) => item.id === id)
                      return <span key={id} className="chip !py-0.5 !text-xs">{option?.label}</span>
                    })}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.assessment.questions.interests.title}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {(resultData.answers.interests || []).map((id) => {
                      const option = fr.assessment.questions.interests.options.find((item) => item.id === id)
                      return <span key={id} className="chip !py-0.5 !text-xs">{option?.label}</span>
                    })}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.assessment.questions.region.title}</p>
                  <p className="mt-1 text-sm text-text-soft">
                    {fr.assessment.questions.region.options.find((item) => item.id === resultData.answers.region)?.label}
                  </p>
                </div>
              </div>
            </section>

            {constraints.length > 0 && (
              <section className="card border-[var(--color-warning)] bg-warning-soft p-[16px]">
                <h2 className="font-title text-base font-semibold text-[var(--color-warning)] sm:text-lg">{fr.assessment.questionsToAsk}</h2>
                <ul className="mt-2 space-y-2">
                  {constraints.map((item) => (
                    <li key={item} className="flex items-start gap-1.5 text-sm leading-relaxed text-[var(--color-warning)]">
                      <CheckCircle2 size={12} className="mt-0.5 shrink-0" aria-hidden="true" /> {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="card p-[16px] sm:p-5">
              <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.assessment.askCounselor}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">{fr.assessment.advisorCopy}</p>
              <Link to="/filieres/guide" className="btn btn-secondary btn-sm !min-h-[44px] mt-3 w-full">{fr.filieres.guideCta}</Link>
              <button type="button" onClick={restart} className="btn btn-ghost btn-sm !min-h-[44px] mt-1 w-full">
                <RotateCcw size={13} aria-hidden="true" /> {fr.assessment.restart}
              </button>
            </section>
          </aside>
        </div>

        {!seriesMode && topResources.length > 0 && (
          <section className="mt-8 border-t border-line pt-7">
            <h2 className="section-title">{fr.assessment.moreResources}</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {topResources.map((resource) => <ResourceCard key={resource.id} resource={resource} compact />)}
            </div>
          </section>
        )}
      </div>
    )
  }

  /* ====================== QUESTIONNAIRE ====================== */
  return (
    <div className="page-container py-7 md:py-9">
      <PageHeader
        eyebrow={fr.assessment.eyebrow}
        title={fr.assessment.title}
        copy={fr.assessment.copy}
      >
        <div className="mt-4 flex flex-wrap items-center gap-[8px]">
          <span className="text-xs font-bold uppercase tracking-wider text-muted">{fr.assessment.currentLevel}</span>
          <Select
            value={level}
            onChange={selectLevel}
            options={fr.onboarding.levels.map((item) => ({ value: item.id, label: `${item.label} — ${item.detail}` }))}
            className="w-full sm:w-auto sm:max-w-[260px]"
            buttonClassName="!w-full sm:!w-auto !max-w-full !min-h-[44px] !py-1.5 !px-3 !text-sm"
            aria-label={fr.assessment.currentLevel}
          />
          {!profile?.onboardingComplete && (
            <Link to="/bienvenue" className="link-primary min-h-[40px] text-xs">{fr.profile.guest} →</Link>
          )}
        </div>
      </PageHeader>

      <div className="card mx-auto max-w-3xl overflow-hidden">
        <div className="border-b border-line bg-surface-2 px-[16px] py-[14px] sm:px-5 sm:py-4 md:px-7">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-muted">
            <span>{fr.assessment.stepCounter.replace('{current}', step + 1).replace('{total}', QUESTION_ORDER.length)}</span>
            <span>{progress}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-pill bg-surface-3" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={fr.assessment.progress}>
            <span className="block h-full rounded-pill bg-primary transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="px-[16px] py-[20px] sm:px-5 sm:py-6 md:px-7 md:py-8">
          <div className="animate-fade-in" key={questionKey}>
            <span className="eyebrow !text-xs">{fr.assessment.eyebrow}</span>
            <h2 className="mt-2 font-title text-xl font-bold leading-tight text-text sm:text-2xl">{question.title}</h2>
            <p className="mt-1.5 text-sm text-muted sm:text-base">{question.hint}</p>

            <div
              className={`mt-5 grid gap-2.5 ${questionKey === 'subjects' || questionKey === 'interests' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}
              role={isMulti ? 'group' : 'radiogroup'}
              aria-label={question.title}
            >
              {question.options.map((option) => {
                const selected = currentSelected().includes(option.id)
                const Icon = option.icon ? ICONS[option.icon] : null
                return (
                  <button
                    key={option.id}
                    type="button"
                    role={isMulti ? 'checkbox' : 'radio'}
                    aria-checked={selected}
                    onClick={() => toggleAnswer(option.id)}
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all ${
                      selected
                        ? 'border-primary bg-primary-soft shadow-soft'
                        : 'border-line bg-surface hover:border-primary-muted hover:bg-surface-2'
                    }`}
                  >
                    {Icon && (
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${selected ? 'bg-primary text-on-primary' : 'bg-surface-2 text-muted'}`}>
                        <Icon size={16} aria-hidden="true" />
                      </span>
                    )}
                    <span className="flex-1 text-sm font-semibold text-text">{option.label}</span>
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${selected ? 'border-primary bg-primary text-on-primary' : 'border-[var(--color-border-strong)] text-transparent'}`}>
                      <Check size={12} aria-hidden="true" />
                    </span>
                  </button>
                )
              })}
            </div>

            {error && (
              <div className="alert alert-danger mt-4 font-medium" role="alert">
                {error}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-[8px] border-t border-line px-[16px] py-[14px] sm:px-5 sm:py-4 md:px-7">
          <button
            type="button"
            onClick={() => {
              setError('')
              setStep((current) => Math.max(0, current - 1))
            }}
            disabled={step === 0}
            className="btn btn-ghost !min-h-[44px]"
          >
            <ChevronLeft size={16} aria-hidden="true" /> {fr.assessment.previous}
          </button>
          <button type="button" onClick={next} className="btn btn-primary !min-h-[44px]">
            {step === QUESTION_ORDER.length - 1 ? fr.assessment.seeResults : fr.assessment.next}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mx-auto mt-4 flex max-w-3xl items-start gap-2 px-1 text-xs leading-relaxed text-muted">
        <ShieldCheckIcon />
        <span>{fr.beforeStart.cards[0].text} {fr.assessment.notVerdict}</span>
      </div>
    </div>
  )
}

function BookmarkCheckIcon() {
  return <Check size={14} aria-hidden="true" />
}

function ShieldCheckIcon() {
  return <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
}
