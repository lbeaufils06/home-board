import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { env } from "../config/env";
import { resolveFromServerRoot } from "../config/paths";
import { logger } from "../utils/logger";

const absoluteDatabasePath = resolveFromServerRoot(env.databasePath);

fs.mkdirSync(path.dirname(absoluteDatabasePath), {
  recursive: true,
});

export const db = new Database(absoluteDatabasePath);

logger.info(`Base ouverte : ${absoluteDatabasePath}`);
