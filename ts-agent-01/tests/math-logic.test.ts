/**
 * [TSA:FICHIER] math-logic.test.ts
 * RÔLE      : Valide la compréhension et la résolution de calculs, algèbre, suites et problèmes logiques dans TS-Agent 01.
 * MODIFIER SI : « je veux ajouter un nouveau type de calcul ou de raisonnement logique » → ajouter un test ci-dessous.
 * DÉPEND DE : node:assert/strict, ../../src/lib/mathLogicSolver.js, ../agent/localFallback.ts, ../agent/orchestrator.ts, ../config/settings.schema.ts
 */
import assert from 'node:assert/strict'
import { solveMathLogic } from '../../src/lib/mathLogicSolver.js'
import { runLocalFallbackAgent } from '../agent/localFallback.ts'
import { runAgentOrchestrator } from '../agent/orchestrator.ts'
import type { LlmAdapter } from '../agent/llm.ts'
import { resolveSettings } from '../config/settings.schema.ts'

const defaultSettings = resolveSettings({})
const tutorSettings = resolveSettings({ ton: { mode: 'tuteur', nbIndicesAvantSolution: 2 } })

// 1. Arithmétique & expressions verbales (FR et Kreyòl)
const arith1 = solveMathLogic('Combien font (12 + 8) * 3 - 10 / 2 ?')
assert.ok(arith1 && arith1.answer === '55', `Attendu 55, reçu ${arith1?.answer}`)

const arith2 = solveMathLogic('Calcule 12,5 × 4 + √144')
assert.ok(arith2 && arith2.answer === '62', `Attendu 62, reçu ${arith2?.answer}`)

const arithFact = solveMathLogic('Factorielle de 5')
assert.ok(arithFact && arithFact.answer === '120', `Attendu 120, reçu ${arithFact?.answer}`)

const arithZero = solveMathLogic('10 / 0')
assert.ok(arithZero && /zéro|zewo/i.test(arithZero.answer), 'Division par zéro gérée proprement')

const arithFallbackDiv = runLocalFallbackAgent({
  message: 'Combien font (12 + 8) * 3 - 10 / 2 ?',
  settings: defaultSettings,
})
assert.equal(arithFallbackDiv.meta.refus, false)
assert.ok(arithFallbackDiv.meta.outilsAppeles.includes('solve_math_logic'), 'Division 10 / 2 ne doit pas déclencher ui_action')
assert.ok(arithFallbackDiv.texte.includes('55'), 'Doit calculer 55')

const arithKr = runLocalFallbackAgent({
  message: 'Konbyen 12 fwa 15 ye ?',
  settings: defaultSettings,
})
assert.equal(arithKr.meta.refus, false)
assert.ok(arithKr.meta.outilsAppeles.includes('solve_math_logic'))
assert.ok(arithKr.texte.includes('180'), 'Doit calculer 12 * 15 = 180 en Kreyòl')

// 2. Pourcentages, règle de trois, moyennes simples et pondérées
const pct1 = solveMathLogic('Combien fait 15 % de 2400 HTG ?')
assert.ok(pct1 && pct1.answer === '360', `Attendu 360, reçu ${pct1?.answer}`)

const pct2 = solveMathLogic('Un article coûte 1500 HTG avec une réduction de 20%')
assert.ok(pct2 && pct2.answer === '1200', `Attendu 1200, reçu ${pct2?.answer}`)

const rule3 = solveMathLogic('Si 3 cahiers coûtent 450 HTG, combien coûtent 7 cahiers ?')
assert.ok(rule3 && rule3.answer === '1050', `Attendu 1050, reçu ${rule3?.answer}`)

const avgSimple = solveMathLogic('Calcule la moyenne de 12, 14, 16, 18')
assert.ok(avgSimple && avgSimple.answer === '15', `Attendu 15, reçu ${avgSimple?.answer}`)

const avgWeighted = solveMathLogic('Moyenne pondérée : 14 coeff 3, 12 coeff 2, 16 coeff 5')
assert.ok(avgWeighted && avgWeighted.answer === '14.6', `Attendu 14.6, reçu ${avgWeighted?.answer}`)

// 3. Algèbre : équations 1er et 2nd degré
const eqLin1 = solveMathLogic('Résous 2x + 5 = 19')
assert.ok(eqLin1 && eqLin1.answer === 'x = 7', `Attendu x = 7, reçu ${eqLin1?.answer}`)

const eqLin2 = solveMathLogic('3x - 7 = x + 9')
assert.ok(eqLin2 && eqLin2.answer === 'x = 8', `Attendu x = 8, reçu ${eqLin2?.answer}`)

const eqQuad = solveMathLogic('Résous x² - 5x + 6 = 0')
assert.ok(eqQuad && eqQuad.answer.includes('2') && eqQuad.answer.includes('3'), `Attendu 2 et 3, reçu ${eqQuad?.answer}`)

const eqNoReal = solveMathLogic('x^2 + 4 = 0')
assert.ok(eqNoReal && /aucune solution réelle/i.test(eqNoReal.answer), 'Doit détecter Δ < 0')

// 4. Suites logiques numériques
const seqGeom = solveMathLogic('Suite logique : 2, 4, 8, 16, ?')
assert.ok(seqGeom && seqGeom.answer.startsWith('32'), `Attendu 32, reçu ${seqGeom?.answer}`)

const seqFib = solveMathLogic('Complète la suite : 1, 1, 2, 3, 5, 8, ?')
assert.ok(seqFib && seqFib.answer.startsWith('13'), `Attendu 13, reçu ${seqFib?.answer}`)

