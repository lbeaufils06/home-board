# Home Board

Home Board is a page that keeps all your links in one place.

You can organize your websites and applications, then open them by clicking a card.

## What you can do

- Create multiple pages, such as `Home`, `Work`, `Media`, or `Servers`.
- Organize links into categories.
- Add a title, description, and icon to each card.
- Quickly search for a link.
- Move pages, categories, and cards with drag and drop.
- Use a light or dark theme.
- Change the colors, background, logo, and card layout.
- Import bookmarks from a browser.
- Export the board to an HTML file for backup.
- Open an application with a deep link on Android, iOS, or desktop.

Home Board runs on your own computer, NAS, or server. Its data is stored locally in a SQLite database.

## Preview

| Dark board | Settings | Edit mode |
|---|---|---|
| ![Dark board](docs/screenshots/board-dark.png) | ![Settings](docs/screenshots/settings.png) | ![Edit mode](docs/screenshots/edit-mode.png) |

## Quick installation with Docker

Docker Compose is the recommended method.

### 1. Download the project

```bash
git clone <repository-url>
cd home-board
```

### 2. Start Home Board

```bash
docker compose up -d
```

Then open:

```text
http://localhost:3000
```

### 3. Useful commands

```bash
# Show logs
docker compose logs -f

# Stop the application
docker compose down

# Rebuild after a code update
docker compose up -d --build
```

The SQLite database and uploaded images are stored in:

```text
./server/data
```

The `docker compose down` command does not delete this directory.

### Use another port

On Linux or macOS:

```bash
CLIENT_PORT=8080 docker compose up -d
```

In PowerShell:

```powershell
$env:CLIENT_PORT=8080
docker compose up -d
```

Home Board will then be available at `http://localhost:8080`.

> Home Board does not include a login system. Do not expose it directly to the Internet without external protection such as an authenticated reverse proxy, a VPN, or private network access.

## Getting started

### Edit the board

Use the lock button to unlock editing.

Once the board is unlocked, you can:

- add, rename, or delete a page;
- add, rename, or delete a category;
- add or edit a card;
- move items with drag and drop.

Lock the board again to prevent accidental changes.

### Add a card

A card contains:

- a required web URL;
- a title;
- an optional description;
- a category;
- an optional icon;
- zero, one, or several deep links.

If no custom icon is provided, Home Board tries to display the website favicon.

### Customize the display

The settings panel lets you change:

- the board name and description;
- the logo;
- the French or English language;
- the time zone and clock;
- the light or dark theme;
- the primary color;
- the solid or glass card style;
- preset backgrounds or a custom image;
- the board width;
- the maximum number of columns;
- the minimum card width.

The layout remains responsive: desktop, tablet, and mobile settings only affect the display.

## Deep links

A deep link opens an installed application directly instead of opening a website.

Examples:

```text
homeassistant://navigate/lovelace
obsidian://open?vault=Notes
notion://...
vscode://...
steam://...
mailto:contact@example.com
```

A card always keeps its web URL. You can then add different deep links for:

- Android;
- iOS and iPadOS;
- desktop.

Example:

| Device | Opened link |
|---|---|
| Android | `homeassistant://navigate/lovelace` |
| iOS | `homeassistant://navigate/mobile-dashboard` |
| Desktop | `https://ha.example.com` |

The same device can only be assigned to one deep link on a card. If no deep link matches the current device, Home Board uses the web URL.

Detection does not depend on the window width. It only identifies Android, iOS/iPadOS, or desktop from browser information.

## Importing and exporting bookmarks

Home Board uses the Netscape HTML bookmark format produced by browsers.

In the settings, open the **Bookmarks & data** section:

- **Import** reads an HTML bookmark file;
- **Export** downloads the current board contents.

During import:

- the first folder level becomes a page;
- the second level becomes a category;
- deeper levels are joined with ` / `;
- duplicate URLs in the same category are ignored.

Exports preserve titles, descriptions, custom icons, and deep links. Home Board extensions use these attributes:

```html
<A
  HREF="https://ha.example.com"
  data-deeplink="homeassistant://navigate/lovelace"
  data-deeplink-device="android,ios"
>
  Home Assistant
</A>
```

When a card has several deep links, both attributes contain JSON arrays escaped for HTML. The file can still be imported back into Home Board.

## Backup and restore

There are two available methods.

### HTML export

Use the **Export** button in the settings. This method is convenient for moving pages, categories, links, descriptions, icons, and deep links.

### Full backup

Stop the application and copy this directory:

```text
server/data
```

It contains:

- the SQLite database;
- card logos;
- the board logo;
- background images.

This method preserves the complete installation.

## Updating

With Git and Docker Compose:

```bash
git pull
docker compose up -d --build
```

SQLite migrations run automatically at startup. You should still back up `server/data` before a major update.

## Docker installation without Compose

Build the image:

```bash
docker build -t home-board .
```

Create a persistent directory:

```bash
mkdir -p data
```

Start the container:

```bash
docker run -d \
  --name home-board \
  -p 3000:3000 \
  -v "$(pwd)/data:/app/server/data" \
  --restart unless-stopped \
  home-board
```

The container runs the application as the unprivileged `node` user with UID `1000`. This user must have write access to the mounted directory.

## Development installation

### Requirements

- Node.js 22 recommended;
- npm;
- the tools required to compile `better-sqlite3` when no compatible prebuilt binary is available.

### Install dependencies

```bash
npm install
npm install --prefix client
npm install --prefix server
```

### Configure the environment

The server reads the `.env` file at the project root.

```bash
cp .env.example .env
```

In PowerShell:

```powershell
Copy-Item .env.example .env
```

### Start development

```bash
npm run dev
```

| Service | Default address |
|---|---|
| Vite interface | `http://localhost:5173` |
| Express API | `http://localhost:3000` |

Vite automatically proxies `/api` and `/uploads` requests to the server.

### Build and start local production

```bash
npm run build
$env:NODE_ENV="production"   # PowerShell
npm start
```

On Linux or macOS:

```bash
NODE_ENV=production npm start
```

In production, Express serves both the API and the compiled interface.

## Environment variables

| Variable | Default value | Description |
|---|---:|---|
| `PORT` | `3000` | Express server port |
| `CLIENT_PORT` | `5173` in development | Vite port; published host port in Docker Compose |
| `DATABASE_PATH` | `./data/database.sqlite` | SQLite database path, relative to `server/` |
| `UPLOADS_PATH` | `./data` | Uploaded files directory, relative to `server/` |
| `LOG_LEVEL` | `info` | `error`, `warn`, `info`, or `debug` |
| `NODE_ENV` | `development` | Use `production` to serve the compiled client |

Example:

```dotenv
PORT=3000
CLIENT_PORT=5173
DATABASE_PATH=./data/database.sqlite
UPLOADS_PATH=./data
LOG_LEVEL=info
```

## Project commands

From the project root:

| Command | Action |
|---|---|
| `npm run dev` | Starts the server and client |
| `npm run build` | Builds the client, then the server |
| `npm start` | Starts the compiled server |
| `npm test` | Runs the server tests |

Additional commands:

```bash
npm test --prefix client
npm test --prefix server
npm run test:watch --prefix client
npm run test:watch --prefix server
npm run test:typecheck --prefix server
```

## HTTP API

All main routes start with `/api`.

| Method and route | Function |
|---|---|
| `GET /api/health` | Server health |
| `GET /api/changes` | Versions used for synchronization |
| `GET /api/dashboard` | Complete board |
| `PUT /api/dashboard/order` | Atomic reordering |
| `GET/POST /api/pages` | Read or create pages |
| `PUT/DELETE /api/pages/:id` | Update or delete a page |
| `GET/POST /api/categories` | Read or create categories |
| `PUT/DELETE /api/categories/:id` | Update or delete a category |
| `GET/POST /api/links` | Read or create links |
| `PUT/DELETE /api/links/:id` | Update or delete a link |
| `POST/DELETE /api/links/:id/icon` | Add or delete an icon |
| `GET /api/favicon?domain=...` | Fetch a favicon |
| `GET/PUT /api/settings` | Read or update settings |
| `POST /api/import` | Import an HTML file |
| `GET /api/export` | Export the board as HTML |

Data sent to the API is validated with Zod. Dangerous protocols such as `javascript:`, `data:`, and `vbscript:` are rejected for deep links.

## Storage and synchronization

Home Board uses SQLite. Its main tables are:

```text
settings
change_versions
pages
categories
links
migrations
```

The hierarchy is:

```text
page
└── category
    └── card
        ├── web URL
        └── Android, iOS, or desktop deep links
```

Deleting a page also deletes its categories and their cards. Deleting a category deletes its cards.

Change versions allow several tabs or devices to detect updates. An outdated reorder operation is rejected to prevent it from overwriting a more recent change.

## Repository architecture

```text
home-board/
├── client/
│   ├── public/
│   └── src/
│       ├── components/   React interface
│       ├── dnd/          drag and drop
│       ├── hooks/        state and synchronization
│       ├── lib/          utility functions
│       └── styles.css
├── server/
│   ├── migrations/       SQLite migrations
│   ├── src/
│   │   ├── bookmarks/    HTML import and export
│   │   ├── controllers/
│   │   ├── repositories/ SQLite access
│   │   ├── routes/
│   │   ├── services/
│   │   └── validation/
│   └── tests/
├── docs/screenshots/
├── docker-compose.yml
├── Dockerfile
└── .env.example
```

## Deployment on a NAS or Unraid

The setup follows the same principles as Docker:

1. publish internal port `3000`;
2. mount a persistent directory at `/app/server/data`;
3. allow UID `1000` to write to this directory;
4. add external protection if the service is reachable outside the local network.

An Unraid template is available at:

```text
.gitea/template-unraid/my-home-board.xml
```

## License

Home Board is distributed under the MIT license. See [LICENSE](LICENSE).
