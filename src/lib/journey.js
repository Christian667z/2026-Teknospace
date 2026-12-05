/* Ce fichier calcule l’avancement du parcours d’orientation à partir des
   actions réellement enregistrées. MODIFIER ICI : poids des étapes. */

export function getJourneyMilestones({
  profile,
  assessment,
  savedResources = [],
  savedSeries = [],
  comparedResources = [],
  comparedSeries = [],
  resourceViews = [],
}) {
  const savedCount = savedResources.length + savedSeries.length
  const comparedCount = comparedResources.length + comparedSeries.length
  return [
    {
      key: 'profile',
      done: Boolean(profile?.onboardingComplete),
      weight: 20,
    },
    {
      key: 'assessment',
      done: Boolean(assessment),
      weight: 25,
    },
    {
      key: 'saved',
      done: savedCount >= 2,
      weight: 20,
    },
    {
      key: 'compared',
      done: comparedCount >= 2,
      weight: 15,
    },
    {
      key: 'resources',
      done: resourceViews.length > 0,
      weight: 20,
    },
  ]
}

export function getJourneyPercent(milestones) {
  const total = milestones.reduce((sum, milestone) => sum + milestone.weight, 0)
  const done = milestones.reduce((sum, milestone) => sum + (milestone.done ? milestone.weight : 0), 0)
  return Math.round((done / total) * 100)
}

export function getNextMilestone(milestones) {
  return milestones.find((milestone) => !milestone.done) || null
}
