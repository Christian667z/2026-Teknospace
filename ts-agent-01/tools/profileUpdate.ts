/**
 * [TSA:FICHIER] profileUpdate.ts
 * RÔLE      : Outil TS-Agent 01 qui propose une mise à jour sécurisée du profil élève sans jamais modifier les réglages de l'agent.
 * MODIFIER SI : « je veux ajouter ou restreindre un champ modifiable du profil » → ajuster PROFILE_UPDATE_TOOL_DEFINITION et validateAgentAction.
 * DÉPEND DE : ../actions/actionSchema.ts, ../config/settings.defaults.ts
 */
import { type AgentAction, validateAgentAction } from '../actions/actionSchema.ts'
import { type AgentSettings, DEFAULT_SETTINGS } from '../config/settings.defaults.ts'

// [TSA:TOOL] [TSA:ACTION] Définition JSON Schema de l'outil propose_profile_update.
export const PROFILE_UPDATE_TOOL_DEFINITION = {
  name: 'propose_profile_update',
  description:
    'Propose une mise à jour du profil d’orientation de l’élève (niveau, département, commune, intérêts, objectifs, contraintes). Ne modifie jamais les réglages de l’agent ni l’identité civile.',
  parameters: {
    type: 'object',
    properties: {
      level: { type: 'string', description: 'Niveau scolaire (ex. "ns4", "ns3", "ns2", "ns1", "9e").' },
      department: { type: 'string', description: 'Département d’Haïti (ex. "ouest", "nord", "artibonite").' },
      commune: { type: 'string', description: 'Commune ou ville (ex. "Pétion-Ville").' },
      interests: {
        type: 'array',
        items: { type: 'string' },
        description: 'Centres d’intérêt académiques ou professionnels.',
      },
      goals: {
        type: 'array',
        items: { type: 'string' },
        description: 'Objectifs d’orientation de l’élève.',
      },
      constraints: {
        type: 'array',
        items: { type: 'string' },
        description: 'Contraintes pratiques (ex. "budget-limite", "formation-courte").',
      },
    },
  },
}

export interface ProfileUpdateToolResult {
  accepted: boolean
  action?: AgentAction
  requiresConfirmation?: boolean
  reason?: string
}

// [TSA:TOOL] [TSA:GUARD] [TSA:ACTION] Vérifie pouvoirs.peutModifierProfil avant de retourner une action profile.update validée.
export function runProfileUpdateTool(
  args: Record<string, unknown> = {},
  settings: AgentSettings = DEFAULT_SETTINGS,
): ProfileUpdateToolResult {
  if (!settings.pouvoirs.peutModifierProfil) {
    return {
      accepted: false,
      reason: 'Mise à jour du profil désactivée dans les réglages (pouvoirs.peutModifierProfil = false).',
    }
  }

  const sanitizedPayload: Record<string, unknown> = {}
  const allowedKeys = ['level', 'department', 'commune', 'interests', 'goals', 'constraints', 'school', 'academicNotes']
  for (const key of allowedKeys) {
    if (args && args[key] !== undefined) {
      sanitizedPayload[key] = args[key]
    }
  }

  if (Object.keys(sanitizedPayload).length === 0) {
    return {
      accepted: false,
      reason: 'Aucun champ de profil valide fourni.',
    }
  }

  const checked = validateAgentAction({
    type: 'profile.update',
    payload: sanitizedPayload,
  })

  if (!checked.ok) {
    return {
      accepted: false,
      reason: `Mise à jour du profil refusée : ${checked.reason}`,
    }
  }

  return {
    accepted: true,
    action: checked.action,
    requiresConfirmation: settings.pouvoirs.confirmerAvantAction,
  }
}
