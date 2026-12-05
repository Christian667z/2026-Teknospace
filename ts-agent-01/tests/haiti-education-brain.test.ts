/**
 * [TSA:FICHIER] haiti-education-brain.test.ts
 * RÔLE      : Valide la couverture complète de l'Éducation nationale d'Haïti (MENFP), des 4 types d'écoles
 *             (classique, professionnel, semi-professionnel, universités) et des 10 départements dans TS-o1 et EduMaps.
 * MODIFIER SI : « je veux ajouter un cas de test départemental ou par type d'école » → compléter les assertions ci-dessous.
 * DÉPEND DE : node:assert/strict, ../agent/localFallback.ts, ../brain/search.ts, ../config/settings.schema.ts, ../tools/queryEdumaps.ts
 */
import assert from 'node:assert/strict'
import { runLocalFallbackAgent } from '../agent/localFallback.ts'
import { closeBrainDb, searchBrain } from '../brain/search.ts'
import { resolveSettings } from '../config/settings.schema.ts'
import { closeEdumapsDb, queryEdumaps } from '../tools/queryEdumaps.ts'

const ALL_TEN_DEPARTMENTS = [
  'Ouest',
  'Nord',
  'Nord-Est',
  'Nord-Ouest',
  'Artibonite',
  'Centre',
  'Sud',
  'Sud-Est',
  "Grand'Anse",
  'Nippes',
] as const

const ALL_FOUR_PATHWAYS = ['classique', 'professionnel', 'semi_professionnel', 'universites'] as const

const settings = resolveSettings({
  ton: { mode: 'orientation', longueur: 'detaillee' },
  contraintesEleve: { distanceMaxKm: null, boursesSeulement: false, verifieSeulement: false },
})

try {
  // 1. Vérifier TS-o1 (brain.db) sur l'architecture MENFP, les 4 types d'écoles et les 10 départements.
  const brainQueries = [
    { label: 'MENFP / 9e AF / BUNEXE', query: 'MENFP DDE BUNEXE 9e année fondamentale baccalauréat' },
    { label: 'Écoles classiques', query: 'école classique préscolaire fondamental EFACAP lycée NS1 NS4' },
    { label: 'Écoles professionnelles', query: 'école professionnelle INFP CFP CAP DT BT ENI' },
    { label: 'Écoles semi-professionnelles', query: 'école semi-professionnelle bureautique couture cuisine formation courte' },
    { label: 'Universités publiques & privées', query: 'université Haïti UEH UPR LMD UNDH' },
  ]

  for (const item of brainQueries) {
    const res = searchBrain(item.query, settings)
    assert.equal(res.available, true, `brain.db doit être disponible pour "${item.label}"`)
    assert.ok(res.passages.length > 0, `TS-o1 doit retourner des passages pour "${item.label}"`)
  }

  for (const dept of ALL_TEN_DEPARTMENTS) {
    const res = searchBrain(`éducation nationale écoles universités département ${dept}`, settings)
    assert.equal(res.available, true)
    assert.ok(res.passages.length > 0, `TS-o1 doit connaître le panorama éducatif du département "${dept}"`)
  }
  console.log('1/3 TS-o1 (brain.db) OK : MENFP, 4 types d’écoles et 10 départements couverts.')

  // 2. Vérifier EduMaps (edumaps.db) : les 4 voies présentes dans chacun des 10 départements (40 vérifications).
  for (const dept of ALL_TEN_DEPARTMENTS) {
    for (const pathway of ALL_FOUR_PATHWAYS) {
      const res = queryEdumaps(
        {
          departement: dept,
          typeEtablissement: pathway,
          distanceMaxKm: null,
          verifieSeulement: false,
        },
        settings,
      )
      assert.equal(res.available, true)
      assert.ok(
        res.etablissements.length > 0,
        `EduMaps doit contenir au moins un établissement "${pathway}" dans le département "${dept}"`,
      )
    }
  }

  // Normalisation de variante orthographique Grand-Anse -> Grand'Anse
  const grandAnseVariant = queryEdumaps(
    { departement: 'Grand-Anse', typeEtablissement: 'universite', distanceMaxKm: null, verifieSeulement: false },
    settings,
  )
  assert.ok(grandAnseVariant.etablissements.length > 0, 'Doit normaliser "Grand-Anse" vers "Grand\'Anse"')
  console.log('2/3 EduMaps (edumaps.db) OK : 40/40 combinaisons (10 départements × 4 voies) couvertes.')

  // 3. Vérifier runLocalFallbackAgent sur des questions naturelles complètes.
  const nationalOverview = runLocalFallbackAgent({
    message:
      "Explique l'éducation nationale d'Haïti, les écoles classiques, professionnelles, semi-professionnelles et les universités sur les 10 départements du pays.",
    settings,
  })
  assert.equal(nationalOverview.meta.refus, false, 'La synthèse nationale ne doit pas refuser')
  assert.ok(nationalOverview.meta.outilsAppeles.includes('search_brain'), 'Doit consulter TS-o1')
  assert.ok(nationalOverview.meta.outilsAppeles.includes('query_edumaps'), 'Doit consulter EduMaps')
  assert.ok(nationalOverview.sources.length >= 2, 'Doit citer des sources vérifiées TS-o1 + EduMaps')

  const nippesSemiPro = runLocalFallbackAgent({
    message: 'Quelles écoles semi-professionnelles existent dans les Nippes ?',
    settings,
  })
  assert.equal(nippesSemiPro.meta.refus, false)
  assert.ok(nippesSemiPro.sources.length > 0, 'Doit trouver des formations semi-pro dans les Nippes')
  assert.ok(/Nippes|Miragoâne/i.test(nippesSemiPro.texte), 'La réponse doit citer les Nippes ou Miragoâne')

  const artiboniteClassic = runLocalFallbackAgent({
    message: "Quelles écoles classiques existent dans l'Artibonite ?",
    settings,
  })
  assert.equal(artiboniteClassic.meta.refus, false)
  assert.ok(artiboniteClassic.sources.length > 0, "Doit trouver des écoles classiques dans l'Artibonite")
  assert.ok(/Artibonite|Gonaïves|Saint-Marc/i.test(artiboniteClassic.texte))

  const grandAnseUniPro = runLocalFallbackAgent({
    message: "Quelles universités et écoles professionnelles y a-t-il dans la Grand'Anse ?",
    settings,
  })
  assert.equal(grandAnseUniPro.meta.refus, false)
  assert.ok(grandAnseUniPro.sources.length > 0, "Doit trouver universités et pro en Grand'Anse")
  assert.ok(/Jérémie|Grand'Anse|UPGA/i.test(grandAnseUniPro.texte))

  console.log('3/3 LocalFallback OK : réponses nationales et départementales validées.')
} finally {
  closeBrainDb()
  closeEdumapsDb()
}
