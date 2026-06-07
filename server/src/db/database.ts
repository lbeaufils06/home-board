import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { env } from "../config/env";
import { logger } from "../utils/logger";

const absoluteDatabasePath = path.resolve(
  process.cwd(),
  env.databasePath,
);

fs.mkdirSync(path.dirname(absoluteDatabasePath), {
  recursive: true,
});

export const db = new Database(absoluteDatabasePath);

logger.info(`Base ouverte : ${env.databasePath}`);