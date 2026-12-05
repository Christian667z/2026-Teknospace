/* ==========================================================================
   resourceShape.js — forme canonique d'une ressource, partagée entre le
   mode démo (navigateur) et le serveur (seed + fonctions serverless).
   Fonctions pures, sans dépendance au DOM, à IndexedDB ou à localStorage.
   MODIFIER ICI : enrichissements et valeurs par défaut d'une ressource.
   ========================================================================== */

/* Exemples d'admission absents du JSON d'origine (ajoutés par le seed côté
   serveur). On les embarque ici pour que la démo et le serveur soient
   identiques. */
export const ADMISSION_EXTRAS = [
  {
    match: 'UEH — programmes de premier cycle',
    requiresEntranceExam: true,
    entranceExamDetails:
      'Concours d’entrée organisé par chaque faculté de l’UEH, généralement entre juillet et août. Épreuves de français, de mathématiques et de matières liées à la faculté visée (biologie et chimie pour les sciences de la santé). L’inscription au concours est distincte de l’inscription universitaire.',
    bacPointsRequired: {
      matieres: ['SVT', 'Mathématiques', 'Français'],
      seuil: 'Moyenne générale ≥ 60/100 au Bac ; viser ≥ 65/100 en SVT et en mathématiques pour les filières scientifiques.',
      note: 'Seuils indicatifs publiés chaque année par la faculté. Un concours réussi ne garantit pas une place.',
    },
  },
  {
    match: 'Université Notre-Dame d’Haïti — UNDH',
    requiresEntranceExam: true,
    entranceExamDetails:
      'Concours d’admission pour les facultés de médecine, de sciences infirmières et de droit. Les autres programmes sont étudiés sur dossier. Les dates et les matières sont publiées par l’UNDH avant chaque rentrée.',
    bacPointsRequired: {
      matieres: ['SVT', 'Chimie', 'Mathématiques', 'Français'],
      seuil: 'Baccalauréat complet ; moyenne générale ≥ 60/100 et ≥ 60/100 en SVT pour les filières de santé.',
      note: 'Prévoir une préparation spécifique au concours : les places sont limitées.',
    },
  },
  {
    match: 'UEH — École nationale d’infirmières de Port-au-Prince',
    requiresEntranceExam: true,
    entranceExamDetails:
      'Concours d’entrée de l’École nationale d’infirmières : biologie, chimie, mathématiques et français. Une seule session par an, généralement en août.',
    bacPointsRequired: {
      matieres: ['SVT', 'Chimie', 'Mathématiques'],
      seuil: 'Bac scientifique recommandé ; viser ≥ 65/100 en SVT et en chimie.',
      note: 'Vérifier le nombre de places et les dates exactes auprès de l’école.',
    },
  },
]

export function today() {
  return new Date().toISOString().slice(0, 10)
}

function admissionFor(resource) {
  const extra = ADMISSION_EXTRAS.find((item) => resource.title === item.match)
  return {
    requiresEntranceExam: false,
    entranceExamDetails: '',
    bacPointsRequired: null,
    ...(extra || {}),
  }
}

export function serializeResource(raw) {
  const resource = { ...raw, ...(raw.requiresEntranceExam === undefined ? admissionFor(raw) : {}) }
  return {
    ...resource,
    tags: Array.isArray(resource.tags) ? resource.tags : [],
    verifiedAt: resource.verifiedAt || today(),
    requiresEntranceExam: Boolean(resource.requiresEntranceExam),
    entranceExamDetails: resource.entranceExamDetails || '',
    bacPointsRequired: resource.bacPointsRequired || null,
    departements: Array.isArray(resource.departements) ? resource.departements : [],
    enLigne: Boolean(resource.enLigne),
  }
}
