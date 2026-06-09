import path from "node:path";
import express from "express";
import { errorHandler } from "./middlewares/errorHandler";
import { notFoundHandler } from "./middlewares/notFoundHandler";
import bookmarkRoutes from "./routes/bookmarkRoutes";
import categoryRoutes from "./routes/categoryRoutes";
import changeRoutes from "./routes/changeRoutes";
import dashboardRoutes from "./routes/dashboardRoutes";
import faviconRoutes from "./routes/faviconRoutes";
import healthRoutes from "./routes/healthRoutes";
import linkRoutes from "./routes/linkRoutes";
import pageRoutes from "./routes/pageRoutes";
import settingsRoutes from "./routes/settingsRoutes";
import { trackChanges } from "./middlewares/changeTracker";
import { clientDistDir, resolveFromServerRoot } from "./config/paths";
import { env } from "./config/env";

const app = express();

app.use(express.json());
app.use(trackChanges);
app.use(
  "/uploads",
  express.static(resolveFromServerRoot(env.uploadsPath)),
);

app.use("/api/health", healthRoutes);
app.use("/api/changes", changeRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/favicon", faviconRoutes);
app.use("/api/pages", pageRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/links", linkRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api", bookmarkRoutes);

// En production, servir le build React et renvoyer index.html pour toutes les routes non-API (SPA).
if (env.isProduction) {
  app.use(express.static(clientDistDir));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/")) {
      next();
      return;
    }
    void res.sendFile(path.join(clientDistDir, "index.html"));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
