/* Petites fonctions d’affichage partagées par les fiches de séries.
   MODIFIER ICI : couleurs ou libellés de statut des séries. */
import { fr } from '../i18n/fr'

export function seriesColorKey(series) {
  if (!series) return 'tech'
  if (['svt', 'smp', 'ses', 'lla'].includes(series.id)) return series.id
  if (series.type === 'technologique' || series.couleur_suggeree === 'tech') return 'tech'
  if (series.type === 'pedagogique') return 'peda'
  if (['svt', 'smp', 'ses', 'lla', 'tech', 'peda'].includes(series.couleur_suggeree)) {
    return series.couleur_suggeree
  }
  return 'tech'
}

export function seriesStyle(series) {
  const key = seriesColorKey(series)
  return {
    '--series-color': `var(--serie-${key})`,
    '--series-soft': `var(--serie-${key}-soft)`,
  }
}

export function seriesTypeLabel(series) {
  if (series?.type === 'technologique') return fr.filieres.series.techLabel
  if (series?.type === 'pedagogique') return fr.filieres.series.pedagogique.status
  return fr.filieres.series.fullLabel
}

export function seriesStatusLabel(series) {
  if (series?.type === 'technologique') return fr.filieres.series.statusAnnounced
  if (series?.type === 'pedagogique') return fr.filieres.series.statusNonStabilise
  return fr.filieres.series.statusDocumented
}

export function statusTone(series) {
  if (series?.type === 'technologique') return 'accent'
  if (series?.type === 'pedagogique') return 'warning'
  return 'success'
}

export function shortList(items = [], max = 3) {
  return items.slice(0, max)
}
