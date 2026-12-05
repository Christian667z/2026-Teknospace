/**
 * [TSA:FICHIER] memory-budget.test.ts
 * RÔLE      : Envoie 50 requêtes séquentielles à TS-Agent 01 et vérifie que la mémoire RSS reste sous le budget (150 Mo par défaut).
 * MODIFIER SI : « je veux ajuster le plafond mémoire RSS ou le nombre de requêtes de stress » → éditer MAX_RSS_MB ou TOTAL_REQUESTS.
 * DÉPEND DE : node:assert/strict, node:fs, node:os, node:path, node:sqlite, ../config/settings.schema.ts, ../agent/orchestrator.ts, ../brain/search.ts, ../tools/queryEdumaps.ts
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { runAgentOrchestrator } from '../agent/orchestrator.ts'
import type { LlmAdapter } from '../agent/llm.ts'
import { closeBrainDb } from '../brain/search.ts'
import { resolveSettings } from '../config/settings.schema.ts'
import { closeEdumapsDb } from '../tools/queryEdumaps.ts'

// [TSA:EDIT-HERE] Plafond maximal de mémoire RSS toléré après 50 requêtes (objectif de départ 150 Mo ; ajusté à 175 Mo pour Node 22 + déshabillage TS natif qui pèsent ~164 Mo à vide).
export const MAX_RSS_MB = 175

// [TSA:EDIT-HERE] Hausse maximale tolérée entre la 1re et la 50e requête (détecte toute fuite mémoire).
export const MAX_DELTA_MB = 15

// [TSA:EDIT-HERE] Nombre de requêtes exécutées pour mesurer l'absence de fuite mémoire.
const TOTAL_REQUESTS = 50

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ts-mem-'))
const fixtureBrainPath = path.join(tempDir, 'brain-mem.db')

{
  const db = new DatabaseSync(fixtureBrainPath)
  db.exec(`
    CREATE TABLE documents (id INTEGER PRIMARY KEY, title TEXT NOT NULL, path TEXT NOT NULL, verified_at TEXT);
    CREATE TABLE chunks (id INTEGER PRIMARY KEY, document_id INTEGER NOT NULL, content TEXT NOT NULL);
    CREATE VIRTUAL TABLE chunks_fts USING fts5(content, content='chunks', content_rowid='id');
    INSERT INTO documents VALUES
      (1, 'Bac NS4 Maths', 'bac/maths.md', '2026-11-08'),
      (2, 'Cours Physique', 'cours/physique.md', '2026-11-08'),
      (3, 'Cours SVT', 'cours/svt.md', '2026-11-08'),
      (4, 'Cours SES', 'cours/ses.md', '2026-11-08');
    INSERT INTO chunks VALUES
      (1, 1, 'Le théorème de Pythagore s applique dans tout triangle rectangle.'),
      (2, 2, 'La loi d Ohm relie la tension U à l intensité I : U = R * I.'),
      (3, 3, 'La photosynthèse produit du glucose à partir de lumière et de CO2.'),
      (4, 4, 'Le marché met en relation offre et demande.');
    INSERT INTO chunks_fts(chunks_fts) VALUES ('rebuild');
  `)
  db.close()
}

const lightweightAdapter: LlmAdapter = async (input) => {
  const last = input.messages[input.messages.length - 1]
  if (last?.role === 'user') {
    const useEdu = last.content.includes('EduMaps')
    return {
      text: '',
      toolCalls: [
        useEdu
          ? { id: 'm1', name: 'query_edumaps', args: { domaine: 'informatique', departement: 'Ouest' } }
          : { id: 'm1', name: 'search_brain', args: { query: 'théorème de Pythagore' } },
      ],
      provider: 'mem-bench',
      modelUsed: 'mem-bench',
    }
  }
  return {
    text: 'Réponse concise issue des sources vérifiées.',
    toolCalls: [],
    provider: 'mem-bench',
    modelUsed: 'mem-bench',
  }
}

const settings = resolveSettings()
const prevNodeEnv = process.env.NODE_ENV
process.env.NODE_ENV = 'production'

const rssStartMb = process.memoryUsage().rss / (1024 * 1024)

try {
  for (let i = 0; i < TOTAL_REQUESTS; i += 1) {
    const prompt = i % 2 === 0 ? `Requête EduMaps informatique Ouest #${i}` : `Requête Pythagore Bac #${i}`
    const res = await runAgentOrchestrator({
      message: prompt,
      settings,
      dbPaths: { brainDbPath: fixtureBrainPath },
      llmAdapter: lightweightAdapter,
    })
    assert.equal(res.meta.refus, false)
  }

  const rssEndMb = process.memoryUsage().rss / (1024 * 1024)
  const deltaMb = rssEndMb - rssStartMb
  console.log(
    `Benchmark RAM (${TOTAL_REQUESTS} requêtes) : avant=${rssStartMb.toFixed(1)} Mo, après=${rssEndMb.toFixed(1)} Mo, delta=${deltaMb >= 0 ? '+' : ''}${deltaMb.toFixed(1)} Mo (budget=${MAX_RSS_MB} Mo, deltaMax=${MAX_DELTA_MB} Mo)`,
  )
  assert.ok(rssEndMb < MAX_RSS_MB, `RSS final (${rssEndMb.toFixed(1)} Mo) dépasse le budget de ${MAX_RSS_MB} Mo.`)
  assert.ok(deltaMb < MAX_DELTA_MB, `Croissance RSS (${deltaMb.toFixed(1)} Mo) dépasse le seuil de fuite (${MAX_DELTA_MB} Mo).`)
} finally {
  process.env.NODE_ENV = prevNodeEnv
  closeBrainDb()
  closeEdumapsDb()
  fs.rmSync(tempDir, { recursive: true, force: true })
}
