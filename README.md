# home-board

Tableau de bord personnel de liens, auto-hébergé.  
Organisez vos favoris par pages et catégories, avec glisser-déposer, recherche globale et thème clair / sombre.

---

## Fonctionnalités

- **Pages** — onglets pour séparer les univers (perso, dev, médias…)
- **Catégories** — regroupez les liens par thème dans chaque page
- **Cartes de lien** — titre, description, URL, icône personnalisée
- **Glisser-déposer** — réordonnez cartes, catégories et onglets ; déposez une carte ou une catégorie sur un autre onglet pour la déplacer de page
- **Mode édition / verrouillé** — en mode verrouillé les liens sont cliquables, aucun contrôle d'édition n'est visible
- **Recherche globale** — filtre les liens sur toutes les pages simultanément
- **Thème** — clair / sombre, couleur d'accent, style de carte (verre / solide)
- **Arrière-plan** — dégradé prédéfini, couleur unie ou image uploadée
- **Logo** — favicon et logo applicatif personnalisés
- **URL avec ancres** — chaque page a une ancre lisible (`#dev`, `#media`…) ; bouton Précédent navigable

---

## Stack

| Couche | Technologie |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Backend | Express 5, TypeScript |
| Base de données | SQLite via better-sqlite3 |
| Glisser-déposer | Pointer Events API (pas de lib externe) |

---

## Démarrage rapide (développement)

### Prérequis

- Node.js ≥ 20
- npm ≥ 10

### Installation

```bash
# À la racine du dépôt
npm install
npm install --prefix server
npm install --prefix client
```

### Configuration

```bash
cp .env.example server/.env
# Éditez server/.env si besoin (les valeurs par défaut fonctionnent pour le développement)
```

### Lancer serveur + client en parallèle

```bash
npm run dev
```

Le client Vite démarre sur **http://localhost:5173**, le serveur Express sur **http://localhost:3000** (valeurs du `.env`).  
Les deux ports se configurent dans le `.env` à la racine : `CLIENT_PORT` (client) et `PORT` (serveur). Le proxy Vite redirige `/api` et `/uploads` vers le port du serveur — aucune configuration CORS requise.

### Commandes disponibles

| Commande | Description |
|---|---|
| `npm run dev` | Serveur + client en parallèle (couleurs dans le terminal) |
| `npm run build` | Build client (Vite) puis serveur (tsc) |
| `npm start` | Démarre le serveur compilé (production) |
| `npm test` | Tests serveur (Vitest) |

---

## Variables d'environnement

Fichier : `server/.env` (copier depuis `.env.example`)

| Variable | Défaut | Description |
|---|---|---|
| `PORT` | `3000` | Port d'écoute du serveur |
| `DATABASE_PATH` | `./data/database.sqlite` | Chemin de la base SQLite |
| `MIGRATIONS_PATH` | `./migrations/` | Dossier des migrations SQL |
| `UPLOADS_PATH` | `./data` | Stockage des fichiers uploadés |
| `CLIENT_DIST_PATH` | *(vide)* | Build React à servir en statique (production) |
| `LOG_LEVEL` | `info` | Verbosité : `error` \| `warn` \| `info` \| `debug` |

En développement, `CLIENT_DIST_PATH` est laissé vide — Vite sert le client séparément.  
En production, il pointe vers le build React (valeur fixée dans le Dockerfile).

---

## Docker

### Build & run

```bash
docker build -t home-board .
docker run -p 3000:3000 -v $(pwd)/data:/app/server/data home-board
```

### Docker Compose

```bash
docker compose up -d
```

Le fichier `docker-compose.yml` publie l'application sur `CLIENT_PORT`
(`3000` par défaut) et monte `./server/data` pour la persistance. Le serveur
Express écoute sur le port `3000` à l'intérieur du conteneur et sert également
le client React.
Au démarrage, le conteneur ajuste les droits du volume de données puis lance
l'application avec l'utilisateur non privilégié `node`. SQLite peut ainsi
créer ses fichiers temporaires et son journal même lorsque le dossier monté a
été créé par `root`.

### Build multi-étapes (Alpine)

1. **client-builder** — build Vite → `dist/`
2. **server-builder** — compile TypeScript + `npm prune --omit=dev` (conserve les binaires natifs compilés pour musl/Alpine)
3. **Image finale** — copie uniquement les artefacts compilés, sans outils de build

---

## Unraid

Un template XML est fourni : `home-board.xml`.

1. Construire et pousser l'image :
   ```bash
   docker build -t lbeaufils/home-board:latest .
   docker push lbeaufils/home-board:latest
   ```
2. Sur Unraid → **Docker** → **Add Container** → importer `home-board.xml`
3. Ajuster le port hôte si le `3000` est déjà utilisé
4. Le chemin de données est pré-rempli à `/mnt/user/appdata/home-board`

---

## Structure du projet

```
home-board/
├── client/                  # Frontend React + Vite
│   └── src/
│       ├── App.tsx          # Composant racine, état global
│       ├── components.tsx   # Topbar, Tabs, CategorySection, modales…
│       ├── dnd.tsx          # Moteur glisser-déposer (Pointer Events)
│       ├── api.ts           # Client HTTP vers l'API
│       ├── types.ts         # Types partagés
│       └── styles.css       # Feuille de style unique
├── server/
│   ├── src/
│   │   ├── server.ts        # Point d'entrée Express
│   │   ├── app.ts           # Application Express (routes, middleware)
│   │   └── …                # Contrôleurs, validation, config
│   ├── migrations/          # Migrations SQL (appliquées au démarrage)
│   └── data/                # Base SQLite + fichiers uploadés (ignoré par git)
├── Dockerfile               # Build multi-étapes Alpine
├── docker-compose.yml
├── home-board.xml           # Template Unraid
└── .env.example
```

---

## Modèle de données

```
pages        (id, name, position)
  └── categories  (id, page_id, name, position)
        └── links (id, category_id, title, description, url, icon, position)
settings     (id unique, thème, fond, logo…)
```

Les migrations SQL dans `server/migrations/` sont appliquées automatiquement au démarrage du serveur.

---

## Tests

```bash
npm test              # Vitest, exécution unique
npm run test:watch    # Mode watch
```

Les tests couvrent les routes API du serveur (supertest) et la validation des entrées.
