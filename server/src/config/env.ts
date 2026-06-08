import path from "node:path";
import dotenv from "dotenv";
import { workspaceRoot } from "./paths";

dotenv.config({
  path: path.join(workspaceRoot, ".env"),
  quiet: true,
});

const port = Number(process.env.PORT ?? 3000);
const logLevel = process.env.LOG_LEVEL ?? "info";
const nodeEnv = process.env.NODE_ENV ?? "development";
const allowedLogLevels = new Set(["error", "warn", "info", "debug"]);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT doit être un entier compris entre 1 et 65535");
}

if (!allowedLogLevels.has(logLevel)) {
  throw new Error(
    "LOG_LEVEL doit être error, warn, info ou debug",
  );
}

export const env = {
  port,
  databasePath:
    process.env.DATABASE_PATH ?? "./data/database.sqlite",
  uploadsPath: process.env.UPLOADS_PATH ?? "./data",
  logLevel: logLevel as "error" | "warn" | "info" | "debug",
  nodeEnv,
  // En production, Express sert le build React (cf. app.ts).
  isProduction: nodeEnv === "production",
};
