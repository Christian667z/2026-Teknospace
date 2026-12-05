# État des lieux du dépôt — TS-Agent 01

Ce document répond aux 6 questions de l'**Étape 0** à partir de l'inspection directe des fichiers du dépôt (aucun code applicatif ajouté).

---

## 1. Quelle pile technique est utilisée (frontend, backend, hébergement) ?

- **Langage actuel du projet** : JavaScript / JSX (`"type": "module"` dans `package.json`). Il n'y a **pas encore** de `tsconfig.json` ni de dépendance `typescript`, `zod` ou de pilote SQLite (`better-sqlite3`) dans `package.json`.
- **Frontend** :
  - **React 18.3.1** + **React Router DOM 6.28.1** (`src/main.jsx`, `src/App.jsx`), **Vite 6.0.5** (`vite.config.js`), **Tailwind CSS 3.4.17** (`tailwind.config.js`, `src/styles/*.css`), **Lucide React** (icônes), **Headless UI**, **Recharts**, **MapLibre GL 6.21.0** (`maplibre-gl`).
  - **PWA / Hors ligne** : `public/manifest.webmanifest`, `public/sw.js` (enregistré en production dans `src/main.jsx`).
  - **Multilingue** : `src/i18n/{fr,ht,en,es}.js`.
- **Backend** :
  - Fonctions serverless Node.js dans `api/` (`api/chat.js`, `api/health.js`, `api/filieres.js`, `api/resources.js`, `api/resources/[id].js`, `api/resources/categories.js`, `api/team.js`, `api/auth/*.js`, `api/admin/[action].js`) + modules partagés dans `server/` (`server/db.js`, `server/auth.js`, `server/content.js`, `server/http.js`, `server/config.js`, `server/audit.js`).
  - **En local (port 3000)** : `vite.config.js` contient `apiMiddlewarePlugin()` qui mappe directement les routes `/api/*` vers les fichiers `api/*.js` en `vite dev` et `vite preview`. (Remarque : `api/agent` n'y est pas encore mappé, il faudra l'y ajouter le moment venu.)
- **Bases de données & Authentification existantes** :
  - **Neon PostgreSQL** (`@neondatabase/serverless` dans `server/db.js`, schéma `server/schema.sql` : tables `users`, `content`, `team_members`, `audit_log`). Quand `DATABASE_URL` est absent, `api/health.js` renvoie `ok: false` et le frontend bascule automatiquement sur `src/lib/demoApi.js` (`localStorage` + JSON embarqués).
  - **Firebase Auth & Firestore** (`firebase 13.4.0`, `src/lib/firebase.js`, `firebase-applet-config.json`, `firestore.rules`, `firebase-blueprint.json`) : utilisé pour la connexion élève (Google / e-mail) et la synchronisation des profils (`users/{uid}`, `users/{uid}/private/info`, `users/{uid}/preferences/journey`).
- **Hébergement** :
  - Configuré pour **Vercel** (`vercel.json` : build `npm run build` → `dist`, rewrites SPA, configuration spécifique pour `api/chat.js` avec `includeFiles: "{system_prompt.md,knowledge_repertoire.md}"` et `maxDuration: 30`).
  - Exécutable aussi en conteneur Node.js 22 via `npm run dev` sur `0.0.0.0:3000`.

---

## 2. Où sont les pages : chat, profil, EduMaps (carte), ressources ?

Toutes les routes sont déclarées dans `src/App.jsx` :

- **Chat** :
  - Page studio IA : `src/pages/Chat.jsx` (route `/chat`)
  - Widget flottant présent sur les autres pages : `src/components/ChatWidget.jsx`
  - Composant cœur partagé : `src/components/chat/ChatPanel.jsx` (avec `src/components/chat/MarkdownLite.jsx`)
  - Page mode classique (héritée) : `src/pages/Assistant.jsx` (route `/assistant`)
- **Profil** :
  - Profil & paramètres : `src/pages/Profile.jsx` (route `/profil`)
  - Parcours & objectifs élève : `src/pages/MyPath.jsx` (route `/mon-parcours`)
  - Onboarding initial : `src/pages/Onboarding.jsx` (route `/bienvenue`)
