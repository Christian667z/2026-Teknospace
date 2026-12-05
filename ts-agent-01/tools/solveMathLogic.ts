/**
 * [TSA:FICHIER] solveMathLogic.ts
 * RÔLE      : Outil TS-Agent 01 qui expose solve_math_logic (calculs, équations, pourcentages, moyennes, suites et raisonnement logique).
 * MODIFIER SI : « je veux ajuster la définition JSON Schema ou la sortie de solve_math_logic » → éditer ce fichier.
 * DÉPEND DE : ../../src/lib/mathLogicSolver.js, ../config/settings.defaults.ts
 */
import { solveMathLogic } from '../../src/lib/mathLogicSolver.js'
import { type AgentSettings, DEFAULT_SETTINGS } from '../config/settings.defaults.ts'

export interface SolveMathLogicToolResult {
  solved: boolean
  kind?: string
  title?: string
  questionSummary?: string
  steps?: string[]
  hints?: string[]
  answer?: string
  formatted?: string
  message?: string
}

// [TSA:TOOL] Définition JSON Schema de l'outil solve_math_logic pour le tool calling du modèle.
export const SOLVE_MATH_LOGIC_TOOL_DEFINITION = {
  name: 'solve_math_logic',
  description:
    'Résout de façon exacte et étape par étape un calcul arithmétique, un pourcentage, une règle de trois, une moyenne simple ou pondérée (avec coefficients), une équation du 1er ou 2nd degré, une suite logique, un syllogisme, une énigme de comparaison/ordre ou une expression de logique booléenne.',
  parameters: {
    type: 'object',
    properties: {
      problem: {
        type: 'string',
        description:
          'Énoncé exact du calcul, de l’équation, de la suite ou du problème logique à résoudre (ex. "2x + 5 = 19", "15% de 2400", "Paul est plus grand que Marc, Luc est plus petit que Marc").',
      },
    },
    required: ['problem'],
  },
}

// [TSA:TOOL] Exécute le solveur mathématique et logique déterministe en respectant la langue et le mode tuteur configurés.
export function runSolveMathLogicTool(
  args: { problem?: string },
  settings: AgentSettings = DEFAULT_SETTINGS,
): SolveMathLogicToolResult {
  const problem = String(args?.problem || '').trim().slice(0, 900)
  if (!problem) {
    return { solved: false, message: 'Énoncé vide.' }
  }

  const solved = solveMathLogic(problem, {
    language: settings.ton.langue,
    tutorMode: settings.ton.mode === 'tuteur',
    nbHints: settings.ton.nbIndicesAvantSolution,
  })

  if (!solved) {
    return {
      solved: false,
      message:
        'Ce problème ne correspond pas à un motif déterministe direct : raisonne prudemment étape par étape en vérifiant chaque hypothèse.',
    }
  }

  return {
    solved: true,
    kind: solved.kind,
    title: solved.title,
    questionSummary: solved.questionSummary,
    steps: solved.steps,
    hints: solved.hints,
    answer: solved.answer,
    formatted: solved.formatted,
  }
}
