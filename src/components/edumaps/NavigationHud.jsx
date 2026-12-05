import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Flag,
  RotateCcw,
  X,
} from 'lucide-react'
import { formatDistance, formatDuration } from '../../lib/edumaps/routing'

function DirectionGlyph({ direction }) {
  if (direction === 'left') return <ArrowLeft size={24} className="text-accent" aria-hidden="true" />
  if (direction === 'right') return <ArrowRight size={24} className="text-accent" aria-hidden="true" />
  if (direction === 'roundabout') return <RotateCcw size={22} className="text-accent" aria-hidden="true" />
  if (direction === 'arrive') return <Flag size={22} className="text-accent" aria-hidden="true" />
  return <ArrowUp size={24} className="text-accent" aria-hidden="true" />
}

export default function NavigationHud({
  route,
  destinationName,
  stepIndex,
  onStepChange,
  distanceUnit,
  onExit,
}) {
  if (!route || !route.steps?.length) return null
  const current = route.steps[stepIndex] || route.steps[0]
  const nextSteps = route.steps.slice(stepIndex + 1, stepIndex + 5)

  const etaDate = new Date(Date.now() + route.durationSeconds * 1000)
  const etaStr = etaDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

  return (
    <>
      {/* Bandeau de manœuvre en haut à gauche */}
      <div className="pointer-events-auto absolute left-[12px] top-[12px] z-40 w-[calc(100%-24px)] max-w-sm overflow-hidden rounded-2xl border border-primary/50 bg-primary-deep/95 text-white shadow-lift backdrop-blur-md animate-fade-up">
        <div className="flex items-start gap-[10px] p-[12px] sm:p-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary shadow-soft">
            <DirectionGlyph direction={current.direction} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold leading-none tabular-nums">
              {current.distanceMeters > 0 ? formatDistance(current.distanceMeters, distanceUnit) : 'Arrivée'}
            </p>
            <p className="mt-1 text-sm font-medium leading-snug text-white/95">
              {current.instruction}
            </p>
            {current.roadName && (
              <p className="mt-0.5 truncate text-xs font-semibold text-accent">{current.roadName}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onExit}
            className="flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-danger text-white transition-colors hover:opacity-90"
            aria-label="Quitter le mode guidage"
            title="Quitter le guidage"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Aperçu des prochaines manœuvres & pas à pas */}
        <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-black/20 px-[12px] py-[8px]">
          <div className="flex min-w-0 items-center gap-[6px]">
            {nextSteps.map((st) => (
              <span
                key={st.id}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-white/10"
                title={st.instruction}
              >
                <DirectionGlyph direction={st.direction} />
              </span>
            ))}
            {nextSteps.length === 0 && (
              <span className="max-w-[150px] truncate text-xs text-white/80">{destinationName}</span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-[4px] tabular-nums">
            <button
              type="button"
              disabled={stepIndex <= 0}
              onClick={() => onStepChange(stepIndex - 1)}
              className="flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
              aria-label="Étape précédente"
            >
              <ChevronLeft size={15} aria-hidden="true" />
            </button>
            <span className="px-1 text-xs text-white/85">
              {stepIndex + 1}/{route.steps.length}
            </span>
            <button
              type="button"
              disabled={stepIndex >= route.steps.length - 1}
              onClick={() => onStepChange(stepIndex + 1)}
              className="flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
              aria-label="Étape suivante"
            >
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Pilule d'arrivée en bas à gauche */}
      <div className="pointer-events-auto absolute bottom-[12px] left-[12px] right-[72px] sm:right-auto z-40 flex max-w-sm items-center justify-between gap-[12px] rounded-xl border border-primary/50 bg-primary-deep/95 px-[14px] py-[10px] text-white shadow-lift backdrop-blur-md">
        <div className="min-w-0 tabular-nums">
          <p className="truncate text-sm font-bold text-accent">Arrivée est. {etaStr}</p>
          <p className="truncate text-xs text-white/80">
            {formatDistance(route.distanceMeters, distanceUnit)} · {formatDuration(route.durationSeconds)}
          </p>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="flex min-h-[44px] sm:min-h-[36px] shrink-0 items-center rounded-lg bg-danger px-[12px] py-[6px] text-xs font-semibold text-white hover:opacity-90 sm:text-sm"
        >
          Arrêter
        </button>
      </div>
    </>
  )
}
