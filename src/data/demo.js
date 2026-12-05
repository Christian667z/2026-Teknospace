/* ==========================================================================
   demo.js — DONNÉES DE DÉMONSTRATION
   --------------------------------------------------------------------------
   MODIFIER ICI : changez le prénom, le niveau, les statistiques ou les pistes
   affichées avant que l’élève n’ait rempli son propre profil.
   Tout ce qui vient de ce fichier est marqué « exemple » dans l’interface.
   ========================================================================== */

export const demoProfile = {
  firstName: 'Jean',
  lastName: '',
  level: 'ns4',
  region: 'port-au-prince',
  interests: ['Sciences et santé', 'Informatique et technologie'],
  goals: ['Continuer à l’université'],
  isDemo: true,
}

export const demoStats = {
  series: 3,
  resources: 5,
  comparisons: 2,
}

// Progression affichée dans le tableau de bord de démonstration.
export const demoProgress = 75

export const demoSavedSeries = ['svt', 'smp']
export const demoSavedResources = ['res-019', 'res-007', 'res-050']
export const demoComparedSeries = ['svt', 'smp']

// Activité fictive des quatre dernières semaines.
// MODIFIER ICI : les valeurs du graphique « Ton évolution ».
export const demoActivity = [
  { name: 'Semaine 1', actions: 2 },
  { name: 'Semaine 2', actions: 5 },
  { name: 'Semaine 3', actions: 4 },
  { name: 'Semaine 4', actions: 8 },
]

// Répartition fictive par domaine pour le tableau de bord de démonstration.
export const demoDomains = [
  { name: 'Sciences et santé', value: 82 },
  { name: 'Informatique', value: 76 },
  { name: 'Langues', value: 58 },
  { name: 'Gestion', value: 45 },
]

// Quelques ressources recommandées pour l’exemple.
export const demoRecommendedResources = ['res-019', 'res-007', 'res-050', 'res-003']

// Résultat de démonstration affiché sur le tableau de bord sans questionnaire.
export const demoAssessment = {
  completedAt: '2026-11-12T10:00:00.000Z',
  answers: {
    subjects: ['sciences', 'maths', 'informatique'],
    interests: ['sante', 'technologie'],
    goal: 'universite',
    constraints: ['budget'],
    region: 'port-au-prince',
  },
  matches: [
    {
      id: 'svt',
      sigle: 'SVT',
      nom: 'Sciences de la Vie et de la Terre',
      score: 92,
      reasons: ['tu aimes les sciences naturelles', 'la santé et le soin t’attirent'],
    },
    {
      id: 'smp',
      sigle: 'SMP',
      nom: 'Sciences Mathématiques et Physiques',
      score: 88,
      reasons: ['tu aimes les mathématiques', 'la technologie et le numérique t’intéressent'],
    },
    {
      id: 'ses',
      sigle: 'SES',
      nom: 'Sciences Économiques et Sociales',
      score: 55,
      reasons: ['tu envisages des études supérieures'],
    },
  ],
  isDemo: true,
}
