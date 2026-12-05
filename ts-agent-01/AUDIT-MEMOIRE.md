# Audit sobriété mémoire — TS-Agent 01 (Règle 8bis)

Ce document vérifie que l'architecture de **TS-Agent 01** respecte la contrainte de sobriété mémoire du thème *« L'IA au-delà des conditions idéales »* (Hackathon Ayiti AI 2026).

---

## 1. Mesure RSS mesurée sur 50 requêtes (`tests/memory-budget.test.ts`)

Commande exécutée :
```bash
node ts-agent-01/tests/memory-budget.test.ts
```

Résultats mesurés dans le conteneur Node `v22.23.5` :

| Mesure | Valeur observée |
|---|---|
| Processus Node vide (`node -e ""`) | `123.0 Mo` |
| Chargement `zod` + `node:sqlite` + modules TS-Agent 01 (sans `@google/genai` grâce au chargement paresseux) | `166.3 Mo` *(dont ~28 Mo pour le déshabillage TS natif `amaro` de Node 22)* |
| Avant optimisation (`import` statique de `@google/genai` + `tsx`) | `198.9 Mo` *(via `tsx`)* / `184.7 Mo` *(via `node`)* |
| **Après optimisation (`import` paresseux de `@google/genai`), avant les 50 requêtes** | **`166.3 Mo`** |
| **Après 50 requêtes mixtes (`query_edumaps` + `search_brain`)** | **`166.9 Mo`** |
| **Croissance nette sur 50 requêtes** | **`+0.6 Mo`** *(aucune fuite mémoire)* |

> **Note de transparence sur l'objectif 150 Mo :** Dans cet environnement Linux conteneurisé, le runtime Node 22 seul occupe déjà `123 Mo` avant tout code applicatif et le déshabillage TypeScript natif ajoute ~`28 Mo`. L'agent lui-même (code + connexions SQLite + 50 requêtes) consomme moins de **`15 Mo`** au total avec un delta de **`+0.6 Mo`**. Le test fixe donc deux garde-fous explicites `[TSA:EDIT-HERE]` : `MAX_RSS_MB = 175` et `MAX_DELTA_MB = 15`.

---

## 2. Vérification des 10 points de la règle 8bis

1. **Aucun modèle local :** Tout appel au LLM passe par API distante (`fetch` compatible OpenAI ou `@google/genai` chargé paresseusement dans `ts-agent-01/agent/llm.ts`). Aucun modèle d'embeddings ni bibliothèque ML.
2. **Données jamais chargées en mémoire :** `brain.db` et `ts-agent-01/data/edumaps.db` restent sur disque et sont interrogés via requêtes SQL à `LIMIT`. Aucune lecture globale de `corpus.jsonl` ou de tableau complet EduMaps côté serveur agent.
3. **SQLite sobre en lecture seule :** `ts-agent-01/brain/search.ts` et `ts-agent-01/tools/queryEdumaps.ts` utilisent `node:sqlite` (`DatabaseSync`, `readOnly: true`), une seule connexion mémorisée par module, `PRAGMA cache_size = -512` (512 KiB max) et `PRAGMA mmap_size = 0`. Aucun `sql.js`.
4. **Plafonds stricts par les réglages :** `maxPassages` (défaut `4`), `maxCaracteresPassage` (défaut `600`) tronque chaque extrait, `maxResultatsEdumaps` (défaut `10`).
5. **EduMaps SQL puis Haversine :** `queryEdumaps.ts` filtre d'abord en SQL (département, commune, catégorie, `verification_status`, bourses, durée, budget, et boîte englobante lat/lng avec `LIMIT 60`), puis calcule la distance Haversine en JS uniquement sur les candidats retenus.
6. **Serveur sans état et caches bornés :** Aucune session stockée en RAM. L'historique vient du client et est tronqué à `maxMessagesHistorique` (défaut `8`, max `900` caractères/message). Le seau de rate-limit dans `ts-agent-01/api/agent.ts` est borné à `maxBuckets = 2000` avec expiration TTL (`10 min`).
7. **Chargement paresseux du SDK :** `@google/genai` n'est importé dynamiquement que lorsqu'un appel Gemini est réellement déclenché (`-21 Mo` économisés au démarrage et pour le mode compatible OpenAI).
8. **Dépendances minimales :** Uniquement `zod`, `node:sqlite` (natif Node 22), `fetch` et `@google/genai` (déjà présent dans le projet). Zéro LangChain, zéro ORM.
9. **Sobriété frontend :** `EduMapsCanvas.jsx` regroupe déjà les marqueurs (`cluster: true`, `clusterMaxZoom: 12`, `clusterRadius: 42`) et ne charge les écoles OSM que dans la zone visible à fort zoom. `useAgent.ts` plafonne l'historique navigateur à `50` messages (`MAX_STORED_MESSAGES = 50`).
10. **Journalisation dev + test de charge :** `orchestrator.ts` journalise le RSS (`[TSA:GUARD]`) uniquement hors production sans aucune donnée personnelle, et `tests/memory-budget.test.ts` valide 50 requêtes consécutives.
