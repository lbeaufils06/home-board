# Home Board

Home Board est une page qui regroupe tous vos liens au même endroit.

Vous pouvez y ranger vos sites et vos applications, puis les ouvrir en cliquant sur une carte.

## Ce que vous pouvez faire

- Créer plusieurs pages, par exemple `Maison`, `Travail`, `Médias` ou `Serveurs`.
- Ranger les liens dans des catégories.
- Ajouter un titre, une description et une icône à chaque carte.
- Rechercher rapidement un lien.
- Déplacer les pages, catégories et cartes par glisser-déposer.
- Utiliser un thème clair ou sombre.
- Changer les couleurs, le fond, le logo et la disposition des cartes.
- Importer les favoris d’un navigateur.
- Exporter le tableau dans un fichier HTML pour le sauvegarder.
- Ouvrir une application avec un deep link sur Android, iOS ou desktop.

Home Board fonctionne sur votre propre machine, NAS ou serveur. Les données sont conservées dans une base SQLite locale.

## Aperçu

| Tableau sombre | Réglages | Mode édition |
|---|---|---|
| ![Tableau sombre](docs/screenshots/board-dark.png) | ![Réglages](docs/screenshots/settings.png) | ![Mode édition](docs/screenshots/edit-mode.png) |

## Installation rapide avec Docker

Docker Compose est la méthode recommandée.

### 1. Télécharger le projet

```bash
git clone <adresse-du-depot>
cd home-board
```

### 2. Démarrer Home Board

```bash
docker compose up -d
```

Ouvrez ensuite :

```text
http://localhost:3000
```

### 3. Commandes utiles

```bash
# Afficher les logs
docker compose logs -f

# Arrêter l’application
docker compose down

# Reconstruire après une mise à jour du code
docker compose up -d --build
```

La base SQLite et les images sont conservées dans :

```text
./server/data
```

La commande `docker compose down` ne supprime pas ce dossier.

### Utiliser un autre port

Sous Linux ou macOS :

```bash
CLIENT_PORT=8080 docker compose up -d
```

Sous PowerShell :

```powershell
$env:CLIENT_PORT=8080
docker compose up -d
```

Home Board sera alors accessible sur `http://localhost:8080`.

> Home Board ne possède pas de système de connexion. Ne l’exposez pas directement sur Internet sans ajouter une protection externe, par exemple un reverse proxy avec authentification, un VPN ou un accès réseau privé.

## Premiers pas

### Modifier le tableau

Utilisez le bouton cadenas pour déverrouiller l’édition.

Une fois le tableau déverrouillé, vous pouvez :

- ajouter, renommer ou supprimer une page ;
- ajouter, renommer ou supprimer une catégorie ;
- ajouter ou modifier une carte ;
- déplacer les éléments par glisser-déposer.

Verrouillez de nouveau le tableau pour éviter les modifications accidentelles.

### Ajouter une carte

Une carte contient :

- une URL web obligatoire ;
- un titre ;
- une description facultative ;
- une catégorie ;
- une icône facultative ;
- zéro, un ou plusieurs deep links.

Si aucune icône personnalisée n’est fournie, Home Board tente d’afficher le favicon du site.

### Personnaliser l’affichage

Le panneau des réglages permet de modifier :

- le nom et la description du tableau ;
- le logo ;
- la langue française ou anglaise ;
- le fuseau horaire et l’horloge ;
- le thème clair ou sombre ;
- la couleur principale ;
- le style opaque ou transparent des cartes ;
- les fonds prédéfinis ou une image personnelle ;
- la largeur du tableau ;
- le nombre maximal de colonnes ;
- la largeur minimale des cartes.

La mise en page reste responsive : les réglages desktop, tablette et mobile concernent uniquement l’affichage.

## Deep links

Un deep link ouvre directement une application installée au lieu d’ouvrir un site web.

Exemples :

```text
homeassistant://navigate/lovelace
obsidian://open?vault=Notes
notion://...
vscode://...
steam://...
mailto:contact@example.com
```

Une carte conserve toujours son URL web. Vous pouvez ensuite lui ajouter des deep links différents pour :

- Android ;
- iOS et iPadOS ;
- desktop.

Exemple :

