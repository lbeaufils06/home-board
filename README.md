# 🧭 home-board

**home-board, c'est quoi ?**

C'est votre page d'accueil personnelle. Un tableau de bord simple et élégant où vous rangez tous vos liens favoris — sites web, outils, applications — organisés par pages et par catégories. Vous l'installez chez vous (sur votre propre serveur ou votre NAS) et vous en êtes le seul maître. Pas de abonnement, pas de publicité, pas de données envoyées ailleurs.

Concrètement, ça ressemble à ça : une belle page avec des tuiles colorées, regroupées par thème. Un clic sur une tuile et vous arrivez sur le site. Vous pouvez changer l'ordre des tuiles à la souris, rechercher un lien instantanément, personnaliser les couleurs, le fond d'écran, le nom de votre tableau… Bref, vous faites ce que vous voulez.

**Ce que vous pouvez faire avec :**

- Créer plusieurs **pages** (onglets), par exemple : Personnel, Travail, Médias, Homelab… Chaque page a sa propre URL (`#perso`, `#travail`).
- Créer des **catégories** à l'intérieur de chaque page, par exemple : Streaming, Banques, Outils Dev, Actualités…
- Ajouter des **liens** sous forme de cartes avec un titre, une description, l'URL et une icône. L'icône se récupère toute seule depuis le site, ou vous en mettez une vous-même.
- **Glisser-déposer** les cartes et les catégories pour les réorganiser. Vous pouvez même déplacer une carte d'une page à une autre en la lâchant sur un autre onglet.
- **Verrouiller / déverrouiller** le tableau. Verrouillé, c'est juste des liens cliquables. Déverrouillé, vous pouvez tout modifier.
- **Rechercher** un lien parmi toutes vos pages, en tapant quelques lettres.
- **Personnaliser l'apparence** : thème clair ou sombre, couleur principale, style des cartes, fond d'écran (dégradé ou votre propre image).
- **Importer** vos favoris depuis votre navigateur (fichier HTML d'export) et **exporter** votre tableau pour le sauvegarder.
- **Synchronisation** : si vous ouvrez le tableau sur plusieurs onglets ou appareils, les changements apparaissent automatiquement partout.

---

## 📸 Quelques images

| Tableau de bord (mode sombre) | Réglages | Mode édition |
|---|---|---|
| ![Aperçu](docs/screenshots/board-dark.png) | ![Réglages](docs/screenshots/settings.png) | ![Édition](docs/screenshots/edit-mode.png) |

---

## 🚀 Comment l'installer

### Avec Docker (recommandé — le plus simple)

Si vous avez déjà Docker et Docker Compose :

```bash
# Télécharger et démarrer
docker compose up -d

# Voir ce qui se passe
docker compose logs -f

# Arrêter
docker compose down
```

L'application est disponible sur **http://localhost:3000**.

Vos données (base de données et images uploadées) sont stockées dans le dossier `./server/data` à côté du projet. Elles survivent même si vous supprimez le conteneur.

> Si le port 3000 est déjà pris chez vous :
> ```bash
> CLIENT_PORT=8080 docker compose up -d
> ```
> → dispo sur http://localhost:8080

### Sans Docker (développement)

**Prérequis** : Node.js 20+ et npm 10+.

```bash
# 1. Installer les dépendances
npm install
npm install --prefix server
npm install --prefix client

# 2. Copier la configuration (les valeurs par défaut suffisent en dev)
cp .env.example server/.env

# 3. Lancer le serveur ET le client en même temps
npm run dev
```

| Ce qui démarre | Adresse |
|---|---|
| Le tableau de bord (interface) | http://localhost:5173 |
| L'API (le serveur qui stocke vos données) | http://localhost:3000 |

Vous n'avez pas besoin d'ouvrir les deux : le client redirige automatiquement les appels vers le serveur.

### Commandes utiles

| Commande | À quoi ça sert |
|---|---|
| `npm run dev` | Lancer serveur + client ensemble (développement) |
| `npm run build` | Compiler le projet pour la mise en production |
| `npm start` | Démarrer le serveur compilé |
| `npm test` | Lancer les tests automatiques |

---

## 🐳 Docker simple (sans Compose)

```bash
# Construire l'image
docker build -t home-board .

# Lancer
docker run -d \
  --name home-board \
  -p 3000:3000 \
  -v "$(pwd)/data:/app/server/data" \
  --restart unless-stopped \
  home-board
```

En production (mode Docker), un seul service tourne sur le port 3000. Il sert à la fois l'interface et l'API. Vous n'avez qu'un seul port à ouvrir.

---

## ⚙️ Ce qui se passe au démarrage

À chaque fois que vous lancez l'application, elle fait ça dans l'ordre :

1. **Lit la configuration** (fichier `.env`, ou valeurs par défaut).
2. **Met à jour la base de données** si besoin. Les modifications de structure sont appliquées automatiquement (on appelle ça des *migrations*), vous n'avez rien à faire.
3. **Crée les réglages par défaut** (thème, langue, etc.) si c'est la première fois.
4. **Démarre le serveur** et attend vos requêtes.

Quand vous arrêtez l'application (par exemple `docker stop` ou Ctrl+C), elle ferme proprement la base de données pour éviter toute corruption.

> **Permission du dossier de données** : si vous montez un dossier personnalisé (surtout sur Unraid/NAS), assurez-vous que l'utilisateur avec l'ID `1000` peut y écrire. Sinon, ajustez le propriétaire du dossier.

---

## 🔧 Configuration

Les réglages se trouvent dans le fichier `server/.env` (à créer à partir de `.env.example`).

| Réglage | Valeur par défaut | Ça change quoi ? |
|---|---|---|
| `PORT` | `3000` | Le port sur lequel l'application écoute |
| `DATABASE_PATH` | `./data/database.sqlite` | Où est stockée votre base de données |
| `UPLOADS_PATH` | `./data` | Où sont stockées les images que vous uploadez |
| `LOG_LEVEL` | `info` | Verbosité des logs : `error`, `warn`, `info` ou `debug` |
| `NODE_ENV` | *(vide)* | Mettez `production` pour servir l'interface compilée |

---

## 🌐 Les routes de l'API

L'API est l'endroit où l'interface va chercher et enregistrer vos données. Toutes les réponses sont en JSON.

Point de départ : `/api`

| Ce que vous faites | Adresse |
|---|---|
| Vérifier que tout va bien | `GET /api/health` |
| Récupérer tout le tableau | `GET /api/dashboard` |
| Réorganiser les éléments | `PUT /api/dashboard/order` |
| Voir/créer/modifier/supprimer les pages | `GET/POST/PUT/DELETE /api/pages` |
| Voir/créer/modifier/supprimer les catégories | `GET/POST/PUT/DELETE /api/categories` |
| Voir/créer/modifier/supprimer les liens | `GET/POST/PUT/DELETE /api/links` |
| Upload/supprimer une icône personnalisée | `POST/DELETE /api/links/:id/icon` |
| Récupérer un favicon depuis un site | `GET /api/favicon?url=...` |
| Lire/modifier les réglages | `GET/PUT /api/settings` |
| Exporter vos favoris | `GET /api/export` |
| Importer un fichier de favoris | `POST /api/import` |

---\n
## 🗃️ Comment les données sont stockées

home-board utilise une base de données **SQLite** (un simple fichier sur le disque, pas besoin d'installer MySQL ou PostgreSQL). Voici la structure :

```
settings        → les préférences (thème, couleurs, langue…)
change_versions → le numéro de version pour la synchro
pages           → vos onglets (Personnel, Travail…)
  └── categories → les groupes à l'intérieur de chaque page
        └── links → les liens individuels (titre, URL, icône…)
```

Si vous supprimez une page, toutes ses catégories et leurs liens partent avec. Ça évite les données orphelines.

**Pourquoi il y a un numéro de version ?**

Chaque fois que vous modifiez quelque chose (déplacement d'une carte, ajout d'un lien…), le numéro de version augmente. Quand vous faites un glisser-déposer, l'application vérifie ce numéro. Si quelqu'un d'autre (ou un autre onglet) a fait une modification entre-temps, votre action est refusée pour éviter d'écraser des changements récents. Vous voyez alors un message vous proposant de recharger.

---

## 📁 Organisation des fichiers

```
home-board/
├── client/              → L'interface (ce que vous voyez dans le navigateur)
│   └── src/
│       ├── App.tsx      → Composant principal
│       ├── components/  → Les blocs d'interface (cartes, onglets, réglages…)
│       ├── hooks/       → La logique de données, glisser-déposer, synchro
│       └── styles.css   → La feuille de style
├── server/              → Le serveur (ce qui stocke et sert les données)
│   ├── src/
│   │   ├── server.ts    → Point d'entrée
│   │   ├── routes/      → Les adresses de l'API
│   │   ├── controllers/ → La logique des requêtes
│   │   ├── services/    → La logique métier
│   │   ├── repositories/ → L'accès à la base SQLite
│   │   └── migrations/  → Les mises à jour de structure de la base
│   └── migrations/
├── docs/screenshots/    → Les images de ce README
├── Dockerfile           → Pour construire l'image Docker
├── docker-compose.yml   → Pour lancer avec Docker Compose
└── .env.example         → Exemple de configuration
```

---

## 🧪 Tests

```bash
npm test                         # Tests du serveur
npm test --prefix client         # Tests du client
npm run test:watch --prefix server    # Tests serveur en mode continu
npm run test:watch --prefix client    # Tests client en mode continu
```

Les tests vérifient que l'API fonctionne correctement, que la base de données se met à jour bien, que le glisser-déposer ne casse rien, et que les traductions sont complètes.

---

## 🖥️ Déploiement sur Unraid

Un modèle de conteneur est fourni dans `.gitea/template-unraid/my-home-board.xml`.

1. Construire l'image : `docker build -t home-board:latest .`
2. Dans l'interface Unraid : **Docker** → **Add Container** → importer le fichier XML.
3. Modifiez le port hôte si 3000 est déjà utilisé.
4. Le chemin des données est pré-rempli sur `/mnt/user/appdata/home-board`.

---

## 📜 Licence

Sous licence MIT — voir le fichier [LICENSE](LICENSE).

---

<p align="center">
  Fait avec ❤️ pour un web plus personnel.
</p>