- **EduMaps (carte)** :
  - Page principale : `src/pages/EduMaps.jsx` (routes `/edumaps` et `/carte`)
  - Composants carte : `src/components/edumaps/{EduMapsCanvas,EduMapsSearch,EduMapsSidebar,EstablishmentSheet,CompareModal,NavigationHud}.jsx`
  - Utilitaires carte : `src/lib/edumaps/{geocoding,mapStyle,routing,storage}.js`
- **Ressources** :
  - Catalogue ressources : `src/pages/Resources.jsx` (route `/ressources`)
  - Fiche détaillée d'une ressource : `src/pages/ResourceDetail.jsx` (route `/ressources/:id`)
  - Données source de démo : `src/data/demo/resources.json` (et `src/data/demo/filieres.json`)

---

## 3. Où est la base EduMaps et quel est son schéma exact (tables, colonnes, types, coordonnées) ? Donne 3 exemples de lignes réelles.

### Emplacement et format réel
**EduMaps n'est pas dans une base SQL.** Dans le dépôt actuel, la base EduMaps est un module JavaScript statique côté frontend :
- `src/data/edumaps/establishments.js` — exporte `EDUMAPS_ESTABLISHMENTS` (**54 établissements** réels d'Haïti répartis sur les 10 départements).
- `src/data/edumaps/categories.js` — exporte `EDUMAPS_CATEGORIES` (10 catégories : `prescolaire_fondamental`, `secondaire`, `lycees`, `universites`, `professionnel`, `semi_professionnel`, `langues`, `informatique`, `technique`, `specialise`) et `VERIFICATION_STATUS` (`confirmed`, `partial`, `to_verify`).
- `src/data/edumaps/departments.js` — exporte `HAITI_DEPARTMENTS` (10 départements avec polygones GeoJSON) et `HAITI_CITIES` (42 communes/villes avec `coordinates: [lng, lat]`).
- Découverte dynamique complémentaire : `src/lib/edumaps/geocoding.js` (`fetchOsmSchoolsInBounds`) interroge l'API publique OpenStreetMap Overpass à la demande (fiches marquées `to_verify`).

### Schéma exact d'un objet dans `EDUMAPS_ESTABLISHMENTS`

| Champ | Type réel | Obligatoire / Remarque |
|---|---|---|
| `id` | `string` | Oui (ex. `'edu-ueh-rectorat'`) |
| `resourceId` | `string` (optionnel) | Absent sur certaines fiches (lien vers `resources.json`, ex. `'res-003'`) |
| `name` | `string` | Oui — nom complet |
| `shortName` | `string` | Oui — sigle / nom court |
| `category` | `string` | Oui — catégorie principale (1 des 10 IDs de `EDUMAPS_CATEGORIES`) |
| `categories` | `string[]` | Oui — liste des catégories associées |
| `department` | `string` | Oui — ex. `'Ouest'`, `'Nord'`, `"Grand'Anse"` |
| `commune` | `string` | Oui — ex. `'Port-au-Prince'`, `'Pétion-Ville'` |
| `neighborhood` | `string` | Oui — quartier ou ville |
| `address` | `string` | Oui — adresse textuelle |
| `coordinates` | `[number, number]` | **Ordre `[longitude, latitude]`** (ex. `[-72.3335, 18.5392]`) |
| `coordPrecision` | `'campus' \| 'quartier' \| 'commune'` | Oui — précision du point GPS |
| `verificationStatus` | `'confirmed' \| 'partial' \| 'to_verify'` | Oui |
| `verificationSource` | `string` | Oui |
| `verifiedAt` | `string` (`YYYY-MM-DD`) | Oui |
| `recognitionLevel` | `string` | Oui |
| `referenceBody` | `string` | Oui (ex. `'MENFP'`, `'INFP'`, `'UEH / MSPP'`) |
| `website` | `string \| null` | Peut être `null` |
| `phone` | `string \| null` | Actuellement `null` sur les fiches |
| `programs` | `string[]` | Liste de formations/programmes en texte libre |
| `admissionConditions` | `string` | Texte libre |
| `duration` | `string` | **Texte libre** (ex. `'3 à 4 ans'`), **pas de colonne numérique `dureeMois`** |
| `tuition` | `string \| null` | **Texte libre ou `null`** (ex. `'2 500 HTG...'`), **pas de colonne numérique `budget`** |
| `summary` | `string` | Résumé descriptif |
| `logoBg` | `string` | Couleur hexadécimale d'affichage (ex. `'#21165F'`) |

> ⚠️ **Point d'attention important** : il n'existe **aucun champ numérique** pour `budget`, `dureeMaxMois` ou `bourses` dans `EDUMAPS_ESTABLISHMENTS` (`tuition` et `duration` sont des chaînes descriptives ou `null`). Les informations de bourses sont principalement dans `src/data/demo/resources.json` et `knowledge_repertoire.md`.

### 3 exemples de lignes réelles (extraits exacts de `src/data/edumaps/establishments.js`)

1. **Université publique (`edu-ueh-rectorat`)** :
```json
{
  "id": "edu-ueh-rectorat",
  "resourceId": "res-003",
  "name": "Université d’État d’Haïti (UEH) — Rectorat & Port-au-Prince",
  "shortName": "UEH",
  "category": "universites",
  "categories": ["universites", "specialise"],
  "department": "Ouest",
  "commune": "Port-au-Prince",
  "neighborhood": "Centre-ville / Rue Rivière",
  "address": "21, Rue Rivière, Port-au-Prince",
  "coordinates": [-72.3335, 18.5392],
  "coordPrecision": "quartier",
  "verificationStatus": "confirmed",
  "verificationSource": "UEH / Répertoire TeknoSpace",
  "verifiedAt": "2026-11-08",
  "recognitionLevel": "Université publique d’État",
  "referenceBody": "MENFP / UEH",
  "website": "https://ueh.edu.ht/ueh/programmes?cycle=C1",
  "phone": null,
  "programs": [
    "Sciences, Génie & Architecture (FDS)",
    "Médecine & Pharmacie (FMP)",
    "Droit & Sciences économiques (FDSE)",
    "Sciences humaines, Agronomie, Ethnologie, Linguistique"
  ],
  "admissionConditions": "Certificat de fin d’études secondaires (ou fiche NS4 sous réserve), inscription au concours d’entrée distinct par faculté.",
  "duration": "3 à 6 ans selon la faculté (Licence, Doctorat en médecine)",
  "tuition": "Université publique — frais d’inscription et de concours publiés annuellement par entité (à confirmer).",
  "summary": "Principale université publique d’Haïti regroupant plusieurs facultés et écoles supérieures à Port-au-Prince et en régions.",
  "logoBg": "#21165F"
}
```

2. **Établissement informatique (`edu-esih`)** :
```json
{
  "id": "edu-esih",
  "resourceId": "res-007",
  "name": "ESIH — École supérieure d’infotronique d’Haïti",
  "shortName": "ESIH",
  "category": "informatique",
  "categories": ["informatique", "universites"],
  "department": "Ouest",
  "commune": "Port-au-Prince",
  "neighborhood": "Pétion-Ville / Bourdon",
  "address": "29, Rue 2, Pétion-Ville / Port-au-Prince (vérifier le campus actif)",
  "coordinates": [-72.3095, 18.5318],
  "coordPrecision": "quartier",
  "verificationStatus": "confirmed",
  "verificationSource": "Site officiel ESIH / Répertoire TeknoSpace",
  "verifiedAt": "2026-11-08",
  "recognitionLevel": "Établissement supérieur spécialisé",
  "referenceBody": "MENFP (à confirmer par programme)",
  "website": "https://www.esih.edu/",
  "phone": null,
  "programs": ["Sciences informatiques", "Systèmes & Réseaux", "Gestion & Entrepreneuriat", "Multimédia"],
  "admissionConditions": "Baccalauréat complet, étude de dossier et évaluation selon le cursus.",
  "duration": "3 à 4 ans (Licence) + cours en ligne d’algorithmique",
  "tuition": null,
  "summary": "Établissement reconnu pour ses cursus en informatique, infotronique, gestion et multimédia.",
  "logoBg": "#5141DF"
}
```

3. **Centre spécialisé diplomatie (`edu-cedi`)** :
```json
{
  "id": "edu-cedi",
  "resourceId": "res-017",
  "name": "CEDI — Centre d’études diplomatiques et internationales",
  "shortName": "CEDI",
  "category": "specialise",
  "categories": ["specialise", "universites"],
  "department": "Ouest",
  "commune": "Port-au-Prince",
  "neighborhood": "Port-au-Prince",
  "address": "Port-au-Prince, Ouest",
  "coordinates": [-72.3279, 18.5295],
  "coordPrecision": "commune",
  "verificationStatus": "confirmed",
  "verificationSource": "Site officiel CEDI / Répertoire TeknoSpace",
  "verifiedAt": "2026-11-08",
  "recognitionLevel": "Centre d’études supérieures spécialisées",
  "referenceBody": "MENFP (à confirmer par programme)",
  "website": "https://www.cedihaiti.edu.ht/",
  "phone": null,
  "programs": ["Diplomatie & Relations internationales", "Sciences politiques & Gouvernance publique", "Marketing & Relations publiques"],
  "admissionConditions": "Fin d’études secondaires et dossier selon calendrier du centre.",
  "duration": "3 à 4 ans (Diplôme / Licence)",
  "tuition": null,
  "summary": "Établissement spécialisé en diplomatie, gouvernance publique et relations internationales.",
  "logoBg": "#7C3AED"
}
```

---

## 4. Où est `brain.db` ? Peut-on le lire depuis le backend (Vercel serverless inclus) ?

- **Constat actuel** : `brain.db` **n'est pas encore présent** dans le dépôt (ni à la racine, ni dans `ts-agent-01/brain/`, ni ailleurs).
- **Données documentaires actuellement présentes** : `system_prompt.md` et `knowledge_repertoire.md` à la racine du projet (utilisés par `api/chat.js`), ainsi que `src/data/demo/filieres.json` et `src/data/demo/resources.json`.
- **Lecture depuis le backend & Vercel serverless** :
  - En **local / Node.js 22** : un fichier `brain.db` placé dans `ts-agent-01/brain/brain.db` peut être lu en lecture seule. (Note : `package.json` ne contient pas encore de pilote SQLite ; Node 22 propose `node:sqlite` en expérimental, ou un pilote npm comme `better-sqlite3`).
  - Sur **Vercel serverless** : il faut configurer `functions["api/agent.ts"].includeFiles` dans `vercel.json` pour embarquer `brain.db`, **mais** un fichier SQLite d'environ 19 Mo + un binaire natif (`better-sqlite3`) peut poser des contraintes de taille de bundle, de compatibilité binaire (`linux-x64`) ou de démarrage à froid. L'environnement actuel (Node.js 22-slim sans outils de compilation natifs `node-gyp`) doit aussi être vérifié avant d'ajouter tout paquet natif.

---

## 5. Existe-t-il déjà un appel IA, un chat ou un état global (profil) à réutiliser ?

Oui, tout existe déjà et peut être branché proprement sans réécrire le site :

- **Appel IA serveur existant** :
  - `api/chat.js` utilise le SDK officiel **`@google/genai`** (`^3.7.0`) avec `process.env.GEMINI_API_KEY`, le modèle par défaut `gemini-4-hydrogen` (configurable via `GEMINI_MODEL`), le streaming SSE (`stream: true`) ou JSON simple, un taux limite (`20` messages / `10` min / IP), un délai (`35 s`) et l'injection de `system_prompt.md` + `knowledge_repertoire.md`.
  - ⚠️ À noter : les instructions de TS-Agent 01 mentionnent « appel compatible OpenAI, fournisseur par variable d'env », alors que le projet actuel utilise `@google/genai` (Gemini) avec `GEMINI_API_KEY` déjà configurée côté serveur.
- **Clients & UI de chat existants** :
  - `src/lib/chatAgentClient.js` : gère `GET /api/chat` (config) et `POST /api/chat` en SSE avec repli hors ligne vers `src/lib/demoChat.js`.
  - `src/components/chat/ChatPanel.jsx` : interface complète (messages, streaming, bouton Arrêter, FR/Kreyòl, suggestions, historique `localStorage` borné à 40 messages, `MarkdownLite`), réutilisée par `src/pages/Chat.jsx` et `src/components/ChatWidget.jsx`.
  - `src/pages/Assistant.jsx` + `src/lib/chatClient.js` : mode classique secondaire.
- **État global & profil élève existant** :
  - `src/context/AppContext.jsx` (`useApp()`) expose :
    - `profile` (`firstName`, `level`, `region`, `department`, `commune`, `constraints`, `interests`, `goals`, `school`, `academicNotes`, `langue`, `onboardingComplete`)
    - `updateProfile(patch)` (synchronise avec `api.put('/auth/profile', ...)` et Firestore `syncUserProfileToFirestore` si authentifié)
    - `language` / `setLanguage` (`fr`, `ht`, `en`, `es`)
    - `catalogResources`, `myResources`, `savedResourceIds`, `comparedResourceIds`, `series`, `savedSeriesIds`, `comparedSeriesIds`, `addToast`, `themeMode`.

---

## 6. Liste les questions auxquelles tu n'as pas pu répondre (et points à confirmer avant l'Étape 1)

1. **Emplacement et présence de `brain.db`** : `brain.db` n'est pas dans le dépôt. Où vas-tu le déposer (`ts-agent-01/brain/brain.db` ?), et peux-tu confirmer son schéma exact (`documents`, `chunks`, `chunks_fts` — noms exacts des colonnes comme `path`, `title`, `content`, `verified_at`...) ?
2. **Fournisseur de modèle LLM souhaité pour TS-Agent 01 (`agent/llm.ts`)** : Le dépôt possède déjà `@google/genai` (`GEMINI_API_KEY` / `gemini-4-hydrogen`). Souhaites-tu conserver **Gemini (`GEMINI_API_KEY`)** ou utiliser un fournisseur **compatible OpenAI** (ex. DeepSeek / OpenAI via `fetch` avec `LLM_API_KEY` + `LLM_BASE_URL`), ou supporter les deux ?
3. **TypeScript vs JavaScript** : Le projet actuel est entièrement en `.js`/`.jsx` sans `tsconfig.json` ni `typescript` dans `package.json`, alors que l'architecture imposée de `ts-agent-01/` utilise `.ts`/`.tsx`. Souhaites-tu ajouter `typescript` (ou `@types/react` / `tsx`) pour compiler/exécuter `ts-agent-01/*.ts`, et confirmer l'ajout de `zod` ?
4. **Pilote SQLite pour `brain.db` (Étape 2 & 8bis)** : `better-sqlite3` est natif (nécessite des binaires compatibles `linux-x64` sans compilation locale). Souhaites-tu utiliser le module natif intégré de Node 22 (`node:sqlite`, sans dépendance npm) ou `better-sqlite3` ?
5. **Champs `budgetMax`, `boursesSeulement`, `dureeMaxMois` dans EduMaps** : `EDUMAPS_ESTABLISHMENTS` ne contient pas de colonnes numériques pour le budget, la durée en mois ou les bourses (`tuition` et `duration` sont des chaînes libres ou `null`). Comment dois-je filtrer quand l'élève active ces contraintes (ex. ne filtrer que par mots-clés/catégories, ou garder uniquement les fiches ayant l'information vérifiée plutôt que de deviner) ?
6. **Compatibilité `vite.config.js` / `vercel.json`** : Sur EduMaps, les 54 établissements sont actuellement en JS côté frontend (`src/data/edumaps/establishments.js`). Est-il acceptable que `queryEdumaps.ts` interroge une base SQLite/JSON sur disque (ou un module indexé sans tout charger inutilement) ou dois-je d'abord convertir `EDUMAPS_ESTABLISHMENTS` en table SQLite dédiée (ex. dans `ts-agent-01/data/edumaps.db`) pour respecter strictement la règle 8bis (« filtre d'abord en SQL, jamais toute la table en mémoire ») ?
