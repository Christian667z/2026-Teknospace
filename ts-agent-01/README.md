# TS-Agent 01 — Guide d'architecture et index des étiquettes

**TS-Agent 01** est l'agent IA unique d'Edupath AI (TeknoSpace). Il s'appuie sur deux sources de vérité sur disque (**TS-o1** `brain.db` et **EduMaps** `edumaps.db`), applique strictement les réglages utilisateur et respecte un budget mémoire sobre (*Hackathon Ayiti AI 2026*).

---

## 1. Arbre des fichiers

```text
api/
  agent.js                     passerelle serverless Vercel/Node vers ts-agent-01/api/agent.ts
ts-agent-01/
  README.md                    ce guide + index des étiquettes [TSA:*]
  ETAT-DES-LIEUX.md            audit technique initial du dépôt (Étape 0)
  AUDIT-MEMOIRE.md             audit sobriété mémoire (Règle 8bis) + mesures RSS
  config/
    settings.defaults.ts       objet DEFAULT_SETTINGS avec toutes les valeurs par défaut
    settings.schema.ts         validation Zod stricte + resolveSettings()
  brain/
    search.ts                  recherche SQLite FTS5 TS-o1 (AND puis OR, score minimum)
  data/
    build-edumaps-db.mjs       générateur de ts-agent-01/data/edumaps.db depuis src/data/edumaps/
    edumaps.db                 base SQLite sur disque des 54 établissements et 42 villes
  tools/
    searchBrain.ts             outil search_brain (cours, Bac, concours)
    queryEdumaps.ts            outil query_edumaps (filtres SQL + Haversine)
    uiAction.ts                outil ui_action (actions interface validées)
    profileUpdate.ts           outil propose_profile_update (mise à jour profil gardée)
  actions/
    actionSchema.ts            liste blanche des 8 actions d'interface (union discriminée Zod)
  agent/
    prompt.ts                  construction dynamique du prompt système à partir des réglages
    llm.ts                     client LLM sobre (compatible OpenAI fetch ou @google/genai paresseux)
    orchestrator.ts            boucle d'outils (4 tours max), collecte des sources, garde-fous
    localFallback.ts           mode de secours déterministe sur EduMaps + TS-o1 sans LLM distant
  api/
    agent.ts                   endpoint HTTP POST /api/agent + rate-limit borné + Zod
  tests/
    settings.test.ts           vérifie défauts, surcharges et rejets hors limites
    brain-search.test.ts       vérifie recherche FTS5 AND/OR et normalisation des chemins
    scenarios.test.ts          5 scénarios complets (orientation, tuteur, refus, injection)
    memory-budget.test.ts      benchmark 50 requêtes + contrôle RSS (< 175 Mo, delta < 15 Mo)
src/
  agent-client/
    useAgent.ts                hook React : historique borné (50 msg), réglages et POST /api/agent
    ActionDispatcher.ts        validation liste blanche côté client et exécution sur carte/profil/ressources
    SettingsPanel.tsx          panneau « Réglages de l'agent » complet et réinitialisable
    WhyPanel.tsx               panneau « Pourquoi cette réponse ? » (outils, réglages, sources, refus)
  components/chat/
    ChatPanel.jsx              interface chat unifiée (page /chat et widget flottant)
```

---

## 2. Étiquettes recherchables (`Ctrl+Shift+F` ou `grep`)

| Étiquette | Rôle | Commande de recherche |
|---|---|---|
| `[TSA:FICHIER]` | En-tête explicatif de chaque fichier | `grep -rn "TSA:FICHIER" ts-agent-01 src/agent-client` |
| `[TSA:SETTINGS]` | Définition, validation ou lecture d'un réglage | `grep -rn "TSA:SETTINGS" ts-agent-01 src/agent-client` |
| `[TSA:PROMPT]` | Instructions système envoyées au modèle | `grep -rn "TSA:PROMPT" ts-agent-01 src/agent-client` |
| `[TSA:TOOL]` | Définition ou exécution d'un outil | `grep -rn "TSA:TOOL" ts-agent-01 src/agent-client` |
| `[TSA:ACTION]` | Liste blanche ou exécution d'une action UI | `grep -rn "TSA:ACTION" ts-agent-01 src/agent-client` |
| `[TSA:GUARD]` | Garde-fou sécurité, refus, anti-injection, limites | `grep -rn "TSA:GUARD" ts-agent-01 src/agent-client` |
| `[TSA:DATA]` | Accès SQLite disque (`brain.db`, `edumaps.db`) | `grep -rn "TSA:DATA" ts-agent-01 src/agent-client` |
| `[TSA:UI]` | Composants visibles par l'élève | `grep -rn "TSA:UI" ts-agent-01 src/agent-client src/components/chat/ChatPanel.jsx` |
| `[TSA:EDIT-HERE]` | Constantes et seuils faits pour être ajustés | `grep -rn "TSA:EDIT-HERE" ts-agent-01 src/agent-client` |

