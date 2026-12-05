/**
 * [TSA:FICHIER] settings.test.ts
 * RÔLE      : Vérifie que resolveSettings() complète les défauts et rejette les valeurs hors limites.
 * MODIFIER SI : « je veux ajouter un test de validation des réglages » → ajouter une assertion ci-dessous.
 * DÉPEND DE : node:assert/strict, ../config/settings.schema.ts, ../config/settings.defaults.ts
 */
import assert from 'node:assert/strict'
import { DEFAULT_SETTINGS } from '../config/settings.defaults.ts'
import { resolveSettings } from '../config/settings.schema.ts'

// 1. Entrée vide -> réglages par défaut exacts.
const empty = resolveSettings()
assert.deepEqual(empty, DEFAULT_SETTINGS, 'Une entrée vide doit retourner les valeurs par défaut.')

// 2. Surcharges valides conservées.
const custom = resolveSettings({
  ton: { langue: 'kr', mode: 'tuteur', nbIndicesAvantSolution: 4 },
  contraintesEleve: { budgetMax: 5000, distanceMaxKm: 15, villeDepart: 'Pétion-Ville', boursesSeulement: true },
  pouvoirs: { peutModifierCarte: false },
})
assert.equal(custom.ton.langue, 'kr')
assert.equal(custom.ton.mode, 'tuteur')
assert.equal(custom.ton.nbIndicesAvantSolution, 4)
assert.equal(custom.contraintesEleve.budgetMax, 5000)
assert.equal(custom.contraintesEleve.distanceMaxKm, 15)
assert.equal(custom.contraintesEleve.villeDepart, 'Pétion-Ville')
assert.equal(custom.contraintesEleve.boursesSeulement, true)
assert.equal(custom.pouvoirs.peutModifierCarte, false)
assert.equal(custom.limites.maxPassages, 4)

// 3. Valeurs hors limites rejetées et ramenées aux valeurs par défaut.
const outOfBounds = resolveSettings({
  ton: { langue: 'en', nbIndicesAvantSolution: 99 },
  fiabilite: { scoreMinRecherche: -5 },
  contraintesEleve: { distanceMaxKm: 99999, budgetMax: -200, transport: 'avion' },
  limites: { maxPassages: 500, tokensMaxReponse: 10 },
})
assert.equal(outOfBounds.ton.langue, DEFAULT_SETTINGS.ton.langue)
assert.equal(outOfBounds.ton.nbIndicesAvantSolution, DEFAULT_SETTINGS.ton.nbIndicesAvantSolution)
assert.equal(outOfBounds.fiabilite.scoreMinRecherche, DEFAULT_SETTINGS.fiabilite.scoreMinRecherche)
assert.equal(outOfBounds.contraintesEleve.distanceMaxKm, DEFAULT_SETTINGS.contraintesEleve.distanceMaxKm)
assert.equal(outOfBounds.contraintesEleve.budgetMax, DEFAULT_SETTINGS.contraintesEleve.budgetMax)
assert.equal(outOfBounds.contraintesEleve.transport, DEFAULT_SETTINGS.contraintesEleve.transport)
assert.equal(outOfBounds.limites.maxPassages, DEFAULT_SETTINGS.limites.maxPassages)
assert.equal(outOfBounds.limites.tokensMaxReponse, DEFAULT_SETTINGS.limites.tokensMaxReponse)

// 4. Mode révision et modèles gratuits autorisés ; modèles payants ramenés au défaut gratuit.
const revisionFast = resolveSettings({
  ton: { mode: 'revision' },
  limites: { modele: 'gemini-3.1-flash-lite' },
})
assert.equal(revisionFast.ton.mode, 'revision')
assert.equal(revisionFast.limites.modele, 'gemini-3.1-flash-lite')

const blockedPaid = resolveSettings({
  limites: { modele: 'gemini-4-carbon' },
})
assert.equal(blockedPaid.limites.modele, DEFAULT_SETTINGS.limites.modele)

console.log('Tests settings OK : défauts, surcharges et rejets hors limites validés.')