| Appareil | Lien ouvert |
|---|---|
| Android | `homeassistant://navigate/lovelace` |
| iOS | `homeassistant://navigate/mobile-dashboard` |
| Desktop | `https://ha.example.com` |

Un même appareil ne peut être associé qu’à un seul deep link sur une carte. Si aucun deep link ne correspond à l’appareil courant, Home Board utilise l’URL web.

La détection ne dépend pas de la largeur de la fenêtre. Elle identifie simplement Android, iOS/iPadOS ou desktop à partir des informations du navigateur.

## Importer et exporter les favoris

Home Board utilise le format HTML Netscape produit par les navigateurs.

Dans les réglages, ouvrez la section **Signets & données** :

- **Import** lit un fichier HTML de favoris ;
- **Export** télécharge le contenu actuel du tableau.

Pendant l’import :

- le premier niveau de dossier devient une page ;
- le deuxième niveau devient une catégorie ;
- les niveaux suivants sont réunis avec ` / ` ;
- les doublons d’URL dans une même catégorie sont ignorés.

L’export conserve les titres, descriptions, icônes personnalisées et deep links. Les extensions Home Board utilisent les attributs suivants :

```html
<A
  HREF="https://ha.example.com"
  data-deeplink="homeassistant://navigate/lovelace"
  data-deeplink-device="android,ios"
>
  Home Assistant
</A>
```

Lorsqu’une carte possède plusieurs deep links, les deux attributs contiennent des tableaux JSON échappés pour le HTML. Le fichier reste réimportable par Home Board.

## Sauvegarder et restaurer

Deux méthodes sont possibles.

### Export HTML

Utilisez le bouton **Export** dans les réglages. Cette méthode est pratique pour déplacer les pages, catégories, liens, descriptions, icônes et deep links.

### Sauvegarde complète

Arrêtez l’application puis copiez le dossier :

```text
server/data
```

Il contient notamment :

- la base SQLite ;
- les logos des cartes ;
- le logo du tableau ;
- les images de fond.

Cette méthode conserve l’intégralité de l’installation.

## Mise à jour

Avec Git et Docker Compose :

```bash
git pull
docker compose up -d --build
```

Les migrations SQLite sont exécutées automatiquement au démarrage. Il est néanmoins conseillé de sauvegarder `server/data` avant une mise à jour importante.

## Installation Docker sans Compose

Construire l’image :

```bash
docker build -t home-board .
```

Créer un dossier persistant :

```bash
mkdir -p data
```

Lancer le conteneur :

```bash
docker run -d \
  --name home-board \
  -p 3000:3000 \
  -v "$(pwd)/data:/app/server/data" \
  --restart unless-stopped \
  home-board
```

Le conteneur exécute l’application avec l’utilisateur non privilégié `node`, UID `1000`. Le dossier monté doit être accessible en écriture par cet utilisateur.

## Installation pour le développement

### Prérequis

- Node.js 22 recommandé ;
- npm ;
- les outils nécessaires à la compilation de `better-sqlite3` si aucun binaire compatible n’est disponible.

### Installer les dépendances

```bash
npm install
npm install --prefix client
npm install --prefix server
```

### Configurer l’environnement

Le serveur lit le fichier `.env` situé à la racine du projet.

```bash
cp .env.example .env
```

Sous PowerShell :

```powershell
Copy-Item .env.example .env
```

### Démarrer le développement

```bash
npm run dev
```

| Service | Adresse par défaut |
|---|---|
| Interface Vite | `http://localhost:5173` |
| API Express | `http://localhost:3000` |

Vite transmet automatiquement les requêtes `/api` et `/uploads` au serveur.

### Compiler et démarrer la production locale

```bash
npm run build
$env:NODE_ENV="production"   # PowerShell
npm start
```

Sous Linux ou macOS :

```bash
NODE_ENV=production npm start
```

En production, Express sert à la fois l’API et l’interface compilée.

## Variables d’environnement

