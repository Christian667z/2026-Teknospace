/* Suivi des progrès : anneau, évolution hebdomadaire, domaines et étapes.
   MODIFIER ICI : les données d’exemple sont dans src/data/demo.js. */
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowRight,
  Bookmark,
  Check,
  Compass,
  LibraryBig,
  Route,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import ProgressRing from '../components/ProgressRing'
import Badge from '../components/Badge'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { demoActivity, demoDomains, demoProgress } from '../data/demo'
import { getJourneyMilestones, getJourneyPercent, getNextMilestone } from '../lib/journey'

function getWeeklyActivity(activity) {
  const now = new Date()
  return Array.from({ length: 4 }).map((_, index) => {
    const weeksAgo = 3 - index
    const end = new Date(now)
    end.setDate(end.getDate() - weeksAgo * 7)
    const start = new Date(end)
    start.setDate(start.getDate() - 7)
    const actions = activity.filter((event) => {
      const date = new Date(event.at)
      return date >= start && date <= end
    }).length
    return { name: `${fr.progress.week} ${index + 1}`, actions }
  })
}

function buildDomains(profile, assessment) {
  if (profile?.interests?.length) {
    return profile.interests.slice(0, 5).map((name, index) => ({
      name,
      value: Math.max(48, 88 - index * 9),
    }))
  }
  if (assessment?.answers?.interests?.length) {
    return assessment.answers.interests.slice(0, 5).map((id, index) => {
      const option = fr.assessment.questions.interests.options.find((item) => item.id === id)
      return { name: option?.label || id, value: Math.max(48, 88 - index * 9) }
    })
  }
  return []
}

