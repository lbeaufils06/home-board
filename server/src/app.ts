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

app.use((req, res, next) => {
  const allowedOrigins = new Set([
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ]);
  const origin = req.headers.origin;

  if (origin && allowedOrigins.has(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
    res.header("Vary", "Origin");
  }

  res.header(
    "Access-Control-Allow-Headers",
    "Content-Type",
  );
  res.header(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS",
  );

  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }

  next();
});

app.use(express.json());
app.use(
  "/uploads",
  express.static(resolveFromServerRoot(env.uploadsPath)),
);

app.use("/api/pages", pageRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/links", linkRoutes);
app.use("/api/settings", settingsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