const seqQuad = solveMathLogic('Quel nombre suit : 2, 6, 12, 20, 30, ?')
assert.ok(seqQuad && seqQuad.answer.startsWith('42'), `Attendu 42, reçu ${seqQuad?.answer}`)

// 5. Logique propositionnelle, comparaison/transitivité, syllogismes et énigmes
const boolRes = solveMathLogic('Si P est vrai et Q est faux, que vaut P => Q ?')
assert.ok(boolRes && boolRes.answer === 'FAUX', `Attendu FAUX, reçu ${boolRes?.answer}`)

const orderRes = solveMathLogic('Paul est plus grand que Marc. Luc est plus petit que Marc. Qui est le plus grand ?')
assert.ok(orderRes && orderRes.answer === 'Paul', `Attendu Paul, reçu ${orderRes?.answer}`)

const orderAgeRes = solveMathLogic('Marie est plus âgée que Jean, et Sophie est plus âgée que Marie. Qui est la plus jeune ?')
assert.ok(orderAgeRes && orderAgeRes.answer === 'Jean', `Attendu Jean, reçu ${orderAgeRes?.answer}`)

const syllogismValid = solveMathLogic('Tous les mammifères sont des animaux. Tous les chiens sont des mammifères. Rex est un chien. Rex est-il un animal ?')
assert.ok(syllogismValid && /oui/i.test(syllogismValid.answer), `Attendu Oui, reçu ${syllogismValid?.answer}`)

const syllogismFallacy = solveMathLogic('Tous les chiens sont des animaux. Rex est un animal. Rex est-il un chien ?')
assert.ok(syllogismFallacy && /ne peut pas conclure/i.test(syllogismFallacy.answer), 'Doit détecter le sophisme de conversion')

const batBall = solveMathLogic('Un cahier et un stylo coûtent 110 HTG ensemble. Le cahier coûte 100 HTG de plus que le stylo. Combien coûte chacun ?')
assert.ok(batBall && batBall.answer === '5 et 105', `Attendu 5 et 105, reçu ${batBall?.answer}`)

const primeCheck = solveMathLogic('Est-ce que 97 est un nombre premier ?')
assert.ok(primeCheck && /oui/i.test(primeCheck.answer), `Attendu Oui, reçu ${primeCheck?.answer}`)

const unitConv = solveMathLogic('Convertis 2,5 km en m')
assert.ok(unitConv && unitConv.answer === '2500 m', `Attendu 2500 m, reçu ${unitConv?.answer}`)

// 6. Mode tuteur (indices progressifs sans spolier la réponse finale)
const tutorRes = runLocalFallbackAgent({
  message: 'Résous 2x + 5 = 19',
  settings: tutorSettings,
})
assert.equal(tutorRes.meta.refus, false)
assert.ok(/Indice 1/i.test(tutorRes.texte), 'Mode tuteur doit fournir Indice 1')
assert.ok(!/\*\*Résultat :\*\*/.test(tutorRes.texte), 'Mode tuteur ne doit pas donner directement le résultat final')

// 7. Orchestrateur avec LLM : via outil solve_math_logic ET via raisonnement direct
const mathLlmAdapter: LlmAdapter = async (input) => {
  const lastMsg = input.messages[input.messages.length - 1]
  const firstUser = input.messages.find((m) => m.role === 'user')
  const q = (firstUser?.role === 'user' ? firstUser.content : '').toLowerCase()

  if (lastMsg?.role === 'user' && q.includes('2x + 5')) {
    return {
      text: '',
      toolCalls: [{ id: 'call_math_1', name: 'solve_math_logic', args: { problem: '2x + 5 = 19' } }],
      provider: 'test-adapter',
      modelUsed: 'test-deterministic',
    }
  }
  if (lastMsg?.role === 'tool') {
    return {
      text: 'En soustrayant 5 puis en divisant par 2, on obtient x = 7.',
      toolCalls: [],
      provider: 'test-adapter',
      modelUsed: 'test-deterministic',
    }
  }
  if (q.includes('suite logique')) {
    return {
      text: 'Chaque terme est multiplié par 2 : le nombre suivant est 32.',
      toolCalls: [],
      provider: 'test-adapter',
      modelUsed: 'test-deterministic',
    }
  }
  return { text: '', toolCalls: [], provider: 'test-adapter', modelUsed: 'test-deterministic' }
}

const orchTool = await runAgentOrchestrator({
  message: 'Résous 2x + 5 = 19',
  settings: defaultSettings,
  llmAdapter: mathLlmAdapter,
})
assert.equal(orchTool.meta.refus, false)
assert.ok(orchTool.meta.outilsAppeles.includes('solve_math_logic'))
assert.ok(orchTool.texte.includes('7'))

const orchDirect = await runAgentOrchestrator({
  message: 'Suite logique : 2, 4, 8, 16, ?',
  settings: defaultSettings,
  llmAdapter: mathLlmAdapter,
})
assert.equal(orchDirect.meta.refus, false, 'Une réponse logique directe du LLM ne doit pas être écrasée par un refus')
assert.ok(orchDirect.texte.includes('32'))

// 8. Garde-fou inchangé sur les questions imaginaires / hors base
const fakeSchool = runLocalFallbackAgent({
  message: 'Quel est le tarif exact du concours de l’université imaginaire Atlantis à Jacmel en 2027 ?',
  settings: defaultSettings,
})
assert.equal(fakeSchool.meta.refus, true)
assert.equal(fakeSchool.sources.length, 0)

console.log('Tests math-logic OK : arithmétique, algèbre, pourcentages, suites, logique, tuteur et garde-fous validés.')
