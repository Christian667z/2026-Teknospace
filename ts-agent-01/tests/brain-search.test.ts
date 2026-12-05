/**
 * [TSA:FICHIER] brain-search.test.ts
 * RÔLE      : Script CLI pour tester la recherche FTS5 sur brain.db (ou sur une base temporaire de test si brain.db est absent).
 * MODIFIER SI : « je veux ajouter une requête de test sur TS-o1 » → modifier les cas de test ci-dessous.
 * DÉPEND DE : node:assert/strict, node:fs, node:os, node:path, node:sqlite, ../brain/search.ts, ../config/settings.schema.ts
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { closeBrainDb, DEFAULT_BRAIN_DB_PATH, searchBrain } from '../brain/search.ts'
import { resolveSettings } from '../config/settings.schema.ts'

// Crée une base FTS5 minimale de démonstration si le vrai brain.db n'est pas encore déposé.
function createFixtureBrainDb(targetPath: string): void {
  const db = new DatabaseSync(targetPath)
  db.exec(`
    CREATE TABLE documents (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      path TEXT NOT NULL,
      verified_at TEXT
    );
    CREATE TABLE chunks (
      id INTEGER PRIMARY KEY,
      document_id INTEGER NOT NULL,
      content TEXT NOT NULL
    );
    CREATE VIRTUAL TABLE chunks_fts USING fts5(content, content='chunks', content_rowid='id');

    INSERT INTO documents (id, title, path, verified_at) VALUES
      (1, 'Bac NS4 Mathématiques — Géométrie plane', 'bac\\ns4\\maths_pythagore_2025.md', '2026-11-08'),
      (2, 'Cours Physique SMP — Optique géométrique', 'cours\\smp\\optique.md', '2026-11-08'),
      (3, 'Cours SVT NS4 — Génétique humaine', 'cours\\svt\\genetique.md', '2026-11-08'),
      (4, 'Bac SES — Économie et développement', 'bac\\ses\\economie_2025.md', '2026-11-08'),
      (5, 'Cours Histoire d Haïti — Période contemporaine', 'cours\\histoire\\haiti_contemporaine.md', '2026-11-08'),
      (6, 'Cours Chimie — Solutions aqueuses et pH', 'cours\\chimie\\ph.md', '2026-11-08');

    INSERT INTO chunks (id, document_id, content) VALUES
      (1, 1, 'Dans un triangle rectangle, le théorème de Pythagore relie la longueur de l hypoténuse aux deux autres côtés : a² + b² = c². Exercice Bac : calculer BC sachant AB = 6 cm et AC = 8 cm.'),
      (2, 1, 'Réciproque du théorème de Pythagore : si le carré du plus grand côté vaut la somme des carrés des deux autres côtés, alors le triangle est rectangle.'),
      (3, 2, 'En optique géométrique, un rayon incident se réfléchit avec un angle égal à l angle d incidence sur un miroir plan.'),
      (4, 3, 'La mitose assure la reproduction conforme des cellules somatiques et conserve le nombre de chromosomes de la cellule mère.'),
      (5, 4, 'La croissance économique mesure l augmentation durable de la production de biens et services dans un pays.'),
      (6, 5, 'La Constitution et les institutions publiques structurent l organisation administrative des départements d Haïti.'),
      (7, 6, 'Une solution acide possède un pH inférieur à 7 à 25 degrés Celsius ; une solution neutre a un pH égal à 7.'),
      (8, 1, 'Pour résoudre une équation du second degré, on calcule le discriminant delta égal à b au carré moins 4ac.');

    INSERT INTO chunks_fts(chunks_fts) VALUES ('rebuild');
  `)
  db.close()
}

const useRealBrain = fs.existsSync(process.env.TS_BRAIN_DB_PATH || DEFAULT_BRAIN_DB_PATH)
const cliQuery = process.argv.slice(2).join(' ').trim()
const settings = resolveSettings()

let tempDir = ''
let testDbPath = process.env.TS_BRAIN_DB_PATH || DEFAULT_BRAIN_DB_PATH

if (!useRealBrain) {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ts-brain-test-'))
  testDbPath = path.join(tempDir, 'test-brain.db')
  createFixtureBrainDb(testDbPath)
  console.log('Note : brain.db absent dans ts-agent-01/brain/ -> exécution sur base FTS5 de test.')
}

try {
  if (cliQuery) {
    const res = searchBrain(cliQuery, settings, { dbPath: testDbPath })
    console.log(JSON.stringify(res, null, 2))
  } else {
    // Test 1 : théorème de Pythagore -> doit renvoyer des résultats réels avec chemins normalisés (/).
    const pythagore = searchBrain('théorème de Pythagore', settings, { dbPath: testDbPath })
    assert.equal(pythagore.available, true)
    assert.ok(pythagore.passages.length > 0, 'Doit trouver des passages sur le théorème de Pythagore.')
    assert.ok(!pythagore.passages[0].chemin.includes('\\'), 'Le chemin doit être normalisé avec /.')
    console.log(`Test 1 ("théorème de Pythagore") -> mode=${pythagore.mode}, passages=${pythagore.passages.length}`)

    // Test 2 : diplomate -> le cerveau scolaire n'a pas d'orientation -> 0 passage pertinent.
    const diplomate = searchBrain('diplomate', settings, { dbPath: testDbPath })
    assert.equal(diplomate.available, true)
    assert.equal(diplomate.passages.length, 0, 'Ne doit pas retourner de passage hors sujet pour "diplomate".')
    console.log(`Test 2 ("diplomate") -> mode=${diplomate.mode}, passages=${diplomate.passages.length}`)
  }
} finally {
  closeBrainDb()
  if (tempDir) {
    fs.rmSync(tempDir, { recursive: true, force: true })
  }
}
