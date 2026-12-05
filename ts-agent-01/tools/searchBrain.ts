/**
 * [TSA:FICHIER] searchBrain.ts
 * RÔLE      : Outil TS-Agent 01 qui expose search_brain (recherche dans les cours, sujets de Bac et concours de brain.db).
 * MODIFIER SI : « je veux ajuster la description ou les paramètres JSON Schema de search_brain » → éditer SEARCH_BRAIN_TOOL_DEFINITION.
 * DÉPEND DE : ../brain/search.ts, ../config/settings.defaults.ts
 */
import { type BrainSearchResult, searchBrain } from '../brain/search.ts'
import { type AgentSettings, DEFAULT_SETTINGS } from '../config/settings.defaults.ts'

// [TSA:TOOL] Définition JSON Schema de l'outil search_brain pour le tool calling du modèle.
export const SEARCH_BRAIN_TOOL_DEFINITION = {
  name: 'search_brain',
  description:
    'Recherche des passages vérifiés dans les documents scolaires (sujets de Bac, cours NS1-NS4, concours universitaires) stockés dans brain.db.',
  parameters: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: 'Mots-clés ou question scolaire à rechercher dans brain.db (ex. "théorème de Pythagore", "concours UEH").',
      },
    },
    required: ['query'],
  },
}

// [TSA:TOOL] Exécute la recherche documentaire en appliquant strictement les limites et seuils des réglages actifs.
export function runSearchBrainTool(
  args: { query?: string },
  settings: AgentSettings = DEFAULT_SETTINGS,
  options: { dbPath?: string } = {},
): BrainSearchResult {
  const query = String(args?.query || '').trim().slice(0, 240)
  if (!query) {
    return {
      available: true,
      mode: 'NONE',
      passages: [],
      totalRetained: 0,
      message: 'Requête vide.',
    }
  }
  return searchBrain(query, settings, options)
}
