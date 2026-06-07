import path from "node:path";
import express from "express";
import { errorHandler } from "./middlewares/errorHandler";
import { notFoundHandler } from "./middlewares/notFoundHandler";
import categoryRoutes from "./routes/categoryRoutes";
import linkRoutes from "./routes/linkRoutes";
import pageRoutes from "./routes/pageRoutes";
import settingsRoutes from "./routes/settingsRoutes";
import { resolveFromServerRoot } from "./config/paths";
import { env } from "./config/env";

const app = express();

// CORS — activé uniquement si CORS_ORIGIN est renseigné (dev).
// En production Docker, le client est servi par ce même serveur : même origine, pas de CORS.
if (env.corsOrigins.length > 0) {
  const allowedOrigins = new Set(env.corsOrigins);
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.header("Access-Control-Allow-Origin", origin);
      res.header("Vary", "Origin");
    }
    res.header("Access-Control-Allow-Headers", "Content-Type");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }
    next();
  });
}

app.use(express.json());
app.use(
  "/uploads",
  express.static(resolveFromServerRoot(env.uploadsPath)),
);

app.use("/api/pages", pageRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/links", linkRoutes);
app.use("/api/settings", settingsRoutes);

// En production, servir le build React et renvoyer index.html pour toutes les routes non-API (SPA).
if (env.clientDistPath) {
  const clientDist = env.clientDistPath;
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/")) {
      next();
      return;
    }
    void res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
