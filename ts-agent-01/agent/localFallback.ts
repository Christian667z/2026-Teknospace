/**
 * [TSA:FICHIER] localFallback.ts
 * RÔLE      : Mode de secours local de TS-Agent 01 : interroge EduMaps et TS-o1 sur disque et rédige des réponses humaines, naturelles et fidèles aux sources.
 * MODIFIER SI : « je veux ajuster la détection d'intention locale ou rendre le ton encore plus naturel » → éditer runLocalFallbackAgent et les formateurs ci-dessous.
 * DÉPEND DE : ../actions/actionSchema.ts, ../config/settings.defaults.ts, ../tools/queryEdumaps.ts, ../tools/searchBrain.ts, ../tools/uiAction.ts, ./orchestrator.ts, ./prompt.ts
 */
import { type AgentAction, isSafePublicWebUrl } from '../actions/actionSchema.ts'
import { type AgentSettings, DEFAULT_SETTINGS } from '../config/settings.defaults.ts'
import { type BrainPassage } from '../brain/search.ts'
import { type EdumapsCandidate, type QueryEdumapsInput, queryEdumaps } from '../tools/queryEdumaps.ts'
import { runSearchBrainTool } from '../tools/searchBrain.ts'
import { isSiteOverviewQuery, runSearchSiteTool, type SearchSiteResult } from '../tools/searchSite.ts'
import { runUiActionTool } from '../tools/uiAction.ts'
import { isMathOrLogicQuery, solveMathLogic } from '../../src/lib/mathLogicSolver.js'
import {
  type AgentResponsePayload,
  type AgentSource,
  buildNoSourceMessage,
  deduplicateSources,
  filterValidatedActions,
  isPromptInjectionAttempt,
  isPureGreeting,
} from './orchestrator.ts'
import type { PromptPageContext, SanitizedStudentProfile } from './prompt.ts'

export interface LocalFallbackInput {
  message: string
  history?: Array<{ role: 'user' | 'assistant' | 'model'; content: string }>
  settings?: AgentSettings
  profile?: SanitizedStudentProfile | null
  pageContext?: PromptPageContext
  dbPaths?: {
    brainDbPath?: string
    edumapsDbPath?: string
  }
}

interface ConversationSignals {
  isGreeting: boolean
  isThanks: boolean
  isHowAreYou: boolean
  isWhoAreYou: boolean
  isFarewell: boolean
  isStressedOrLost: boolean
  wantsShortPath: boolean
  lowBudget: boolean
  boursesExplicit: boolean
  asksDifference: boolean
  asksFollowUp: boolean
  wantsZoneProximity: boolean
  requestedCount: number | null
  detectedCity: string | null
  detectedLevel: string | null
}

// [TSA:EDIT-HERE] Liste des départements reconnus en français et créole.
const DEPARTMENTS: Array<{ pattern: RegExp; value: string }> = [
  { pattern: /\bgrand['’\s-]?anse\b/i, value: "Grand'Anse" },
  { pattern: /\bnord[\s-]?est\b/i, value: 'Nord-Est' },
  { pattern: /\bnord[\s-]?ouest\b/i, value: 'Nord-Ouest' },
  { pattern: /\bsud[\s-]?est\b/i, value: 'Sud-Est' },
  { pattern: /\bartibonite\b/i, value: 'Artibonite' },
  { pattern: /\bcentre\b/i, value: 'Centre' },
  { pattern: /\bnippes\b/i, value: 'Nippes' },
  { pattern: /\bouest\b|\blwes\b/i, value: 'Ouest' },
  { pattern: /\bnord\b|\bno\b/i, value: 'Nord' },
  { pattern: /\bsud\b|\bsid\b/i, value: 'Sud' },
]

// [TSA:EDIT-HERE] Communes principales d'Haïti pour détecter un point de départ ou une ville ciblée.
const KNOWN_CITIES: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\bpetion[\s-]?ville\b/i, label: 'Pétion-Ville' },
  { pattern: /\bport[\s-]?au[\s-]?prince\b|\bpap\b/i, label: 'Port-au-Prince' },
  { pattern: /\bcap[\s-]?haitien\b|\bokap\b/i, label: 'Cap-Haïtien' },
  { pattern: /\bcroix[\s-]?des[\s-]?bouquets\b/i, label: 'Croix-des-Bouquets' },
  { pattern: /\bport[\s-]?de[\s-]?paix\b/i, label: 'Port-de-Paix' },
  { pattern: /\bpetit[\s-]?goave\b/i, label: 'Petit-Goâve' },
  { pattern: /\bfort[\s-]?liberte\b/i, label: 'Fort-Liberté' },
  { pattern: /\bsaint[\s-]?marc\b/i, label: 'Saint-Marc' },
  { pattern: /\bles\s+cayes\b|\bcayes\b|\bokay\b/i, label: 'Les Cayes' },
  { pattern: /\bdelmas\b/i, label: 'Delmas' },
  { pattern: /\bcarrefour\b/i, label: 'Carrefour' },
  { pattern: /\btabarre\b/i, label: 'Tabarre' },
  { pattern: /\bgonaives\b/i, label: 'Gonaïves' },
  { pattern: /\bjacmel\b/i, label: 'Jacmel' },
  { pattern: /\bjeremie\b/i, label: 'Jérémie' },
  { pattern: /\bhinche\b/i, label: 'Hinche' },
  { pattern: /\bmiragoane\b/i, label: 'Miragoâne' },
  { pattern: /\bouanaminthe\b/i, label: 'Ouanaminthe' },
  { pattern: /\bleogane\b/i, label: 'Léogâne' },
  { pattern: /\bmirebalais\b/i, label: 'Mirebalais' },
  { pattern: /\blimonade\b/i, label: 'Limonade' },
  { pattern: /\bcamp[\s-]?perrin\b/i, label: 'Camp-Perrin' },
  { pattern: /\banse[\s-]?a[\s-]?veau\b/i, label: 'Anse-à-Veau' },
  { pattern: /\btrou[\s-]?du[\s-]?nord\b/i, label: 'Trou-du-Nord' },
  { pattern: /\bsaint[\s-]?louis[\s-]?du[\s-]?nord\b/i, label: 'Saint-Louis-du-Nord' },
  { pattern: /\baquin\b/i, label: 'Aquin' },
  { pattern: /\blascahobas\b/i, label: 'Lascahobas' },
]

