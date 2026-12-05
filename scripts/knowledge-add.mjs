/* ==========================================================================
   scripts/knowledge-add.mjs — ajoute UNE ressource au répertoire.
   --------------------------------------------------------------------------
   Le répertoire reste un fichier Markdown lisible : ce script insère une ligne
   au bon endroit, sans toucher au reste du fichier ni au code.

   Exemple :
     npm run knowledge:add -- --section "Bourses et financement" \
       --titre "Nom de l’organisme" --url "https://exemple.org/" \
       --description "Ce que propose l’organisme, en une phrase."

   Options :
     --section       titre exact d’une section « ## … » (obligatoire)
     --titre         texte du lien (obligatoire)
     --url           adresse http(s) (obligatoire, jamais inventée)
     --description   phrase courte (obligatoire)
     --file          autre fichier (utile pour tester)
     --dry-run       affiche le résultat sans écrire
   MODIFIER ICI : aucune règle métier à changer, sauf le format des lignes.
   ========================================================================== */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function readArgs(argv) {
  const args = {}
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i]
    if (!item.startsWith('--')) continue
    const key = item.slice(2)
    if (key === 'dry-run') {
      args['dry-run'] = true
      continue
    }
    const value = argv[i + 1]
    if (value && !value.startsWith('--')) {
      args[key] = value
      i += 1
    }
  }
  return args
}

const args = readArgs(process.argv.slice(2))
const missing = ['section', 'titre', 'url', 'description'].filter((key) => !args[key])
if (missing.length > 0) {
  console.error(`✗ Argument(s) manquant(s) : ${missing.map((key) => `--${key}`).join(', ')}`)
  console.error('  Exemple : npm run knowledge:add -- --section "Bourses et financement" --titre "Organisme" --url "https://exemple.org/" --description "Une phrase."')
  process.exit(1)
}

if (!/^https?:\/\/[^\s)]+$/i.test(args.url)) {
  console.error('✗ L’URL doit commencer par http:// ou https:// et ne contenir aucun espace.')
  process.exit(1)
}

const file = args.file
  ? isAbsolute(args.file) ? args.file : join(ROOT, args.file)
  : join(ROOT, 'knowledge_repertoire.md')

if (!existsSync(file)) {
  console.error(`✗ Fichier introuvable : ${file}`)
  process.exit(1)
}

const content = readFileSync(file, 'utf8')
const lineBreak = content.includes('\r\n') ? '\r\n' : '\n'
const lines = content.split(/\r?\n/)

/* Repère la section demandée : « ## Titre » (insensible à la casse). */
const wanted = args.section.trim().toLowerCase()
const start = lines.findIndex((line) => line.startsWith('## ') && line.slice(3).trim().toLowerCase() === wanted)
if (start === -1) {
  console.error(`✗ Section « ${args.section} » introuvable. Sections disponibles :`)
  for (const line of lines) if (line.startsWith('## ')) console.error(`   - ${line.slice(3).trim()}`)
  process.exit(1)
}

/* Fin de section = prochain « ## » (une sous-section « ### » reste dedans). */
let end = lines.length
for (let i = start + 1; i < lines.length; i += 1) {
  if (lines[i].startsWith('## ')) {
    end = i
    break
  }
}

if (lines.join('\n').includes(`](${args.url})`)) {
  console.error(`✗ Ce lien existe déjà dans le répertoire : ${args.url}`)
  process.exit(1)
}

/* On insère après le dernier contenu non vide de la section. */
let insertAt = end
while (insertAt > start + 1 && lines[insertAt - 1].trim() === '') insertAt -= 1

const entry = `- [${args.titre.trim()}](${args.url.trim()}) : ${args.description.trim()}`
const before = lines.slice(0, insertAt)
const after = lines.slice(insertAt)
while (after.length > 0 && after[0].trim() === '') after.shift()
const next = [...before, '', entry, '', ...after]

console.log(`Section    : ${args.section}`)
console.log(`Ligne      : ${entry}`)
console.log(`Fichier    : ${file}`)

if (args['dry-run']) {
  console.log('(dry-run : aucune écriture)')
  process.exit(0)
}

writeFileSync(file, next.join(lineBreak), 'utf8')
console.log('\n✓ Ressource ajoutée. Pense à relancer : npm run knowledge:check')
console.log('  N’oublie pas de mettre à jour la date de vérification si nécessaire.')