| Variable | Valeur par défaut | Description |
|---|---:|---|
| `PORT` | `3000` | Port du serveur Express |
| `CLIENT_PORT` | `5173` en développement | Port Vite ; dans Docker Compose, port publié sur l’hôte |
| `DATABASE_PATH` | `./data/database.sqlite` | Chemin de la base SQLite, relatif à `server/` |
| `UPLOADS_PATH` | `./data` | Dossier des fichiers uploadés, relatif à `server/` |
| `LOG_LEVEL` | `info` | `error`, `warn`, `info` ou `debug` |
| `NODE_ENV` | `development` | Utilisez `production` pour servir le client compilé |

Exemple :

```dotenv
PORT=3000
CLIENT_PORT=5173
DATABASE_PATH=./data/database.sqlite
UPLOADS_PATH=./data
LOG_LEVEL=info
```

## Commandes du projet

Depuis la racine :

| Commande | Action |
|---|---|
| `npm run dev` | Démarre le serveur et le client |
| `npm run build` | Compile le client puis le serveur |
| `npm start` | Démarre le serveur compilé |
| `npm test` | Exécute les tests du serveur |

Commandes supplémentaires :

```bash
npm test --prefix client
npm test --prefix server
npm run test:watch --prefix client
npm run test:watch --prefix server
npm run test:typecheck --prefix server
```

## API HTTP

Toutes les routes principales commencent par `/api`.

| Méthode et route | Fonction |
|---|---|
| `GET /api/health` | État du serveur |
| `GET /api/changes` | Versions utilisées pour la synchronisation |
| `GET /api/dashboard` | Tableau complet |
| `PUT /api/dashboard/order` | Réorganisation atomique |
| `GET/POST /api/pages` | Lire ou créer des pages |
| `PUT/DELETE /api/pages/:id` | Modifier ou supprimer une page |
| `GET/POST /api/categories` | Lire ou créer des catégories |
| `PUT/DELETE /api/categories/:id` | Modifier ou supprimer une catégorie |
| `GET/POST /api/links` | Lire ou créer des liens |
| `PUT/DELETE /api/links/:id` | Modifier ou supprimer un lien |
| `POST/DELETE /api/links/:id/icon` | Ajouter ou supprimer une icône |
| `GET /api/favicon?domain=...` | Récupérer un favicon |
| `GET/PUT /api/settings` | Lire ou modifier les réglages |
| `POST /api/import` | Importer un fichier HTML |
| `GET /api/export` | Exporter le tableau en HTML |

Les données envoyées à l’API sont validées avec Zod. Les protocoles dangereux tels que `javascript:`, `data:` et `vbscript:` sont refusés pour les deep links.

## Stockage et synchronisation

Home Board utilise SQLite. Les principales tables sont :

```text
settings
change_versions
pages
categories
links
migrations
```

La hiérarchie est la suivante :

```text
page
└── catégorie
    └── carte
        ├── URL web
        └── deep links Android, iOS ou desktop
```

La suppression d’une page supprime aussi ses catégories et leurs cartes. La suppression d’une catégorie supprime ses cartes.

Les versions de changement permettent à plusieurs onglets ou appareils de détecter les mises à jour. Une réorganisation obsolète est refusée afin d’éviter d’écraser une modification plus récente.

## Architecture du dépôt

```text
home-board/
├── client/
│   ├── public/
│   └── src/
│       ├── components/   interface React
│       ├── dnd/          glisser-déposer
│       ├── hooks/        état et synchronisation
│       ├── lib/          fonctions utilitaires
│       └── styles.css
├── server/
│   ├── migrations/       migrations SQLite
│   ├── src/
│   │   ├── bookmarks/    import et export HTML
│   │   ├── controllers/
│   │   ├── repositories/ accès SQLite
│   │   ├── routes/
│   │   ├── services/
│   │   └── validation/
│   └── tests/
├── docs/screenshots/
├── docker-compose.yml
├── Dockerfile
└── .env.example
```

## Déploiement sur un NAS ou Unraid

Le principe est le même que pour Docker :

1. publier le port interne `3000` ;
2. monter un dossier persistant vers `/app/server/data` ;
3. autoriser l’UID `1000` à écrire dans ce dossier ;
4. ajouter une protection externe si le service est accessible hors du réseau local.

Un modèle Unraid est disponible dans :

```text
.gitea/template-unraid/my-home-board.xml
```

## Licence

Home Board est distribué sous licence MIT. Consultez [LICENSE](LICENSE).