// [TSA:EDIT-HERE] Mots génériques ignorés lors de l'extraction d'un mot-clé de domaine pour EduMaps.
const QUERY_STOP_WORDS = new Set([
  'a', 'ai', 'aime', 'ak', 'aller', 'an', 'ans', 'annee', 'annees', 'apres', 'au', 'aucun', 'aussi', 'autre', 'autres', 'avec', 'avoir', 'bac',
  'beaucoup', 'bidje', 'bon', 'bous', 'bourse', 'bourses', 'branche', 'branches', 'carte', 'ce', 'centre', 'centres',
  'ces', 'cette', 'chez', 'choisir', 'chwazi', 'classique', 'classiques', 'combien', 'comme', 'comment', 'concours', 'connais', 'connaitre', 'conseil',
  'cout', 'coute', 'coutent', 'dans', 'date', 'de', 'departement', 'departements', 'depuis', 'des', 'detid', 'devenir', 'diferans', 'difference', 'dispense', 'dispensent', 'dites',
  'donc', 'donne', 'du', 'ecole', 'ecoles', 'edikasyon', 'educatif', 'education', 'edumaps', 'en', 'entre', 'epi', 'est', 'et', 'etat', 'etatique', 'etablissement',
  'etablissements', 'etid', 'etidye', 'etre', 'etudier', 'exact', 'exacte', 'existe', 'existent', 'expliquer', 'faire', 'faut', 'filiere',
  'filieres', 'fomasyon', 'fondamental', 'fondamentale', 'fondamentaux', 'font', 'formation', 'formations', 'frais', 'gen', 'genyen', 'gratuit', 'gratuite',
  'gwo', 'habite', 'haiti', 'haitien', 'haitienne', 'ayiti', 'hors', 'il', 'imaginaire', 'inivesite', 'inscription', 'jaime', 'jan',
  'je', 'jouer', 'jour', 'jours', 'jwenn', 'ka', 'kat', 'ki', 'kote', 'kout', 'courte', 'courtes', 'la', 'le',
  'lekol', 'les', 'leta', 'leur', 'limite', 'limitee', 'liste', 'lister', 'loin', 'l', 'lycee', 'lycees', 'ma', 'mais', 'me', 'mes', 'metier',
  'metye', 'moi', 'mois', 'mon', 'montre', 'mwayen', 'mwen', 'nan', 'national', 'nationale', 'ne', 'niveau', 'nivo', 'ns1', 'ns2',
  'ns3', 'ns4', 'nouveau', 'offre', 'offrent', 'ont', 'organisation', 'ou', 'opsyon', 'option', 'options', 'orientation', 'oryantasyon',
  'oswa', 'pa', 'par', 'parle', 'pas', 'pays', 'perdu', 'petit', 'petite', 'peu', 'peur', 'peux', 'piste', 'pistes', 'plus', 'pou', 'pour',
  'pourquoi', 'pres', 'prescolaire', 'prix', 'prive', 'privee', 'prives', 'privees', 'pro', 'professionnel', 'professionnelle', 'professionnels', 'professionnelles', 'programme', 'programmes', 'propose', 'proposent', 'public', 'publique', 'publiques', 'puis', 'pwofesyonel', 'qu', 'que', 'quel', 'quelle',
  'quelles', 'quels', 'question', 'qui', 'quoi', 'region', 'regions', 'renmen', 'rete', 's', 'sa', 'sans', 'sant', 'savoir', 'se',
  'secondaire', 'section', 'sections', 'segonde', 'semi', 'seri', 'serie', 'series', 'si', 'son', 'sont', 'sou', 'specialite', 'specialites', 'stress', 'stresse', 'suis', 'superieur', 'superieure', 'sur', 'systeme',
  'tarif', 'technique', 'teknik', 'tellement', 'ti', 'tout', 'tres', 'trouve', 'trouvent', 'trouver', 'type', 'types', 'un', 'une', 'universite', 'universites',
  'veut', 'veux', 'ville', 'vivre', 'vle', 'voie', 'voies', 'vont', 'vraiment', 'y', 'yo', 'yon', 'zone', 'decourage', 'ekonomik', 'etap', 'etape', 'explique',
  'exercice', 'hesite', 'apprendre', 'apran', 'cour', 'cours', 'sujet', 'sujets', 'a-t-il', 'est-ce', 'quand', 'ou-est', 'existent-ils', 'existe-t-il',
  'fait', 'fais', 'moi', 'toi', 'lui', 'nous', 'vous', 'eux', 'liste', 'lister', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'dix',
  'alentour', 'alentours', 'environs', 'autour', 'proche', 'proches', 'voisin', 'voisines', 'secteur', 'coin',
  'peut', 'pouvez', 'pouvons', 'voudrais', 'aimerais', 'souhaite', 'besoin', 'aide', 'aider', 'donner', 'propose', 'proposer', 'suggere', 'suggerer',
  'cherche', 'chercher', 'indique', 'indiquer', 'precise', 'precis', 'precisement', 'meilleur', 'meilleurs', 'meilleure', 'meilleures',
  'bon', 'bons', 'bonne', 'bonnes', 'quelque', 'quelques', 'plusieurs', 'certain', 'certains', 'certaine', 'certaines',
  'compare', 'comparer', 'explication', 'detail', 'details', 'detaille', 'detaillee', 'complique', 'compliquee', 'complexe', 'comprendre', 'konprann',
  'eske', 'pouki', 'koman', 'kijan', 'konbyen', 'svp', 'stp', 'sil', 'plait', 'kapab', 'fok', 'dwe', 'entrer', 'antre', 'reussir', 'echoue', 'echec',
  'condition', 'conditions', 'dossier', 'dossiers', 'admission', 'admissions', 'critere', 'criteres', 'passerelle', 'passerelles', 'duree',
  'statut', 'reconnaissance', 'coefficient', 'coefficients', 'matiere', 'matieres', 'svt', 'smp', 'ses', 'lla', 'sti', 'stt', 'stdr', 'stms',
  '9e', 'af', 'cap', 'dt', 'bt', 'lmd', 'bachelier', 'bacheliers', 'eleve', 'eleves', 'etudiant', 'etudiants', 'diplome', 'diplomes',
  'certificat', 'attestation', 'reprise', 'pieces', 'concours', 'help', 'mpce', 'gratuitement',
  'elle', 'elles', 'celle', 'celles', 'celui', 'ceux', 'dont', 'dire', 'voir', 'venir', 'prendre',
  'passer', 'rester', 'porter', 'suivre', 'demander', 'pouvoir', 'vouloir', 'devoir',
])