export default function Progress() {
  const {
    profile,
    isDemo,
    assessment,
    savedResourceIds,
    savedSeriesIds,
    comparedResourceIds,
    comparedSeriesIds,
    resourceViews,
    activity,
  } = useApp()

  const milestones = getJourneyMilestones({
    profile,
    assessment,
    savedResources: savedResourceIds,
    savedSeries: savedSeriesIds,
    comparedResources: comparedResourceIds,
    comparedSeries: comparedSeriesIds,
    resourceViews,
  })
  const next = getNextMilestone(milestones)
  const progress = isDemo ? demoProgress : getJourneyPercent(milestones)
  const weeklyData = useMemo(() => (isDemo ? demoActivity : getWeeklyActivity(activity)), [isDemo, activity])
  const domains = useMemo(() => (isDemo ? demoDomains : buildDomains(profile, assessment)), [isDemo, profile, assessment])
  const stats = isDemo
    ? { saved: 5, series: 3, comparisons: 2 }
    : {
        saved: savedResourceIds.length,
        series: savedSeriesIds.length,
        comparisons: comparedResourceIds.length + comparedSeriesIds.length,
      }

  const nextMilestoneLabels = {
    profile: { cta: fr.dashboard.completeProfile, to: '/bienvenue' },
    assessment: { cta: fr.dashboard.nextStepCta, to: '/evaluation' },
    saved: { cta: fr.dashboard.tracksEmptyCta, to: '/filieres/choisir' },
    compared: { cta: fr.dashboard.nextStepAltCta, to: '/filieres/comparateur' },
    resources: { cta: fr.dashboard.discoverCta, to: '/ressources' },
  }

  return (
    <div className="page-container py-7 md:py-9">
      <PageHeader
        eyebrow={fr.progress.eyebrow}
        title={fr.progress.title}
        copy={fr.progress.copy}
        actions={
          <>
            {isDemo && <Badge tone="accent" icon="demo">{fr.progress.demoBadge}</Badge>}
            <Link to={next ? nextMilestoneLabels[next.key].to : '/filieres/guide'} className="btn btn-primary">
              {next ? nextMilestoneLabels[next.key].cta : fr.filieres.guideCta} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </>
        }
      />

      <div className="grid gap-[14px] md:gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="card flex flex-col items-center justify-center p-[18px] text-center sm:p-6">
          <ProgressRing value={progress} size={172} stroke={14} sublabel={fr.progress.overallHint.split('.')[0]} />
          <h2 className="mt-4 font-title text-lg font-semibold text-text sm:text-xl">{fr.progress.overall}</h2>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">{fr.progress.overallHint}</p>
          <div className="mt-5 grid w-full grid-cols-1 min-[380px]:grid-cols-3 gap-[8px]">
            {[
              { label: fr.progress.stats.saved, value: stats.saved, icon: Bookmark },
              { label: fr.progress.stats.series, value: stats.series, icon: Compass },
              { label: fr.progress.stats.comparisons, value: stats.comparisons, icon: Route },
            ].map((stat) => (
              <div key={stat.label} className="min-w-0 rounded-xl bg-surface-2 px-[10px] py-3">
                <stat.icon size={15} className="mx-auto text-primary" aria-hidden="true" />
                <p className="kpi-value mt-1.5 text-xl sm:text-2xl">{stat.value}</p>
                <p className="mt-1 truncate text-xs leading-tight text-muted">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-[16px] sm:p-5 md:p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.progress.chartTitle}</h2>
              <p className="mt-0.5 text-sm text-muted">{fr.progress.chartCopy}</p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <TrendingUp size={16} aria-hidden="true" />
            </span>
          </div>
          <p className="sr-only">
            {fr.progress.chartTitle} : {weeklyData.map((week) => `${week.name}, ${week.actions} ${fr.progress.chartTooltip}`).join(' ; ')}.
          </p>
          <div className="mt-4 h-[210px] sm:h-[230px] w-full" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="progressArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--color-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--color-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 12,
                    color: 'var(--color-text)',
                    fontSize: 12,
                  }}
                  formatter={(value) => [`${value} ${fr.progress.chartTooltip}`, '']}
                />
                <Area type="monotone" dataKey="actions" stroke="var(--color-primary)" strokeWidth={2.4} fill="url(#progressArea)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-[14px] md:gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="card p-[16px] sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.progress.milestonesTitle}</h2>
              <p className="mt-0.5 text-sm text-muted">{fr.progress.overallHint}</p>
            </div>
            <Badge tone={progress >= 60 ? 'success' : 'primary'} icon="success">{progress}%</Badge>
          </div>
          <ol className="mt-4 space-y-2">
            {fr.progress.milestones.map((milestone, index) => {
              const done = isDemo ? index < 4 : milestones[index]?.done
              const active = next?.key === milestone.key
              return (
                <li
                  key={milestone.key}
                  className={`flex flex-wrap sm:flex-nowrap items-start gap-[10px] sm:gap-3 rounded-xl border p-[14px] sm:p-3.5 ${active ? 'border-primary-muted bg-primary-soft' : 'border-line bg-surface-2'}`}
                >
                  <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${done ? 'bg-success text-[var(--color-inverse)]' : active ? 'bg-primary text-on-primary' : 'bg-surface text-muted'}`}>
                    {done ? <Check size={13} aria-hidden="true" /> : index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm sm:text-base font-semibold ${done ? 'text-text' : 'text-text-soft'}`}>{milestone.title}</p>
                    <p className="mt-0.5 text-xs sm:text-sm leading-relaxed text-muted">{milestone.text}</p>
                  </div>
                  {active && (
                    <Link to={nextMilestoneLabels[milestone.key].to} className="btn btn-primary btn-sm ml-9 sm:ml-0 shrink-0">
                      {fr.common.continue}
                    </Link>
                  )}
                </li>
              )
            })}
          </ol>
        </section>

        <section className="card p-[16px] sm:p-5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-[var(--color-warning)]">
              <Target size={16} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.progress.domainTitle}</h2>
              <p className="text-sm text-muted">{fr.progress.domainCopy}</p>
            </div>
          </div>
          {domains.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[var(--color-border-strong)] px-4 py-8 text-center">
              <Sparkles size={22} className="mx-auto text-muted" aria-hidden="true" />
              <p className="mt-2 text-sm text-muted">{fr.progress.domainEmpty}</p>
              <Link to="/evaluation" className="btn btn-secondary btn-sm mt-3">{fr.dashboard.nextStepCta}</Link>
            </div>
          ) : (
            <>
            <p className="sr-only">
              {domains.map((domain) => `${domain.name} : ${domain.value}%`).join(' ; ')}.
            </p>
            <div className="mt-4 h-[230px] sm:h-[245px] w-full" aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={domains} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis type="category" dataKey="name" width={88} tick={{ fill: 'var(--color-text-soft)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'var(--color-surface-2)' }}
                    contentStyle={{
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 12,
                      color: 'var(--color-text)',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="value" fill="var(--color-primary)" radius={[0, 6, 6, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            </>
          )}
        </section>
      </div>

      <section className="mt-6">
        <h2 className="section-title">{fr.progress.nextActions}</h2>
        <p className="mt-1 text-sm sm:text-base text-muted">{fr.progress.nextActionsCopy}</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {fr.progress.actions.map((action, index) => (
            <Link
              key={action.title}
              to={index === 0 ? '/filieres/choisir' : index === 1 ? '/ressources' : '/filieres/guide/resume'}
              className="card card-hover flex items-start gap-3 p-4"
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${index === 0 ? 'bg-primary-soft text-primary' : index === 1 ? 'bg-accent-soft text-[var(--color-warning)]' : 'bg-success-soft text-success'}`}>
                {index === 0 ? <Compass size={18} aria-hidden="true" /> : index === 1 ? <LibraryBig size={18} aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}
              </span>
              <div>
                <p className="font-title text-sm sm:text-base font-semibold text-text">{action.title}</p>
                <p className="mt-1 text-xs sm:text-sm leading-relaxed text-muted">{action.text}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">{action.cta} <ArrowRight size={11} aria-hidden="true" /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
