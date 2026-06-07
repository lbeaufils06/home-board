import path from "node:path";
import dotenv from "dotenv";
import { workspaceRoot } from "./paths";

dotenv.config({
  path: path.join(workspaceRoot, ".env"),
  quiet: true,
});

const port = Number(process.env.PORT ?? 3000);
const logLevel = process.env.LOG_LEVEL ?? "info";
const allowedLogLevels = new Set(["error", "warn", "info", "debug"]);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT doit être un entier compris entre 1 et 65535");
}

if (!allowedLogLevels.has(logLevel)) {
  throw new Error(
    "LOG_LEVEL doit être error, warn, info ou debug",
  );
}

const rawCorsOrigins = process.env.CORS_ORIGIN ?? "";
const corsOrigins = rawCorsOrigins
  ? rawCorsOrigins.split(",").map((s) => s.trim()).filter(Boolean)
  : [];

export const env = {
  port,
  databasePath:
    process.env.DATABASE_PATH ?? "./data/database.sqlite",
  migrations: process.env.MIGRATIONS_PATH ?? "./migrations/",
  uploadsPath: process.env.UPLOADS_PATH ?? "./data",
  clientDistPath: process.env.CLIENT_DIST_PATH ?? "",
  corsOrigins,
  logLevel: logLevel as "error" | "warn" | "info" | "debug",
};