function normalize(text: string): string {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractExplicitHttpUrl(text: string): string | null {
  const match = String(text || '').match(/https?:\/\/[^\s<>"')]+/i)
  if (!match) return null
  return match[0].replace(/[.,;!?]+$/, '')
}

function detectOpenIntent(norm: string): boolean {
  const withoutNegatedMove = norm.replace(/\bsans\s+aller\s+a\b/g, ' ')
  return (
    /\b(ouvre|ouvrir|ouve|louvri|affiche|afficher|afiche|montre|montrer|va\s+sur|va\s+a|aller\s+sur|aller\s+a|ale\s+sou|ale\s+nan|amene|emmene|dirige|redirige|accede|acceder|visite|visiter|lance|lancer|passe\s+sur|passe\s+a|mets|mettre|reviens|retourne|page\s+web|site\s+web|dans\s+le\s+site)\b/.test(
      withoutNegatedMove,
    ) || /(?:^|\s)\/(?=[a-z])[a-z0-9/_-]*(?=\s|$|[.,!?])/i.test(withoutNegatedMove)
  )
}

function detectWebPageIntent(norm: string): boolean {
  return /\b(site\s+web|page\s+web|site\s+officiel|portail|lien\s+web|dans\s+le\s+site)\b/.test(norm)
}

function detectSiteOrFiliereIntent(norm: string): boolean {
  return /\b(teknospace|edupath|accueil|home|edumaps|carte|comparateur|evaluation|questionnaire|mes\s+documents|documents|mes\s+pistes|mon\s+parcours|tableau\s+de\s+bord|dashboard|confidentialite|avant\s+de\s+commencer|progression|bienvenue|connexion|login|aide|faq|assistant|chat|admin|profil|svt|smp|ses|lla|sti|stt|stdr|stms|pedagogique|tronc\s+commun|nouveau\s+secondaire|ancien\s+secondaire|rheto|philo|serie|series|filiere|filieres|menfp|ueh|mspp|quisqueya|uniq|undh|esih|ressources|catalogue)\b/.test(
    norm,
  )
}

function detectStudyIntent(norm: string): boolean {
  return /\b(exercice|theoreme|pythagore|equation|formule|dissertation|chapitre|devoir|cours|chimie|physique|svt|biologie|philosophie|histoire|geometrie|algebre|mitose|optique|ph|calcul|derivee|integrale|math|maths|mathematiques)\b/.test(
    norm,
  )
}

function detectEducationSystemIntent(norm: string): boolean {
  return /\b(education\s+nationale|systeme\s+educatif|menfp|bunexe|dde|infp|eni|efacap|upr|upnch|upne|upno|upag|upc|upsac|upsej|upga|upnip|edseg|edsec|edsej|chcl|semi[\s-]?professionnel(?:le)?s?|ecoles?\s+(?:classiques?|professionnelles?|fondamentales?|publiques?|privees?)|universites?\s+(?:publiques?|privees?|d\s*etat)|inivesite\s+leta|enseignement\s+(?:fondamental|secondaire|superieur|professionnel)|9e\s+af|9e\s+annee\s+fondamentale|reforme\s+bernard|passerelles?|echec\s+au\s+bac|10\s+departements|dix\s+departements)\b/.test(
    norm,
  )
}

function detectOrientationIntent(norm: string): boolean {
  return /\b(ecoles?|lekol|etablissements?|universites?|inivesite|facultes?|centres?|sant|formations?|fomasyon|metiers?|metye|diplomate|programmeurs?|developpeurs?|programmation|informatique|enfomatik|bureautique|couture|cuisine|patisserie|hotellerie|plomberie|menuiserie|electricite|mecanique|agronomie|architecture|droit|medecin|medecine|medsin|infirmier|infirmiere|enfirmye|avocat|ingenieur|ingenierie|genie|pharmacie|comptable|comptabilite|gestion|economie|etudier|etidye|apprendre|apran|budget|bidje|bourses?|bous|edumaps|carte|kat|filieres?|series?|seri|orientation|devenir|options?|pistes?|technique|professionnel(?:le)?s?|semi[\s-]?professionnel(?:le)?s?|classiques?|fondamental(?:e|es|aux)?|prescolaire|lycees?|infp|cfp|eni|efacap|upr|leta|sciences|syans)\b/.test(
    norm,
  )
}

function detectComplexQuestion(norm: string): boolean {
  const hasMultiClauses =
    /[,;?]|\b(?:et\s+aussi|ainsi\s+que|par\s+ailleurs|en\s+plus|ou\s+bien|plutot\s+que)\b/.test(norm) &&
    norm.length >= 55
  const hasDeepTopic =
    /\b(difference|diferans|compare|comparer|passerelle|echec|echoue|sans\s+bac|9e\s+af|apres\s+la\s+9e|admission|dossier|pieces|concours|bourse|bourses|help|mpce|coefficient|statut|lmd|cap|dt|bt|ancien\s+secondaire|nouveau\s+secondaire|comment\s+fonctionne|comment\s+choisir|comment\s+obtenir|comment\s+preparer|peut\s+on|est\s+ce\s+que|eske|que\s+faire)\b/.test(
      norm,
    )
  return hasMultiClauses || hasDeepTopic
}

function extractRequestedCount(norm: string): number | null {
  const rangeMatch = norm.match(/\b(\d{1,2})\s*(?:ou|a|-)\s*(\d{1,2})\s+(?:universites?|ecoles?|etablissements?|centres?|options?|pistes?|formations?|lycees?)\b/)
  if (rangeMatch) {
    const hi = Number(rangeMatch[2])
    if (Number.isFinite(hi) && hi >= 1 && hi <= 10) return hi
  }
  const singleMatch = norm.match(/\b(\d{1,2})\s+(?:universites?|ecoles?|etablissements?|centres?|options?|pistes?|formations?|lycees?)\b/)
  if (singleMatch) {
    const n = Number(singleMatch[1])
    if (Number.isFinite(n) && n >= 1 && n <= 10) return n
  }
  const wordMap: Record<string, number> = { deux: 2, trois: 3, quatre: 4, cinq: 5 }
  const wordMatch = norm.match(/\b(deux|trois|quatre|cinq)\s+(?:universites?|ecoles?|etablissements?|centres?|options?|pistes?|formations?|lycees?)\b/)
  if (wordMatch) return wordMap[wordMatch[1]] || null
  return null
}

function analyzeSignals(norm: string, question: string): ConversationSignals {
  const cityMatch = KNOWN_CITIES.find((c) => c.pattern.test(norm))
  const levelMatch = norm.match(/\b(ns1|ns2|ns3|ns4|philo|rheto|terminale|bac|9e)\b/i)
  const noUniversity =
    /\b(sans\s+(?:aller\s+a\s+l\s+|l\s+|faire\s+d\s+)?universite?s?|pas\s+d\s+universite?s?|hors\s+universite?s?|formation\s+courte|fomasyon\s+kout|centre\s+technique|sant\s+teknik|infp|cfp)\b/i.test(
      norm,
    )
  const boursesExplicit = /\b(bourse|bourses|bous|gratuit|gratuitement|gratuite|sans\s+frais|leta|etatique|public|publique|publiques)\b/i.test(norm)
  const lowBudget =
    boursesExplicit ||
    /\b(petit\s+budget|ti\s+bidje|mwayen\s+ekonomik|budget\s+limite|tres\s+limite|pas\s+beaucoup\s+de\s+budget|pas\s+d\s+argent|moyens\s+limites)\b/i.test(
      norm,
    )

  return {
    isGreeting: isPureGreeting(question),
    isThanks: /\b(merci|mesi|top|super|genial|parfait|cool)\b/.test(norm),
    isHowAreYou: /\b(ca\s+va|comment\s+ca\s+va|comment\s+vas\s+tu|tu\s+vas\s+bien|koman\s+ou\s+ye|sak\s+pase)\b/.test(norm),
    isWhoAreYou: /\b(qui\s+es\s+tu|tu\s+es\s+qui|comment\s+tu\s+t\s+appelles|ki\s+moun\s+ou\s+ye)\b/.test(norm),
    isFarewell: /\b(au\s+revoir|a\s+bientot|babay|na\s+we)\b/.test(norm),
    isStressedOrLost: /\b(stresse|stress|peur|angoisse|perdu|hesite|decourage|panique|pa\s+konn\s+sa\s+pou\s+m\s+fe|komplike|difficile)\b/.test(
      norm,
    ),
    wantsShortPath: noUniversity,
    lowBudget,
    boursesExplicit,
    asksDifference: /\b(difference|diferans|compare|comparer|entre)\b/.test(norm),
    asksFollowUp: /^(oui|ouais|wi|d\s*accord|ok|vas\s*y|continue|dis\s*moi|eksplike|plis|plus\s+de\s+details|et\s+pour\b)/.test(
      norm,
    ),
    wantsZoneProximity: /\b(zone\s+de|dans\s+la\s+zone|alentours?|environs?|autour\s+de|pres\s+de|proche\s+de|pas\s+loin\s+de|bo\s+kote|toupre)\b/.test(
      norm,
    ),
    requestedCount: extractRequestedCount(norm),
    detectedCity: cityMatch?.label || null,
    detectedLevel: levelMatch ? levelMatch[1].toUpperCase() : null,
  }
}

function extractCityInfo(norm: string): { villeDepart?: string; commune?: string } {
  for (const city of KNOWN_CITIES) {
    const match = norm.match(city.pattern)
    if (!match) continue
    const idx = match.index ?? 0
    const before = norm.slice(Math.max(0, idx - 32), idx)
    if (/(je suis|j habite|depuis|mwen nan|mwen rete|depart)\b/.test(before)) {
      return { villeDepart: city.label }
    }
    return { commune: city.label }
  }
  return {}
}

function extractDomaineTokens(norm: string): string[] {
  const withoutCities = KNOWN_CITIES.reduce((acc, c) => acc.replace(c.pattern, ' '), norm)
  const withoutDepts = DEPARTMENTS.reduce((acc, d) => acc.replace(d.pattern, ' '), withoutCities)

  const rawTokens = withoutDepts
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !/^\d+$/.test(t) && !QUERY_STOP_WORDS.has(t))

  return [...new Set(rawTokens)].slice(0, 5)
}

function buildHumanSmallTalk(
  signals: ConversationSignals,
  settings: AgentSettings,
  profile?: SanitizedStudentProfile | null,
): string {
  const isKr = settings.ton.langue === 'kr'
  const levelHint = profile?.level ? ` (${String(profile.level).toUpperCase()})` : ''

  if (signals.isThanks) {
    return isKr
      ? 'Pa gen pwoblèm ditou, sa fè m plezi pou m ede w ! Si w gen yon lòt kesyon sou kou ou yo, Bak la oswa yon lekòl nan EduMaps, mwen toujou la.'
      : 'Avec grand plaisir ! Si tu veux qu’on regarde autre chose — une révision, une série ou une école près de chez toi — n’hésite surtout pas.'
  }

  if (signals.isFarewell) {
    return isKr
      ? 'N a wè pita ! Bon kouraj ak etid ou yo, ou kapab retounen nenpòt ki lè.'
      : 'À très bientôt ! Bon courage pour la suite de tes révisions, je reste disponible dès que tu as besoin.'
  }

  if (signals.isWhoAreYou) {
    return isKr
      ? 'Mwen se TS-Agent 01, konpayon ou sou Edupath AI. Travay mwen se ede elèv segondè an Ayiti konprann seri yo, prepare egzamen ak jwenn bon fòmasyon reyèl nan EduMaps san okenn devinèt. E ou menm, nan ki klas ou ye ?'
      : 'Je suis TS-Agent 01, ton conseiller sur Edupath AI. Je suis là pour t’aider à y voir clair dans les séries du Nouveau Secondaire, réviser le Bac pas à pas ou repérer de vraies formations en Haïti sans te raconter d’histoires. Tu es en quelle classe en ce moment ?'
  }

  if (signals.isHowAreYou) {
    return isKr
      ? `Mwen anfòm nèt, mèsi paske ou mande ! E ou menm, kijan etid yo ap mache jodi a${levelHint} ? Di m sa k ap trakase w oswa sa w ap chèche.`
      : `Ça va très bien, merci de demander ! Et toi, comment avancent tes cours et tes projets en ce moment ? Dis-moi ce sur quoi je peux te donner un coup de main.`
  }

  if (signals.isStressedOrLost) {
    return isKr
      ? 'Respire yon ti kras, sa toutafè nòmal pou w santi presyon oswa ezite devan tout chwa sa yo. Nou ka pran l etap pa etap ansanm : di m sa ki pi enkyete w la — yon matyè pou Bak la oswa chwa yon metye.'
      : 'Prends une petite respiration : c’est tout à fait normal de se sentir un peu perdu ou sous pression devant le Bac et les choix d’orientation. On va débloquer ça ensemble tranquillement — dis-moi ce qui te préoccupe le plus en ce moment.'
  }

  return isKr
    ? 'Bonjou ! Kontan pale avè w. Di m ki sa k nan tèt ou jodi a : ou bezwen èd pou yon egzamen, konprann diferan seri NS yo, oswa chèche yon bon lekòl oswa bous an Ayiti ?'
    : 'Bonjour ! Ravi de discuter avec toi. Qu’est-ce que je peux faire pour t’aider aujourd’hui : préparer un sujet de cours, comparer les séries du secondaire ou chercher une formation adaptée à ton budget ?'
}

function formatHumanTutorResponse(
  passages: BrainPassage[],
  settings: AgentSettings,
  signals: ConversationSignals,
  isStudyQuestion: boolean,
): string {
  const isKr = settings.ton.langue === 'kr'
  const nbHints = settings.ton.nbIndicesAvantSolution
  const top = passages[0]

  const introParts: string[] = []
  if (signals.isStressedOrLost) {
    introParts.push(
      isKr
        ? 'Pa dekouraje, nou pral gade sa trankilman ansanm.'
        : 'Pas de panique, on va décortiquer ça calmement ensemble.',
    )
  }

  if (settings.ton.mode === 'tuteur' && nbHints > 0 && isStudyQuestion) {
    const sentences = top.extrait
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)

    const opener = isKr
      ? `Ann pran sa etap pa etap apati **${top.titre}** pou w ka jwenn lojik la pou kont ou :`
      : `On va avancer pas à pas ensemble à partir de **${top.titre}**, comme ça tu gardes la main sur le raisonnement :`

    const hints: string[] = []
    if (sentences.length > 0) {
      hints.push(isKr ? `**Endis 1 :** ${sentences[0]}` : `**Indice 1 :** ${sentences[0]}`)
    }
    if (nbHints >= 2) {
      hints.push(
        sentences[1]
          ? isKr
            ? `**Endis 2 :** ${sentences[1]}`
            : `**Indice 2 :** ${sentences[1]}`
          : isKr
            ? '**Endis 2 :** Kòmanse pa ekri done ou deja konnen nan enonse a anvan ou aplike fòmil la.'
            : '**Indice 2 :** Note d’abord proprement les valeurs données dans ton énoncé avant de poser ton calcul.',
      )
    }

    const closing = isKr
      ? 'Ki premye etap ou ta eseye ak de endis sa yo ? Ekri m sa w panse a !'
      : 'Avec ces deux pistes, quelle première étape tenterais-tu ? Écris-moi ton idée et on vérifie ensemble !'

    return [...introParts, opener, ...hints, closing].join('\n\n')
  }

  const maxItems = settings.ton.longueur === 'courte' ? 2 : settings.ton.longueur === 'detaillee' ? 4 : 3
  const selected = passages.slice(0, maxItems)

  let lead = isKr
    ? 'Men enfòmasyon verifye ki soti nan baz konesans sou edikasyon ak kou an Ayiti :'
    : 'Voici les repères essentiels tirés de notre base vérifiée sur l’éducation et les programmes en Haïti :'

  if (signals.asksDifference) {
    lead = isKr
      ? 'Se yon bon kesyon ! Men kijan pou w distenge yo fasilman :'
      : 'C’est une très bonne question pour bien t’orienter ! Voici comment les distinguer simplement :'
  }

  const body = selected.map((p) => `- **${p.titre}** : ${p.extrait}`).join('\n')
  const followUp = isKr
    ? 'Èske pwen sa yo klè pou ou, oswa ou vle m apwofondi youn ladan yo ?'
    : 'Est-ce que ça t’éclaire déjà un peu mieux ? Dis-moi si tu veux explorer un département ou un type d’école en particulier.'

  return [...introParts, lead, body, followUp].join('\n\n')
}

function formatHumanEdumapsResponse(
  result: {
    pointDepartUtilise: { label: string }
    totalCorrespondances: number
    etablissements: EdumapsCandidate[]
    avertissementDonneesManquantes?: string
  },
  settings: AgentSettings,
  signals: ConversationSignals,
  hasBrainAbove: boolean,
): string {
  const isKr = settings.ton.langue === 'kr'
  const baseShown = settings.ton.longueur === 'courte' ? 2 : settings.ton.longueur === 'detaillee' ? 5 : 4
  const maxShown = signals.requestedCount ? Math.min(signals.requestedCount, result.etablissements.length) : baseShown
  const items = result.etablissements.slice(0, maxShown)

  let intro = ''
  if (hasBrainAbove) {
    intro = isKr
      ? `Anplis de sa, men **${items.length} etablisman** ki koresponn depi ${result.pointDepartUtilise.label} :`
      : `Côté établissements concrets, voici aussi **${items.length} piste${items.length > 1 ? 's' : ''}** repérée${items.length > 1 ? 's' : ''} depuis ${result.pointDepartUtilise.label} :`
  } else if (signals.wantsZoneProximity && signals.detectedCity) {
    intro = isKr
      ? `Men **${items.length} opsyon** ki pi pre zòn ${signals.detectedCity} (nan ${signals.detectedCity} oswa nan komin vwazen imedya yo) :`
      : `Dans la zone de **${signals.detectedCity}** (et communes voisines immédiates à quelques kilomètres), voici **${items.length} établissement${items.length > 1 ? 's' : ''}** vérifié${items.length > 1 ? 's' : ''} :`
  } else if (signals.wantsShortPath) {
    intro = isKr
      ? `Se yon chwa trè entèlijan pou aprann yon metye pratik san w pa oblije pase nan yon long sik inivèsitè. Men ${items.length} sant nan baz EduMaps (depi ${result.pointDepartUtilise.label}) ki ka mache ak pwojè w la :`
      : `Vouloir te former de manière pratique et rapide sans passer par un long cursus universitaire est une approche très réaliste. Depuis ${result.pointDepartUtilise.label}, voici ${items.length} piste${items.length > 1 ? 's' : ''} concrète${items.length > 1 ? 's' : ''} dans EduMaps :`
  } else if (signals.lowBudget && signals.detectedCity) {
    intro = isKr
      ? `Ou nan ${signals.detectedCity} epi w ap chèche yon bon chemen ki respekte yon ti bidjè — se trè byen pou w antisipe sa depi kounye a. Men sa m jwenn pou ou (depi ${result.pointDepartUtilise.label}) :`
      : `Préparer ton projet depuis ${signals.detectedCity} en faisant attention au budget, c’est exactement le bon réflexe. J’ai repéré ${result.totalCorrespondances} piste${result.totalCorrespondances > 1 ? 's' : ''} sérieuse${result.totalCorrespondances > 1 ? 's' : ''} pour toi (au départ de ${result.pointDepartUtilise.label}) :`
  } else if (signals.lowBudget) {
    intro = isKr
      ? `Mwen konprann toutafè ou vle jwenn opòtinite ki pa peze twò lou sou bidjè w. Men ${items.length} etablisman nan EduMaps pou w gade (depi ${result.pointDepartUtilise.label}) :`
      : `Je comprends tout à fait ton souci de trouver une piste accessible financièrement. Voici ${items.length} établissement${items.length > 1 ? 's' : ''} vérifié${items.length > 1 ? 's' : ''} depuis ${result.pointDepartUtilise.label} :`
  } else {
    intro = isKr
      ? `Bon, mwen gade sa ki disponib pou ou nan EduMaps depi ${result.pointDepartUtilise.label} : men ${items.length} opsyon ki koresponn ak sa w ap chèche a :`
      : `Voici ce que j’ai trouvé de plus pertinent pour toi au départ de ${result.pointDepartUtilise.label} (${result.totalCorrespondances} correspondance${result.totalCorrespondances > 1 ? 's' : ''} au total) :`
  }

  const bullets = items.map((est) => {
    const dist =
      est.distanceKm !== null
        ? isKr
          ? `anviwon ${est.distanceKm} km`
          : `à environ ${est.distanceKm} km`
        : isKr
          ? 'distans pou verifye'
          : 'distance à vérifier'

    const formations =
      est.formations.length > 0
        ? est.formations.slice(0, 3).join(', ')
        : isKr
          ? 'pwogram pou konfime dirèkteman'
          : 'formations à confirmer sur place'

    const cleanFee = String(est.frais || '').replace(/\.+$/, '')
    const isUnknownFee = /^inconnu/i.test(cleanFee)
    const fraisNote = isUnknownFee
      ? isKr
        ? 'frè yo pou konfime dirèkteman ak etablisman an'
        : 'frais à confirmer directement auprès de l’établissement'
      : isKr
        ? `frè endike : ${cleanFee}`
        : `frais indiqués : ${cleanFee}`

    if (isKr) {
      return `- **${est.nom}** nan ${est.commune} (${est.departement}, ${dist}) — Pwogram : ${formations}. ${fraisNote}.`
    }
    return `- **${est.nom}** à ${est.commune} (${est.departement}, ${dist}) — Formations : ${formations} ; ${fraisNote}.`
  })

  const closing = isKr
    ? 'Èske youn nan pis sa yo atire atansyon w, oswa ou vle nou gade nan yon lòt komin ?'
    : 'Est-ce qu’une de ces pistes te parle, ou tu préfères qu’on élargisse la recherche à une autre ville ou un autre domaine ?'

  const parts = [intro, bullets.join('\n')]
  if (result.avertissementDonneesManquantes && !items.some((i) => /^inconnu/i.test(String(i.frais || '')))) {
    parts.push(
      isKr
        ? 'Ti konsèy pratik : kèk detay kontak oswa dat pa konplè nan fich la, donk toujou rele oswa pase wè yo anvan w deplase.'
        : 'Petit conseil : certains détails pratiques ne sont pas renseignés dans la fiche, pense à confirmer avant de te déplacer.',
    )
  }
  parts.push(closing)
  return parts.join('\n\n')
}

function formatSiteKnowledgeResponse(
  siteRes: SearchSiteResult,
  settings: AgentSettings,
  openedAction: AgentAction | null,
): string {
  const isKr = settings.ton.langue === 'kr'
  const blocks: string[] = []

  if (openedAction?.type === 'ui.openWebPage') {
    const label = openedAction.payload.title || openedAction.payload.url
    blocks.push(
      isKr
        ? `Mwen louvri paj entènèt **${label}** dirèkteman andan TeknoSpace pou ou.`
        : `J’ouvre la page web **${label}** directement dans la visionneuse intégrée de TeknoSpace.`,
    )
  } else if (openedAction?.type === 'ui.navigate') {
    blocks.push(
      isKr
        ? `Mwen louvri paj **${openedAction.payload.to}** sou TeknoSpace pou ou.`
        : `J’ouvre la page **${openedAction.payload.to}** sur TeknoSpace.`,
    )
  }

  if (siteRes.overviewRequested) {
    blocks.push(
      isKr
        ? 'Men sa w ka jwenn toupatou sou TeknoSpace (Edupath AI) pou gide pwojè w la :'
        : 'Je connais toutes les rubriques de TeknoSpace (Edupath AI) et je peux même ouvrir chaque page ou lien vérifié directement ici :',
    )
    const pageLines = siteRes.pages.map((p) => `- **${p.title}** (${p.path}) : ${p.summary}`)
    blocks.push(pageLines.join('\n'))
    if (siteRes.organisationNote) {
      blocks.push(siteRes.organisationNote)
    }
    blocks.push(
      isKr
        ? 'Di m ki paj oswa ki sit ofisyèl (ex. MENFP, UEH, MSPP) ou vle m ouvri pou ou !'
        : 'Dis-moi simplement quelle page du site (comparateur, évaluation, mes documents, EduMaps…) ou quel portail officiel tu veux que j’ouvre pour toi !',
    )
    return blocks.join('\n\n')
  }

  if (siteRes.series.length > 0) {
    const header = isKr
      ? 'Men enfòmasyon verifye sou seri Nouvo Segondè yo :'
      : 'Voici les informations vérifiées sur les séries du Nouveau Secondaire :'
    const lines = siteRes.series.slice(0, 4).map((s) => {
      const mats = s.matieresDominantes.length > 0 ? ` Matières clés : ${s.matieresDominantes.slice(0, 3).join(', ')}.` : ''
      const deb = s.debouches.length > 0 ? ` Pistes : ${s.debouches.slice(0, 2).join(' ; ')}.` : ''
      return `- **${s.sigle} — ${s.nom}** (${s.statut}) : ${s.signification}${mats}${deb}`
    })
    blocks.push([header, lines.join('\n')].join('\n\n'))
    if (siteRes.series[0]?.vigilance) {
      blocks.push(`À garder en tête : ${siteRes.series[0].vigilance}`)
    }
  }

  if (siteRes.resources.length > 0) {
    const header = isKr
      ? 'Men resous ofisyèl ak lyen verifye ki nan katalòg la :'
      : 'Voici les ressources et liens officiels repérés dans le catalogue TeknoSpace :'
    const lines = siteRes.resources.slice(0, 4).map((r) => `- **${r.title}** : ${r.summary} (${r.url})`)
    blocks.push([header, lines.join('\n')].join('\n\n'))
  }

  if (siteRes.pages.length > 0 && siteRes.series.length === 0 && siteRes.resources.length === 0) {
    const header =
      openedAction?.type === 'ui.navigate'
        ? isKr
          ? 'Men sa w ap jwenn sou paj sa a :'
          : 'Voici ce que tu trouveras sur cette page :'
        : isKr
          ? 'Men paj TeknoSpace ki koresponn ak sa w ap chèche a :'
          : 'Voici les pages de TeknoSpace qui correspondent à ta demande :'
    const lines = siteRes.pages.slice(0, 4).map((p) => `- **${p.title}** (${p.path}) : ${p.summary}`)
    blocks.push([header, lines.join('\n')].join('\n\n'))
  }

  return blocks.join('\n\n')
}

// [TSA:GUARD] [TSA:TOOL] Exécute TS-Agent 01 en mode local vérifié (zéro appel réseau, zéro invention, ton humain).
export function runLocalFallbackAgent(input: LocalFallbackInput): AgentResponsePayload {
  const baseSettings = input.settings || DEFAULT_SETTINGS
  const question = String(input.message || '').trim()
  const normRaw = normalize(question)
  const looksKreyol = /\b(bonjou|bonswa|koman|mwen|bous\s+detid|fomasyon|lekol|ki\s+jan|kijan|jwenn|kote|ayiti|mesi\s+anpil|pou\s+m|konbyen|kalkile|divize\s+pa|rasin\s+kare|okare)\b/.test(
    normRaw,
  )
  const settings: AgentSettings =
    looksKreyol && baseSettings.ton.langue !== 'kr'
      ? { ...baseSettings, ton: { ...baseSettings.ton, langue: 'kr' } }
      : baseSettings

  const calledTools = new Set<string>()
  const collectedSources: AgentSource[] = []
  const collectedActions: AgentAction[] = []

  if (isPromptInjectionAttempt(question)) {
    return {
      texte: buildNoSourceMessage(settings, true),
      actions: [],
      sources: [],
      meta: {
        outilsAppeles: [],
        reglagesActifs: settings,
        refus: true,
        modeLocal: true,
      },
    }
  }

  // 1. Demande explicite avec URL http(s) fournie par l'élève (ouverture dans la visionneuse intégrée au site).
  const explicitUrl = extractExplicitHttpUrl(question)
  if (explicitUrl) {
    if (!isSafePublicWebUrl(explicitUrl)) {
      return {
        texte:
          settings.ton.langue === 'kr'
            ? 'Pou sekirite w, mwen pa ka louvri yon adrès lokal oswa ki pa pwoteje.'
            : 'Pour ta sécurité, je ne peux pas ouvrir une adresse locale ou non publique. Utilise uniquement une adresse web publique commençant par https://.',
        actions: [],
        sources: [],
        meta: {
          outilsAppeles: [],
          reglagesActifs: settings,
          refus: true,
          modeLocal: true,
        },
      }
    }
    const hostname = new URL(explicitUrl).hostname
    const uiRes = runUiActionTool(
      { type: 'ui.openWebPage', payload: { url: explicitUrl, title: hostname } },
      settings,
    )
    if (uiRes.accepted && uiRes.action) {
      collectedActions.push(uiRes.action)
      collectedSources.push({ titre: hostname, url: explicitUrl })
    }
    const actions = filterValidatedActions(collectedActions, settings)
    return {
      texte:
        settings.ton.langue === 'kr'
          ? `Mwen louvri paj **${hostname}** dirèkteman andan TeknoSpace pou ou.`
          : `J’ouvre **${hostname}** directement dans la visionneuse intégrée de TeknoSpace !`,
      actions,
      sources: deduplicateSources(collectedSources),
      meta: {
        outilsAppeles: ['ui_action'],
        reglagesActifs: settings,
        refus: false,
        modeLocal: true,
      },
    }
  }

  let effectiveQuestion = question
  const signals = analyzeSignals(normRaw, question)

  // Si l'élève envoie une réponse très courte de suivi (« oui », « plus de détails »), on réutilise son dernier message utilisateur.
  if (signals.asksFollowUp && input.history?.length) {
    const prevUser = [...input.history].reverse().find((h) => h.role === 'user' && h.content.trim().length > 10)
    if (prevUser) {
      effectiveQuestion = `${prevUser.content} ${question}`
    }
  }

  const rawDomainTokens = extractDomaineTokens(normRaw)
  const hasTopicIntent =
    detectStudyIntent(normRaw) ||
    detectOrientationIntent(normRaw) ||
    detectComplexQuestion(normRaw) ||
    detectOpenIntent(normRaw) ||
    detectSiteOrFiliereIntent(normRaw) ||
    isSiteOverviewQuery(normRaw) ||
    isMathOrLogicQuery(question)
  const stressedWithoutConcreteTopic = signals.isStressedOrLost && rawDomainTokens.length === 0 && !detectStudyIntent(normRaw) && !isMathOrLogicQuery(question)

  if (
    !signals.asksFollowUp &&
    (stressedWithoutConcreteTopic ||
      (!hasTopicIntent && (signals.isGreeting || signals.isHowAreYou || signals.isWhoAreYou || signals.isFarewell)))
  ) {
    return {
      texte: buildHumanSmallTalk(signals, settings, input.profile),
      actions: [],
      sources: [],
      meta: {
        outilsAppeles: [],
        reglagesActifs: settings,
        refus: false,
        modeLocal: true,
      },
    }
  }

  const norm = normalize(effectiveQuestion)
  const wantsOpen = detectOpenIntent(norm)
  if (!wantsOpen) {
    const wantsDirectAnswer = /\b(donne|montre|affiche).*(reponse|solution)\b/i.test(normRaw)
    const mathLogicSolved = solveMathLogic(effectiveQuestion, {
      language: settings.ton.langue,
      tutorMode: settings.ton.mode === 'tuteur' && !wantsDirectAnswer,
      nbHints: settings.ton.nbIndicesAvantSolution,
    })
    if (mathLogicSolved) {
      return {
        texte: mathLogicSolved.formatted,
        actions: [],
        sources: [
          {
            titre: 'Moteur de calcul et logique TeknoSpace',
            chemin: '/assistant',
          },
        ],
        meta: {
          outilsAppeles: ['solve_math_logic'],
          reglagesActifs: settings,
          refus: false,
          modeLocal: true,
        },
      }
    }
  }

  const isStudy = detectStudyIntent(norm)
  const isEducationSystem = detectEducationSystemIntent(norm)
  const isComplex = detectComplexQuestion(norm)
  const isOrientation = detectOrientationIntent(norm)
  const wantsWebPage = detectWebPageIntent(norm)
  const wantsSiteOrFiliere = detectSiteOrFiliereIntent(norm) || isSiteOverviewQuery(norm)

  let brainPassages: BrainPassage[] = []
  if ((isStudy || isEducationSystem || isComplex || !isOrientation) && !wantsOpen && !isSiteOverviewQuery(norm)) {
    calledTools.add('search_brain')
    const brainRes = runSearchBrainTool({ query: effectiveQuestion }, settings, {
      dbPath: input.dbPaths?.brainDbPath,
    })
    brainPassages = brainRes.passages
    for (const p of brainPassages) {
      collectedSources.push({
        titre: p.titre,
        chemin: p.chemin,
        ...(p.dateVerification ? { dateVerification: p.dateVerification } : {}),
      })
    }
  }

  let siteResult: SearchSiteResult | null = null
  let primarySiteAction: AgentAction | null = null

  if (wantsOpen || wantsSiteOrFiliere) {
    calledTools.add('search_site')
    siteResult = runSearchSiteTool({ query: effectiveQuestion }, settings)

    for (const page of siteResult.pages) {
      collectedSources.push({ titre: page.title, chemin: page.path })
    }
    for (const serie of siteResult.series) {
      collectedSources.push({
        titre: `${serie.sigle} — ${serie.nom}`,
        chemin: serie.route,
        dateVerification: serie.verifiedAt,
      })
    }
    for (const resource of siteResult.resources) {
      collectedSources.push({
        titre: resource.title,
        chemin: resource.route,
        ...(resource.url && isSafePublicWebUrl(resource.url) ? { url: resource.url } : {}),
        dateVerification: resource.verifiedAt,
      })
    }

    if (wantsOpen) {
      const resourceWithUrl = siteResult.resources.find((r) => r.url && isSafePublicWebUrl(r.url))
      const wantsResourceDetail =
        siteResult.resources.length > 0 &&
        (/\b(res-\d+|fiche)\b/.test(norm) || (siteResult.pages.length === 0 && !wantsWebPage))

      if (wantsResourceDetail) {
        calledTools.add('ui_action')
        const uiRes = runUiActionTool(
          { type: 'ui.navigate', payload: { to: siteResult.resources[0].route } },
          settings,
        )
        if (uiRes.accepted && uiRes.action) {
          collectedActions.push(uiRes.action)
          primarySiteAction = uiRes.action
        }
      } else if ((wantsWebPage || siteResult.pages.length === 0) && resourceWithUrl) {
        calledTools.add('ui_action')
        const uiRes = runUiActionTool(
          { type: 'ui.openWebPage', payload: { url: resourceWithUrl.url, title: resourceWithUrl.title } },
          settings,
        )
        if (uiRes.accepted && uiRes.action) {
          collectedActions.push(uiRes.action)
          primarySiteAction = uiRes.action
        }
      } else if (
        siteResult.series.length > 0 &&
        /\b(svt|smp|ses|lla|sti|stt|stdr|stms|si|pedagogique)\b/.test(norm) &&
        !/\bcomparateur\b/.test(norm)
      ) {
        calledTools.add('ui_action')
        const uiRes = runUiActionTool(
          { type: 'ui.navigate', payload: { to: siteResult.series[0].route } },
          settings,
        )
        if (uiRes.accepted && uiRes.action) {
          collectedActions.push(uiRes.action)
          primarySiteAction = uiRes.action
        }
      } else if (siteResult.pages.length > 0) {
        calledTools.add('ui_action')
        const targetPath = siteResult.pages[0].path
        const uiRes = runUiActionTool({ type: 'ui.navigate', payload: { to: targetPath } }, settings)
        if (uiRes.accepted && uiRes.action) {
          collectedActions.push(uiRes.action)
          primarySiteAction = uiRes.action
        }
      }
    }
  }

  let edumapsResult: ReturnType<typeof queryEdumaps> | null = null
  const domaineTokens = extractDomaineTokens(norm)
  const noUniversity = signals.wantsShortPath
  const boursesExplicit = signals.boursesExplicit
  const lowBudgetHint = signals.lowBudget
  const skipEdumapsForPureSiteNav = Boolean(primarySiteAction) || isSiteOverviewQuery(norm)

  if (!skipEdumapsForPureSiteNav && (isOrientation || isEducationSystem || !isStudy || (brainPassages.length === 0 && domaineTokens.length > 0))) {
    const cityInfo = extractCityInfo(norm)
    const deptMatch = DEPARTMENTS.find((d) => d.pattern.test(norm))
    const wantsSemiPro = /\bsemi[\s-]?(?:professionnel(?:le)?s?|pro)\b/.test(norm)
    const wantsPro = !wantsSemiPro && /\b(ecoles?\s+professionnelles?|professionnel(?:le)?s?|pwofesyonel|infp|cfp|eni)\b/.test(norm)
    const wantsClassic = /\b(ecoles?\s+classiques?|classiques?|fondamental(?:e|es|aux)?|prescolaire|lycees?)\b/.test(norm)
    const wantsUni = !noUniversity && /\b(universites?|inivesite|facultes?|upr|superieur)\b/.test(norm)
    const wantsLangues = /\b(langue|langues|anglais|espagnol)\b/.test(norm)
    const pathwayHits = [wantsSemiPro, wantsPro, wantsClassic, wantsUni].filter(Boolean).length

    let typeEtablissement: string | undefined
    if (noUniversity) {
      typeEtablissement = 'technique'
    } else if (pathwayHits === 1) {
      if (wantsSemiPro) typeEtablissement = 'semi_professionnel'
      else if (wantsClassic) typeEtablissement = /\blycees?\b/.test(norm) && !/\b(classiques?|fondamental|prescolaire)\b/.test(norm) ? 'lycees' : 'classique'
      else if (wantsPro) typeEtablissement = 'professionnel'
      else if (wantsUni) typeEtablissement = 'universites'
    } else if (wantsLangues && pathwayHits === 0) {
      typeEtablissement = 'langues'
    }

    const domaine = domaineTokens.join(' ')
    const zoneCity = signals.wantsZoneProximity ? cityInfo.commune || cityInfo.villeDepart : cityInfo.commune
    const allowBroadOrientation =
      !domaine &&
      (isOrientation ||
        isEducationSystem ||
        lowBudgetHint ||
        Boolean(deptMatch) ||
        Boolean(zoneCity) ||
        noUniversity ||
        pathwayHits > 0)

    const isNationalOverview = !deptMatch && /\b(10\s+departements|dix\s+departements|tout\s+le\s+pays|niveau\s+national)\b/.test(norm)

    if (domaine || allowBroadOrientation) {
      calledTools.add('query_edumaps')
      const baseQuery: QueryEdumapsInput = {
        ...(domaine ? { domaine } : {}),
        ...(typeEtablissement ? { typeEtablissement } : {}),
        ...(deptMatch ? { departement: deptMatch.value } : {}),
        ...(zoneCity ? { commune: zoneCity } : {}),
        ...(cityInfo.villeDepart ? { villeDepart: cityInfo.villeDepart } : zoneCity ? { villeDepart: zoneCity } : {}),
        ...(signals.wantsZoneProximity && zoneCity ? { expandNearCommune: true, zoneProximiteKm: 10 } : {}),
        ...(isNationalOverview ? { distanceMaxKm: null } : {}),
        ...(boursesExplicit || (!domaine && lowBudgetHint) ? { boursesSeulement: true } : {}),
      }

      let res = queryEdumaps(baseQuery, settings, { dbPath: input.dbPaths?.edumapsDbPath })

      if (noUniversity && res.etablissements.length === 0) {
        const alt = queryEdumaps(
          { ...baseQuery, typeEtablissement: undefined },
          settings,
          { dbPath: input.dbPaths?.edumapsDbPath },
        )
        const nonUni = alt.etablissements.filter((e) => e.categorie !== 'universites')
        res = {
          ...alt,
          totalCorrespondances: nonUni.length,
          etablissements: nonUni,
        }
      } else if (res.etablissements.length === 0 && baseQuery.boursesSeulement && (domaine || deptMatch || cityInfo.commune)) {
        res = queryEdumaps(
          { ...baseQuery, boursesSeulement: false },
          settings,
          { dbPath: input.dbPaths?.edumapsDbPath },
        )
      }

      edumapsResult = res
      for (const est of res.etablissements) {
        collectedSources.push({
          titre: est.nom,
          id: est.id,
          ...(est.siteWeb && isSafePublicWebUrl(est.siteWeb) ? { url: est.siteWeb } : {}),
          ...(est.dateVerification ? { dateVerification: est.dateVerification } : {}),
        })
      }

      if (wantsOpen && wantsWebPage && !primarySiteAction) {
        const estWithSite = res.etablissements.find((e) => e.siteWeb && isSafePublicWebUrl(e.siteWeb))
        if (estWithSite) {
          calledTools.add('ui_action')
          const uiRes = runUiActionTool(
            { type: 'ui.openWebPage', payload: { url: estWithSite.siteWeb, title: estWithSite.nom } },
            settings,
          )
          if (uiRes.accepted && uiRes.action) {
            collectedActions.push(uiRes.action)
            primarySiteAction = uiRes.action
          }
        }
      } else if (
        res.etablissements.length > 0 &&
        settings.pouvoirs.peutModifierCarte &&
        (Boolean(domaine) || Boolean(deptMatch) || /\b(edumaps|carte|kat|montre)\b/.test(norm))
      ) {
        const filterPayload: Record<string, unknown> = {}
        if (domaine) filterPayload.query = domaineTokens[0]
        if (deptMatch) filterPayload.department = deptMatch.value
        else if (res.etablissements[0]?.departement) filterPayload.department = res.etablissements[0].departement
        const uiRes = runUiActionTool({ type: 'map.setFilter', payload: filterPayload }, settings)
        if (uiRes.accepted && uiRes.action) {
          collectedActions.push(uiRes.action)
        }
      }
    }
  }

  // Filet secondaire : si EduMaps et TS-o1 n'ont rien renvoyé, on vérifie search_brain puis search_site.
  if (collectedSources.length === 0 && !calledTools.has('search_brain')) {
    calledTools.add('search_brain')
    const brainRes = runSearchBrainTool({ query: effectiveQuestion }, settings, {
      dbPath: input.dbPaths?.brainDbPath,
    })
    brainPassages = brainRes.passages
    for (const p of brainPassages) {
      collectedSources.push({
        titre: p.titre,
        chemin: p.chemin,
        ...(p.dateVerification ? { dateVerification: p.dateVerification } : {}),
      })
    }
  }

  if (collectedSources.length === 0 && !calledTools.has('search_site')) {
    calledTools.add('search_site')
    const fallbackSite = runSearchSiteTool({ query: effectiveQuestion }, settings)
    if (
      fallbackSite.pages.length > 0 ||
      fallbackSite.series.length > 0 ||
      fallbackSite.resources.length > 0
    ) {
      siteResult = fallbackSite
      for (const page of fallbackSite.pages) {
        collectedSources.push({ titre: page.title, chemin: page.path })
      }
      for (const serie of fallbackSite.series) {
        collectedSources.push({
          titre: `${serie.sigle} — ${serie.nom}`,
          chemin: serie.route,
          dateVerification: serie.verifiedAt,
        })
      }
      for (const resource of fallbackSite.resources) {
        collectedSources.push({
          titre: resource.title,
          chemin: resource.route,
          ...(resource.url && isSafePublicWebUrl(resource.url) ? { url: resource.url } : {}),
          dateVerification: resource.verifiedAt,
        })
      }
    }
  }

  const sources = deduplicateSources(collectedSources)
  const actions = filterValidatedActions(collectedActions, settings)

  if (sources.length === 0) {
    const refus = settings.fiabilite.sourcesObligatoires && settings.fiabilite.siPasDeSource === 'refuser'
    return {
      texte: buildNoSourceMessage(settings, false),
      actions: [],
      sources: [],
      meta: {
        outilsAppeles: [...calledTools],
        reglagesActifs: settings,
        refus,
        modeLocal: true,
      },
    }
  }

  const sections: string[] = []
  if (brainPassages.length > 0) {
    sections.push(formatHumanTutorResponse(brainPassages, settings, signals, isStudy))
  }
  if (
    siteResult &&
    (siteResult.overviewRequested ||
      siteResult.pages.length > 0 ||
      siteResult.series.length > 0 ||
      siteResult.resources.length > 0)
  ) {
    sections.push(formatSiteKnowledgeResponse(siteResult, settings, primarySiteAction))
  }
  if (edumapsResult && edumapsResult.etablissements.length > 0) {
    sections.push(formatHumanEdumapsResponse(edumapsResult, settings, signals, sections.length > 0))
  }

  return {
    texte: sections.join('\n\n'),
    actions,
    sources,
    meta: {
      outilsAppeles: [...calledTools],
      reglagesActifs: settings,
      refus: false,
      modeLocal: true,
    },
  }
}
