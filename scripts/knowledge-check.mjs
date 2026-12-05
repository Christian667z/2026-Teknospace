/* ==========================================================================
   scripts/knowledge-check.mjs — vérification du répertoire d'orientation.
   --------------------------------------------------------------------------
   Ce script ne modifie JAMAIS `knowledge_repertoire.md`. Il se contente de
   lire le fichier et d'afficher un rapport utile avant un déploiement :
     • taille en caractères et estimation de tokens ;
     • présence de la date de vérification (8 novembre 2026 / 2026-11-08) ;
     • liens trouvés, liens dupliqués, liens non http(s) ;
     • liste des sections (## et ###) ;
     • avertissements sur les mots sensibles (frais, bourse, date) sans les
       considérer comme des erreurs.

   Usage : npm run knowledge:check
   MODIFIER ICI : les seuils de taille et les motifs de date si le répertoire
   change de format.
   ========================================================================== */
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const FILE = join(ROOT, 'knowledge_repertoire.md')
const MAX_CHARS = 60000 // au-delà, l'injection complète devient coûteuse
const DATE_PATTERNS = [/8\s+novembre\s+2026/i, /2026-11-08/, /08\/11\/2026/]

function line(text, char = '─') {
  console.log(char.repeat(Math.min(text.length, 60)))
}

if (!existsSync(FILE)) {
  console.error('✗ Fichier introuvable : knowledge_repertoire.md')
  process.exit(1)
}

const content = readFileSync(FILE, 'utf8')
const chars = [...content].length
const bytes = Buffer.byteLength(content, 'utf8')
const estimatedTokens = Math.round(chars / 3.6) // approximation FR + liens
const problems = []
const warnings = []

console.log('\n=== Répertoire TeknoSpace — vérification (lecture seule) ===\n')

/* 1. Taille */
console.log(`Fichier        : knowledge_repertoire.md`)
console.log(`Taille         : ${chars.toLocaleString('fr-FR')} caractères · ${bytes.toLocaleString('fr-FR')} octets`)
console.log(`Tokens estimés : ~${estimatedTokens.toLocaleString('fr-FR')} (injecté en entier dans le prompt)`)
if (chars > MAX_CHARS) {
  problems.push(`Le fichier dépasse ${MAX_CHARS.toLocaleString('fr-FR')} caractères : l'injection complète risque de coûter cher.`)
}

/* 2. Date de vérification */
const hasDate = DATE_PATTERNS.some((pattern) => pattern.test(content))
console.log(`Date de vérif. : ${hasDate ? 'trouvée (8 novembre 2026)' : 'ABSENTE'}`)
if (!hasDate) problems.push('Aucune date de vérification (8 novembre 2026) trouvée dans le répertoire.')

/* 3. Liens */
const links = [...content.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)].map((match) => ({
  label: match[1].trim(),
  url: match[2].trim(),
}))
const urls = links.map((link) => link.url)
const duplicates = [...new Set(urls.filter((url, index) => urls.indexOf(url) !== index))]
const unsafe = urls.filter((url) => !/^https?:\/\//i.test(url))

console.log(`Liens Markdown  : ${links.length}`)
console.log(`Liens uniques   : ${new Set(urls).size}`)
if (duplicates.length > 0) {
  warnings.push(`${duplicates.length} lien(s) présent(s) plusieurs fois :`)
  for (const url of duplicates) {
    const count = urls.filter((item) => item === url).length
    console.log(`   • ${url} (${count} fois)`)
  }
}
if (unsafe.length > 0) {
  problems.push(`${unsafe.length} lien(s) ne commencent pas par http(s) : ${unsafe.join(', ')}`)
}

/* 4. Sections */
const sections = content
  .split(/\r?\n/)
  .filter((item) => /^#{2,3}\s+/.test(item))
  .map((item) => item.trim())
console.log(`Sections        : ${sections.length}`)
for (const section of sections) console.log(`   ${section}`)

/* 5. Mots sensibles (simple signalement, pas une erreur) */
const sensitive = ['frais', 'bourse', 'date limite', 'admission', 'reconnaissance']
const found = sensitive.filter((word) => new RegExp(word, 'i').test(content))
if (found.length > 0) {
  warnings.push(`Mots sensibles présents (à reconfirmer auprès des organismes) : ${found.join(', ')}`)
}

/* 6. Rappel de non-modification */
console.log('\nRappel : ce script ne modifie pas le fichier.')
console.log('Pour mettre à jour le répertoire : édite knowledge_repertoire.md,')
console.log('ajoute/retire des lignes, puis relance `npm run knowledge:check`.\n')

if (warnings.length > 0) {
  line('Avertissements')
  console.log('AVERTISSEMENTS')
  for (const warning of warnings) console.log(` ⚠ ${warning}`)
  console.log('')
}

if (problems.length > 0) {
  console.log('PROBLÈMES BLOQUANTS')
  for (const problem of problems) console.log(` ✗ ${problem}`)
  console.log('')
  process.exit(1)
}

console.log('✓ Répertoire conforme aux contrôles de base.\n')
