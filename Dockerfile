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

# Permet à l'entrypoint de préparer les volumes en root puis de lancer
# l'application avec l'utilisateur non privilégié `node`.
RUN apk add --no-cache su-exec

# Serveur compilé + dépendances production (binaires natifs déjà compilés pour Alpine)
COPY --from=server-builder /app/server/dist ./dist
COPY --from=server-builder /app/server/node_modules ./node_modules
COPY server/migrations ./migrations
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

# Build du client (servi par Express en statique)
COPY --from=client-builder /app/client/dist /app/client/dist

# Répertoire de données persistantes (DB + uploads) — à monter en volume,
# possédé par l'utilisateur non-root `node` (uid 1000) fourni par l'image.
RUN mkdir -p /app/server/data && chown -R node:node /app/server/data
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 3000

# Sonde de santé : interroge /api/health (wget est fourni par busybox sur Alpine).
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -q --spider "http://localhost:${PORT:-3000}/api/health" || exit 1

# Seul réglage qui diffère des défauts du code (cf. server/src/config/env.ts) :
# NODE_ENV=production active le service du build React par Express.
# PORT / DATABASE_PATH / UPLOADS_PATH restent surchargeables à l'exécution.
ENV NODE_ENV=production

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "dist/server.js"]
