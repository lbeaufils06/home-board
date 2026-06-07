# ── Étape 1 : build du client React ──────────────────────────────────────────
FROM node:22-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ── Étape 2 : build du serveur TypeScript ────────────────────────────────────
FROM node:22-alpine AS server-builder
WORKDIR /app/server
# Outils de compilation nécessaires pour better-sqlite3 (module natif, musl/Alpine)
RUN apk add --no-cache python3 make g++
COPY server/package*.json ./
# Toutes les dépendances (devDependencies incluses pour tsc)
RUN npm ci
COPY server/ ./
# Compiler TypeScript puis éliminer les devDependencies
RUN npm run build && npm prune --omit=dev

# ── Étape 3 : image finale ────────────────────────────────────────────────────
FROM node:22-alpine
WORKDIR /app/server

# Serveur compilé + dépendances production (binaires natifs déjà compilés pour Alpine)
COPY --from=server-builder /app/server/dist ./dist
COPY --from=server-builder /app/server/node_modules ./node_modules
COPY server/migrations ./migrations

# Build du client (servi par Express en statique)
COPY --from=client-builder /app/client/dist /app/client/dist

# Répertoire de données persistantes — à monter en volume
RUN mkdir -p /app/server/data

EXPOSE 3000

ENV NODE_ENV=production \
    PORT=3000 \
    DATABASE_PATH=./data/database.sqlite \
    MIGRATIONS_PATH=./migrations/ \
    UPLOADS_PATH=./data \
    CLIENT_DIST_PATH=/app/client/dist \
    CORS_ORIGIN=

CMD ["node", "dist/server.js"]
