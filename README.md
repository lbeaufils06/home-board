<div align="center">

# 🧭 home-board

**Votre page d'accueil auto-hébergée — un tableau de bord de liens élégant, rapide et entièrement personnalisable.**

Organisez vos favoris par pages et catégories, glissez-déposez pour réordonner,
recherchez instantanément, et adaptez l'apparence à votre goût. Sans dépendance externe, sans télémétrie.

[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com)
[![SQLite](https://img.shields.io/badge/SQLite-better--sqlite3-003b57?logo=sqlite&logoColor=white)](https://github.com/WiseLibs/better-sqlite3)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ed?logo=docker&logoColor=white)](#-docker)

<img src="docs/screenshots/board-dark.png" alt="Aperçu de home-board en thème sombre" width="860">

</div>

---

## ✨ Fonctionnalités

- **📄 Pages** — des onglets pour séparer vos univers (perso, dev, médias, homelab…), chacun avec une ancre d'URL lisible (`#dev`, `#media`…).
- **🗂️ Catégories** — regroupez les liens par thème à l'intérieur de chaque page.
- **🔗 Cartes de lien** — titre, description, URL et icône. Le favicon est récupéré automatiquement, ou remplacez-le par une image locale ou distante, recadrée au centre et convertie en WebP 256 × 256.
- **🖐️ Glisser-déposer** — réordonnez cartes, catégories et onglets ; déposez une carte ou une catégorie sur un autre onglet pour la déplacer de page. Moteur maison basé sur les *Pointer Events*, sans librairie externe.
- **🔒 Mode édition / verrouillé** — verrouillé, les liens sont cliquables et aucun contrôle d'édition n'apparaît ; déverrouillé, tout devient modifiable.
- **🔍 Recherche globale** — filtre les liens de **toutes les pages** en même temps, par début de mot.
- **🎨 Apparence** — thème clair / sombre, large palette de couleurs principales, style de carte (verre dépoli / opaque), et un effet de survol « projecteur » sur desktop.
- **🖼️ Arrière-plan** — dégradés prédéfinis, ou votre propre image (avec réglage d'opacité par thème).
- **📐 Mise en page responsive** — largeur du conteneur, largeur minimale des cartes et nombre de colonnes configurables par taille d'écran (desktop / tablette / mobile).
- **🏷️ Personnalisation** — nom du tableau, logo applicatif et favicon, langue (🇫🇷 / 🇬🇧), fuseau horaire de l'horloge.
- **📥 Import / export** — importez vos favoris au format Netscape HTML (export navigateur), exportez les vôtres en un clic.
- **🔄 Synchronisation automatique** — le dashboard et les réglages sont actualisés lorsqu'ils sont modifiés depuis un autre onglet ou appareil.
- **🛡️ Modifications fiables** — le glisser-déposer est enregistré en une seule transaction. Si le tableau a changé entre-temps, les données récentes sont rechargées et un avertissement est affiché.

<div align="center">
<table>
<tr>
<td align="center"><img src="docs/screenshots/settings.png" alt="Panneau de réglages" width="380"><br><sub>Réglages en sections repliables</sub></td>
<td align="center"><img src="docs/screenshots/edit-mode.png" alt="Mode édition" width="380"><br><sub>Mode édition & glisser-déposer</sub></td>
</tr>
</table>
</div>

---

## 🧱 Stack technique

| Couche | Technologie |
|---|---|
| Frontend | React 19 · TypeScript · Vite 8 |
| Backend | Express 5 · TypeScript |
| Base de données | SQLite (`better-sqlite3`, synchrone) |
| Validation | Zod |
| Glisser-déposer | Pointer Events API (zéro dépendance) |
| Synchronisation | Snapshot versionné, révisions persistées et polling léger |
| Conteneur | Image Docker Alpine multi-étapes, healthcheck inclus |

---

## 🚀 Démarrage rapide

### Prérequis
- **Node.js ≥ 20** (LTS recommandée : 22)
- **npm ≥ 10**

### 1 · Installer

```bash
npm install                      # outils racine (concurrently)
npm install --prefix server      # dépendances backend
npm install --prefix client      # dépendances frontend
```

### 2 · Configurer

```bash
cp .env.example server/.env      # les valeurs par défaut conviennent au développement
```

### 3 · Lancer (serveur + client en parallèle)

```bash
npm run dev
```

| Service | URL |
|---|---|
| **Client (Vite)** | http://localhost:5173 |
| **API (Express)** | http://localhost:3000 |

> Le proxy Vite redirige automatiquement `/api` et `/uploads` vers le serveur — **aucune configuration CORS** nécessaire. Ouvrez simplement le client.

### Commandes npm

| Commande | Effet |
|---|---|
| `npm run dev` | Serveur + client en parallèle (logs colorés) |
| `npm run build` | Build du client (Vite) puis du serveur (tsc) |
| `npm start` | Démarre le serveur compilé (production) |
| `npm test` | Tests du serveur (Vitest + Supertest) |

---

## 🐳 Docker

### Option A — Docker Compose (recommandé)

```bash
docker compose up -d            # build + démarrage en arrière-plan
docker compose logs -f          # suivre les logs
docker compose down             # arrêter
```

Par défaut, l'application est publiée sur **http://localhost:3000** et la base
SQLite + les uploads sont persistés dans `./server/data`. Changez le port hôte
via la variable `CLIENT_PORT` :

```bash
CLIENT_PORT=8080 docker compose up -d   # → http://localhost:8080
```

### Option B — Docker simple

```bash
# Build de l'image
docker build -t home-board .

# Run avec volume de persistance
docker run -d \
  --name home-board \
  -p 3000:3000 \
  -v "$(pwd)/data:/app/server/data" \
  --restart unless-stopped \
  home-board
```

> En production, Express sert **à la fois l'API et le build React** sur le port `3000` du conteneur — un seul service, un seul port à exposer.

---

## ⚙️ Règles de démarrage & cycle de vie

À chaque lancement (dev, `npm start` ou conteneur), le serveur suit toujours le même ordre :

1. **Chargement de la configuration** — lecture du `.env` puis des valeurs par défaut du code ([`server/src/config/env.ts`](server/src/config/env.ts)).
2. **Migrations automatiques** — les fichiers `server/migrations/*.sql` sont appliqués dans l'ordre. Chaque migration n'est jouée **qu'une seule fois** (suivi dans une table `migrations`) : le schéma est donc toujours à jour, sans intervention manuelle.
3. **Initialisation des réglages** — la ligne de réglages (unique, `id = 1`) est créée avec ses valeurs par défaut si elle n'existe pas. Le tableau démarre **vide** : créez vos pages/catégories/liens, ou importez vos favoris.
4. **Écoute HTTP** — le serveur écoute sur `PORT`.
5. **Arrêt gracieux** — sur `SIGTERM` / `SIGINT` (ex. `docker stop`), le serveur cesse d'accepter des connexions puis ferme proprement la base SQLite avant de quitter.

**Spécifique au conteneur :** l'entrypoint ajuste d'abord les droits du volume de données (en root), puis lance l'application avec l'utilisateur non privilégié `node` (uid 1000). SQLite peut ainsi écrire son journal même si le dossier monté appartient à `root`. Une sonde **HEALTHCHECK** interroge `/api/health` toutes les 30 s.

> ⚠️ **Permissions du volume** — le dossier hôte monté sur `/app/server/data` doit être accessible en écriture par l'uid `1000`. Sur Unraid/NAS, ajustez le propriétaire si nécessaire.

---

## 🔧 Variables d'environnement

Fichier : `server/.env` (copié depuis `.env.example`).

| Variable | Défaut | Description |
|---|---|---|
| `PORT` | `3000` | Port d'écoute du serveur |
| `CLIENT_PORT` | `5173` | Port du serveur de dev Vite (dev uniquement) |
| `DATABASE_PATH` | `./data/database.sqlite` | Chemin de la base SQLite (relatif à `server/`) |
| `UPLOADS_PATH` | `./data` | Stockage des fichiers uploadés (logos, fonds) |
| `LOG_LEVEL` | `info` | Verbosité : `error` · `warn` · `info` · `debug` |
| `NODE_ENV` | *(vide)* | `production` fait servir le build React par Express (fixé dans l'image Docker) |

---

## 🌐 API REST

Base : `/api` · réponses JSON `{ "success": true, "data": … }` (ou `{ "success": false, "error": … }`).

| Méthode | Endpoint | Rôle |
|---|---|---|
| `GET` | `/api/health` | Sonde de santé (utilisée par le healthcheck Docker) |
| `GET` | `/api/changes` | Révisions courantes du dashboard et des réglages |
| `GET` | `/api/dashboard` | Snapshot cohérent des pages, catégories et liens avec sa révision |
| `PUT` | `/api/dashboard/order` | Réordonnancement atomique du dashboard |
| `GET` | `/api/favicon?...` | Récupération/proxy du favicon d'un domaine |
| `GET` · `POST` | `/api/pages` · `/api/pages/:id` · … | CRUD des pages |
| `GET` · `POST` | `/api/categories` · `/api/categories/:id` · … | CRUD des catégories |
| `GET` · `POST` · `PUT` · `DELETE` | `/api/links` · `/api/links/:id` | CRUD des liens |
| `POST` · `DELETE` | `/api/links/:id/icon` | Upload / suppression d'une icône de lien |
| `GET` | `/api/links/icon-source?url=...` | Téléchargement sécurisé d'une image distante avant recadrage et conversion |
| `GET` · `PUT` | `/api/settings` | Lecture / mise à jour des réglages |
| `GET` | `/api/export` | Export des favoris (Netscape HTML) |
| `POST` | `/api/import` | Import d'un fichier de favoris |

---

## 🗃️ Modèle de données

```text
settings (id = 1, thème, accent, fond, logo, mise en page, langue, fuseau…)
change_versions (scope = dashboard/settings, revision)

pages (id, name, position)
  └── categories (id, page_id → pages, name, position)
        └── links (id, category_id → categories, title, description, url, domain, icon, position)
```

Suppression en cascade : retirer une page supprime ses catégories et leurs liens.
Le schéma est défini et fait évoluer par les migrations dans [`server/migrations/`](server/migrations/).

### Cohérence et synchronisation

Le client charge le dashboard sous la forme d'un **snapshot unique** : pages,
catégories, liens et numéro de révision proviennent de la même lecture de la
base. La révision est conservée dans SQLite et augmente à chaque modification.

Lors d'un glisser-déposer, toutes les positions concernées sont écrites dans une
seule transaction. Si la révision envoyée par le client est devenue obsolète,
l'écriture est refusée sans modification partielle, le dashboard récent est
rechargé et un avertissement compréhensible est affiché.

---

## 📁 Structure du projet

```text
home-board/
├── client/                       # Frontend React + Vite
│   └── src/
│       ├── App.tsx               # Composant racine, état global
│       ├── components/
│       │   ├── board/            # Cartes, catégories, tuiles d'icône
│       │   ├── layout/           # Topbar, Hero (horloge), Tabs
│       │   ├── settings/         # Panneau de réglages
│       │   ├── modals/           # Modales (lien, confirmation…)
│       │   └── common/           # Composants partagés (CustomSelect…)
│       ├── dnd/                  # Moteur glisser-déposer (Pointer Events)
│       ├── hooks/                # Données dashboard, DnD, synchro distante, thème, historique…
│       ├── lib/                  # Utilitaires (recherche, initiales…)
│       ├── i18n.tsx              # Traductions fr / en
│       └── styles.css            # Feuille de style unique
├── server/                       # Backend Express + SQLite
│   ├── src/
│   │   ├── server.ts             # Point d'entrée (migrate → listen)
│   │   ├── app.ts                # App Express (routes, middlewares)
│   │   ├── routes/               # Définition des routes
│   │   ├── controllers/          # Logique des requêtes
│   │   ├── services/             # Logique métier
│   │   ├── repositories/         # Accès SQLite
│   │   ├── validation/           # Schémas Zod
│   │   ├── db/                   # Connexion + runner de migrations
│   │   └── config/               # Env & chemins
│   └── migrations/               # Migrations SQL (appliquées au démarrage)
├── docs/screenshots/             # Captures pour ce README
├── Dockerfile                    # Build multi-étapes Alpine
├── docker-compose.yml
└── .env.example
```

---

## 🧪 Tests

```bash
npm test                              # tests du serveur depuis la racine
npm test --prefix client              # tests du client
npm run test:watch --prefix server    # serveur en mode watch
npm run test:watch --prefix client    # client en mode watch
```

Les tests serveur couvrent les routes de l'API (Supertest), les migrations, la
validation Zod, les conflits de révision et l'atomicité du réordonnancement.
Les tests client couvrent notamment le moteur de glisser-déposer, les traductions
et les utilitaires d'affichage.

---

## 🖥️ Déploiement Unraid

Un template est fourni dans [`.gitea/template-unraid/my-home-board.xml`](.gitea/template-unraid/my-home-board.xml).

1. Construire l'image :
   ```bash
   docker build -t home-board:latest .
   ```
2. Sur Unraid → **Docker** → **Add Container** → importer le template XML.
3. Ajuster le port hôte si `3000` est déjà pris.
4. Le chemin de données est pré-rempli sur `/mnt/user/appdata/home-board`.

---

## 📜 Licence

Sous licence MIT — voir [LICENSE](LICENSE).
