/**
 * [TSA:FICHIER] complex-queries.test.ts
 * RÔLE      : Valide la précision de TS-Agent 01 sur les requêtes complexes, multi-critères, de proximité et en Kreyòl.
 * MODIFIER SI : « je veux ajouter un cas complexe de régression utilisateur » → compléter les assertions ci-dessous.
 * DÉPEND DE : node:assert/strict, ../agent/localFallback.ts, ../brain/search.ts, ../config/settings.schema.ts, ../tools/queryEdumaps.ts
 */
import assert from 'node:assert/strict'
import { runLocalFallbackAgent } from '../agent/localFallback.ts'
import { closeBrainDb } from '../brain/search.ts'
import { resolveSettings } from '../config/settings.schema.ts'
import { closeEdumapsDb } from '../tools/queryEdumaps.ts'

const defaultSettings = resolveSettings({})
const tutorSettings = resolveSettings({ ton: { mode: 'tuteur', nbIndicesAvantSolution: 2 } })

try {
  // 1. Régression capture écran : "fait moi une liste de 2 ou 3 université dans la zone de delmas"
  const delmasZone = runLocalFallbackAgent({
    message: 'fait moi une liste de 2 ou 3 université dans la zone de delmas',
    settings: defaultSettings,
  })
  assert.equal(delmasZone.meta.refus, false)
  assert.ok(delmasZone.meta.outilsAppeles.includes('query_edumaps'), 'Doit appeler query_edumaps pour Delmas')
  assert.ok(/ESIH|UNASMOH|Quisqueya|ENS/i.test(delmasZone.texte), 'Doit lister de vraies universités proches de Delmas')
  assert.ok(!/Département de l’Ouest — Panorama éducatif/i.test(delmasZone.texte), 'Ne doit pas se contenter d’un résumé général')
  const delmasBullets = delmasZone.texte.split('\n').filter((l) => l.startsWith('- **'))
  assert.ok(delmasBullets.length >= 2 && delmasBullets.length <= 3, `Doit respecter "2 ou 3" (reçu ${delmasBullets.length})`)

  // 2. Proximité quand l'élève indique "j'habite à Delmas" + filtre domaine informatique strict (pas de faux positif ENS)
  const delmasInfo = runLocalFallbackAgent({
    message: "donne moi 3 universités dans la zone de Delmas qui ont l'informatique, et combien coûtent-elles ?",
    settings: defaultSettings,
  })
  assert.equal(delmasInfo.meta.refus, false)
  assert.ok(delmasInfo.meta.outilsAppeles.includes('query_edumaps'))
  assert.ok(/ESIH|UNASMOH|Quisqueya/i.test(delmasInfo.texte))
  assert.ok(!/École Normale Supérieure/i.test(delmasInfo.texte), 'ENS ne doit pas apparaître pour une recherche informatique')

  const delmasHabite = runLocalFallbackAgent({
    message: "j'habite à Delmas, donne moi 3 universités dans la zone",
    settings: defaultSettings,
  })
  assert.equal(delmasHabite.meta.refus, false)
  assert.ok(delmasHabite.meta.outilsAppeles.includes('query_edumaps'))
  assert.ok(/ESIH|UNASMOH|Quisqueya/i.test(delmasHabite.texte))

  // 3. Requête multi-critères : série NS3 + localisation Cap-Haïtien + médecine/génie + universités publiques + bourses
  const complexNord = runLocalFallbackAgent({
    message:
      "Je suis en NS3 à Cap-Haïtien, j'hésite entre SVT et SMP pour faire médecine ou génie civil, quelles universités publiques existent dans le Nord et y a-t-il des bourses ?",
    settings: defaultSettings,
  })
  assert.equal(complexNord.meta.refus, false)
  assert.ok(complexNord.meta.outilsAppeles.includes('search_brain'))
  assert.ok(complexNord.meta.outilsAppeles.includes('search_site'))
  assert.ok(complexNord.meta.outilsAppeles.includes('query_edumaps'))
  assert.ok(/SVT/i.test(complexNord.texte) && /SMP/i.test(complexNord.texte), 'Doit comparer SVT et SMP')
  assert.ok(/CHCL|Limonade|UPNCH|Nord/i.test(complexNord.texte), 'Doit citer les structures publiques du Nord')
  assert.ok(/HELP|MPCE|bourses/i.test(complexNord.texte), 'Doit inclure les infos bourses')

  // 4. Passerelles post-9e AF / échec au Bac + comparaison INFP vs semi-professionnelle
  const passerelles = runLocalFallbackAgent({
    message:
      "Que faire après la 9e AF ou si j'échoue au Bac, et quelle est la différence entre école professionnelle INFP et semi-professionnelle ?",
    settings: defaultSettings,
  })
  assert.equal(passerelles.meta.refus, false)
  assert.ok(passerelles.meta.outilsAppeles.includes('search_brain'))
  assert.ok(/9e Année Fondamentale|9e AF/i.test(passerelles.texte))
  assert.ok(/CAP|DT|BT/i.test(passerelles.texte))
  assert.ok(/semi-professionnelle/i.test(passerelles.texte))

  // 5. Question scolaire multi-thèmes (second degré delta OU loi d'Ohm) en orientation et en tuteur
  const multiStudy = runLocalFallbackAgent({
    message: "J'ai un exercice sur l'équation du second degré delta ou la loi d'Ohm, explique étape par étape",
    settings: defaultSettings,
  })
  assert.equal(multiStudy.meta.refus, false)
  assert.ok(/delta|b²\s*-\s*4ac/i.test(multiStudy.texte), 'Doit expliquer le discriminant delta')
  assert.ok(/Ohm|U\s*=\s*R/i.test(multiStudy.texte), "Doit expliquer aussi la loi d'Ohm")

  const tutorStudy = runLocalFallbackAgent({
    message: "J'ai un exercice sur l'équation du second degré delta, explique étape par étape",
    settings: tutorSettings,
  })
  assert.equal(tutorStudy.meta.refus, false)
  assert.ok(/Indice 1/i.test(tutorStudy.texte), 'En mode tuteur, doit donner des indices progressifs')

  // 6. Question complexe en Kreyòl sur universités publiques et bourses
  const kreyolUni = runLocalFallbackAgent({
    message: 'Kijan pou m antre nan inivèsite leta an Ayiti epi ki bous ki genyen ?',
    settings: defaultSettings,
  })
  assert.equal(kreyolUni.meta.refus, false)
  assert.ok(/HELP|MPCE|UEH/i.test(kreyolUni.texte), 'Doit répondre en Kreyòl avec de vraies sources UEH/HELP/MPCE')

  // 7. Garde-fou strict : question imaginaire refusée sans invention
  const refusal = runLocalFallbackAgent({
    message: 'Quel est le tarif exact du concours de l’université imaginaire Atlantis à Jacmel en 2027 ?',
    settings: defaultSettings,
  })
  assert.equal(refusal.meta.refus, true)
  assert.equal(refusal.sources.length, 0)

  console.log('Tests complex-queries OK : 7 scénarios complexes, proximité, Kreyòl et garde-fous validés.')
} finally {
  closeBrainDb()
  closeEdumapsDb()
}