---

## 3. Guide « Je veux modifier... → fichier + étiquette »

| Ce que je veux modifier | Fichier à ouvrir | Étiquette à chercher |
|---|---|---|
| Changer une valeur par défaut (langue, mode tuteur, budget, distance, modèle) | `ts-agent-01/config/settings.defaults.ts` | `[TSA:EDIT-HERE]` / `[TSA:SETTINGS]` |
| Modifier les bornes min/max d'un réglage | `ts-agent-01/config/settings.schema.ts` | `[TSA:EDIT-HERE]` |
| Changer le chemin de `brain.db`, les mots vides ou le score FTS5 | `ts-agent-01/brain/search.ts` | `[TSA:EDIT-HERE]` / `[TSA:DATA]` |
| Mettre à jour `edumaps.db` après modification des établissements | `ts-agent-01/data/build-edumaps-db.mjs` | `[TSA:FICHIER]` |
| Ajouter un synonyme métier ou ajuster le filtre EduMaps / Haversine | `ts-agent-01/tools/queryEdumaps.ts` | `[TSA:EDIT-HERE]` / `[TSA:TOOL]` |
| Changer le ton, les règles d'indices du mode tuteur ou l'anti-injection | `ts-agent-01/agent/prompt.ts` | `[TSA:PROMPT]` / `[TSA:GUARD]` |
| Changer de fournisseur LLM (`LLM_API_KEY` vs `GEMINI_API_KEY`) ou le timeout | `ts-agent-01/agent/llm.ts` | `[TSA:EDIT-HERE]` |
| Changer le nombre max de tours d'outils (4) ou le refus sans source | `ts-agent-01/agent/orchestrator.ts` | `[TSA:EDIT-HERE]` / `[TSA:GUARD]` |
| Ajuster le mode de secours local sans modèle LLM distant | `ts-agent-01/agent/localFallback.ts` | `[TSA:EDIT-HERE]` / `[TSA:GUARD]` |
| Autoriser une route interne ou modifier le schéma d'une action UI | `ts-agent-01/actions/actionSchema.ts` | `[TSA:ACTION]` / `[TSA:EDIT-HERE]` |
| Ajuster le rate-limit ou la taille max des requêtes `POST /api/agent` | `ts-agent-01/api/agent.ts` | `[TSA:EDIT-HERE]` / `[TSA:GUARD]` |
| Modifier le panneau « Réglages de l'agent » ou « Pourquoi cette réponse ? » | `src/agent-client/SettingsPanel.tsx` / `WhyPanel.tsx` | `[TSA:UI]` |
| Ajuster le plafond de messages locaux (50) ou l'endpoint API frontend | `src/agent-client/useAgent.ts` | `[TSA:EDIT-HERE]` |
| Ajuster le budget mémoire RSS du test de charge (50 requêtes) | `ts-agent-01/tests/memory-budget.test.ts` | `[TSA:EDIT-HERE]` |

---

## 4. Commandes de test et maintenance

```bash
# 1. Régénérer la base SQLite EduMaps sur disque
node ts-agent-01/data/build-edumaps-db.mjs

# 2. Lancer tous les tests TS-Agent 01
npx tsx ts-agent-01/tests/settings.test.ts
npx tsx ts-agent-01/tests/brain-search.test.ts
npx tsx ts-agent-01/tests/scenarios.test.ts
node ts-agent-01/tests/memory-budget.test.ts

# 3. Vérifier le typage TypeScript, le lint et la compilation Vite
npx tsc --noEmit
npm run lint
npm run build
```
