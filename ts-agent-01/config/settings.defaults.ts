/**
 * [TSA:FICHIER] settings.defaults.ts
 * RÔLE      : Définit l'objet complet des réglages par défaut de TS-Agent 01.
 * MODIFIER SI : « je veux changer une valeur par défaut de ton, fiabilité, contrainte, pouvoir ou limite » → modifier DEFAULT_SETTINGS ci-dessous.
 * DÉPEND DE : Aucune dépendance externe.
 */

// [TSA:SETTINGS] Structure complète des réglages de TS-Agent 01.
export interface AgentSettings {
  ton: {
    langue: 'fr' | 'kr'
    niveauLangage: 'simple' | 'normal' | 'soutenu'
    mode: 'tuteur' | 'direct' | 'orientation' | 'revision'
    longueur: 'courte' | 'moyenne' | 'detaillee'
    nbIndicesAvantSolution: number
  }
  fiabilite: {
    sourcesObligatoires: boolean
    scoreMinRecherche: number
    siPasDeSource: 'refuser' | 'dire_incertitude'
    etablissementsVerifiesSeulement: boolean
  }
  contraintesEleve: {
    budgetMax: number | null
    distanceMaxKm: number | null
    villeDepart: string
    transport: 'marche' | 'moto' | 'tap_tap' | 'voiture'
    boursesSeulement: boolean
    dureeMaxMois: number | null
  }
  pouvoirs: {
    peutModifierCarte: boolean
    peutModifierProfil: boolean
    confirmerAvantAction: boolean
  }
  limites: {
    messagesMaxParSession: number
    tokensMaxReponse: number
    modele: string
    maxPassages: number
    maxCaracteresPassage: number
    maxMessagesHistorique: number
    maxResultatsEdumaps: number
  }
}

// [TSA:SETTINGS] Valeurs par défaut regroupées dans un seul objet exporté.
export const DEFAULT_SETTINGS: AgentSettings = {
  ton: {
    // [TSA:EDIT-HERE] Langue par défaut des réponses ('fr' = français, 'kr' = créole haïtien).
    langue: 'fr',
    // [TSA:EDIT-HERE] Niveau de vocabulaire ('simple', 'normal' ou 'soutenu').
    niveauLangage: 'normal',
    // [TSA:EDIT-HERE] Posture pédagogique par défaut ('tuteur', 'direct', 'orientation' ou 'revision').
    mode: 'orientation',
    // [TSA:EDIT-HERE] Longueur cible des réponses ('courte', 'moyenne' ou 'detaillee').
    longueur: 'moyenne',
    // [TSA:EDIT-HERE] Nombre d'indices progressifs avant la solution en mode tuteur (0 à 5).
    nbIndicesAvantSolution: 2,
  },
  fiabilite: {
    // [TSA:EDIT-HERE] Exige au moins une source issue d'un outil pour répondre sur des faits.
    sourcesObligatoires: true,
    // [TSA:EDIT-HERE] Score minimum pour accepter un passage. Monte la valeur = réponses plus sûres mais plus de refus.
    scoreMinRecherche: 0.5,
    // [TSA:EDIT-HERE] Comportement si aucune source fiable n'est trouvée ('refuser' ou 'dire_incertitude').
    siPasDeSource: 'refuser',
    // [TSA:EDIT-HERE] Limite EduMaps aux fiches confirmées par défaut (false = inclut aussi 'partial').
    etablissementsVerifiesSeulement: false,
  },
  contraintesEleve: {
    // [TSA:EDIT-HERE] Plafond budgétaire en HTG par défaut (null = pas de limite).
    budgetMax: null,
    // [TSA:EDIT-HERE] Rayon de distance maximum en kilomètres depuis villeDepart (null = tout Haïti).
    distanceMaxKm: null,
    // [TSA:EDIT-HERE] Ville de départ par défaut pour le calcul des distances.
    villeDepart: 'Port-au-Prince',
    // [TSA:EDIT-HERE] Mode de transport habituel ('marche', 'moto', 'tap_tap', 'voiture').
    transport: 'tap_tap',
    // [TSA:EDIT-HERE] Si true, privilégie les pistes mentionnant des bourses ou la gratuité publique.
    boursesSeulement: false,
    // [TSA:EDIT-HERE] Durée maximale souhaitée en mois (null = toutes durées).
    dureeMaxMois: null,
  },
  pouvoirs: {
    // [TSA:EDIT-HERE] Autorise l'agent à piloter les filtres, le zoom et les fiches sur EduMaps.
    peutModifierCarte: true,
    // [TSA:EDIT-HERE] Autorise l'agent à proposer des mises à jour du profil de l'élève.
    peutModifierProfil: true,
    // [TSA:EDIT-HERE] Demande une confirmation explicite à l'élève avant d'appliquer une action sensible.
    confirmerAvantAction: true,
  },
  limites: {
    // [TSA:EDIT-HERE] Nombre maximum de messages autorisés par session cliente.
    messagesMaxParSession: 30,
    // [TSA:EDIT-HERE] Plafond de tokens générés par réponse pour préserver la bande passante et le quota.
    tokensMaxReponse: 900,
    // [TSA:EDIT-HERE] Identifiant du modèle par défaut utilisé par le client LLM serveur ('auto' privilégie la réactivité gratuite).
    modele: 'auto',
    // [TSA:EDIT-HERE] Nombre maximal de passages extraits de brain.db par requête (sobriété mémoire & tokens).
    maxPassages: 4,
    // [TSA:EDIT-HERE] Taille maximale (en caractères) de chaque passage renvoyé par search_brain.
    maxCaracteresPassage: 600,
    // [TSA:EDIT-HERE] Nombre maximal de messages récents conservés dans l'historique envoyé au modèle.
    maxMessagesHistorique: 8,
    // [TSA:EDIT-HERE] Nombre maximal d'établissements renvoyés par query_edumaps.
    maxResultatsEdumaps: 10,
  },
}

// [TSA:SETTINGS] Retourne une copie fraîche des réglages par défaut pour éviter toute mutation partagée.
export function cloneDefaultSettings(): AgentSettings {
  return {
    ton: { ...DEFAULT_SETTINGS.ton },
    fiabilite: { ...DEFAULT_SETTINGS.fiabilite },
    contraintesEleve: { ...DEFAULT_SETTINGS.contraintesEleve },
    pouvoirs: { ...DEFAULT_SETTINGS.pouvoirs },
    limites: { ...DEFAULT_SETTINGS.limites },
  }
}
