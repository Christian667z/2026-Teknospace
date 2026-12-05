/* Carte d’une série du Nouveau Secondaire. La couleur vient de la variable
   --series-color définie dans variables.css. MODIFIER ICI : contenu affiché sur la carte. */
import { Link } from 'react-router-dom'
import { ArrowRight, Bookmark, BookmarkCheck, Check, Megaphone, ShieldCheck, Sparkles } from 'lucide-react'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import Badge from './Badge'
import { seriesStatusLabel, seriesStyle, seriesTypeLabel, statusTone } from '../lib/display'

export default function SeriesCard({ series, compact = false, className = '' }) {
  const {
    savedSeriesIds,
    comparedSeriesIds,
    toggleSavedSeries,
    toggleComparedSeries,
    addToast,
  } = useApp()
  const isSaved = savedSeriesIds.includes(series.id)
  const isCompared = comparedSeriesIds.includes(series.id)
  const isTech = series.type === 'technologique'

  const handleCompare = () => {
    const allowed = toggleComparedSeries(series.id)
    if (!allowed) addToast(fr.filieres.series.compareFull, 'info')
  }

  return (
    <article className={`card card-hover relative flex h-full flex-col overflow-hidden p-[16px] sm:p-5 ${className}`} style={seriesStyle(series)}>
      <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: 'var(--series-color)' }} aria-hidden="true" />
      <div className="flex items-start justify-between gap-[12px] pt-[4px]">
        <div className="flex min-w-0 flex-1 items-center gap-[12px]">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-title text-base font-bold"
            style={{ background: 'var(--series-soft)', color: 'var(--series-color)' }}
            aria-hidden="true"
          >
            {series.sigle || '—'}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.08em]" style={{ color: 'var(--series-color)' }}>
              {seriesTypeLabel(series)}
            </p>
            <h3 title={series.nom} className="mt-0.5 truncate font-title text-base font-semibold leading-tight text-text sm:text-lg">
              {series.nom}
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={() => toggleSavedSeries(series.id)}
          className={`btn btn-ghost !h-11 !w-11 shrink-0 !p-0 ${isSaved ? '!text-primary' : ''}`}
          aria-label={isSaved ? fr.common.unsave : fr.filieres.series.save}
          aria-pressed={isSaved}
          title={isSaved ? fr.common.unsave : fr.filieres.series.save}
        >
          {isSaved ? <BookmarkCheck size={17} aria-hidden="true" /> : <Bookmark size={17} aria-hidden="true" />}
        </button>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-muted">{series.phrase || series.signification}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Badge tone={statusTone(series)} icon={isTech ? Megaphone : series.type === 'pedagogique' ? Sparkles : ShieldCheck}>
          {seriesStatusLabel(series)}
        </Badge>
        {isTech && <Badge tone="tech">{fr.common.september2024}</Badge>}
      </div>

      <div className="mt-4">
        <p className="text-xs font-bold uppercase tracking-[0.09em] text-muted">
          {fr.filieres.chooser.cardDominantes}
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {(series.matieres_dominantes || []).slice(0, compact ? 2 : 3).map((matiere) => (
            <span key={matiere} className="chip !py-1 !text-xs">
              {matiere}
            </span>
          ))}
        </div>
      </div>

      {!compact && series.profil && (
        <p className="mt-4 line-clamp-2 border-t border-line pt-3 text-sm leading-relaxed text-muted">
          <span className="font-semibold text-text-soft">{fr.filieres.series.profil} : </span>
          {series.profil}
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-[8px] pt-[16px]">
        <Link to={`/filieres/series/${series.id}`} className="btn btn-primary btn-sm">
          {fr.filieres.chooser.fullFiche} <ArrowRight size={14} aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={handleCompare}
          className={`btn btn-sm ${isCompared ? 'border-primary bg-primary-soft text-primary' : 'btn-ghost'} !px-2.5`}
          aria-pressed={isCompared}
          aria-label={isCompared ? `${fr.common.compareRemove} : ${series.nom}` : `${fr.common.compare} : ${series.nom}`}
        >
          {isCompared ? (
            <>
              <Check size={14} aria-hidden="true" /> {fr.common.selected}
            </>
          ) : (
            fr.common.compare
          )}
        </button>
      </div>
    </article>
  )
}
