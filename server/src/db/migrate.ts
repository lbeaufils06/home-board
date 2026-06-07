import fs from "node:fs";
import path from "node:path";
import { resolveFromServerRoot } from "../config/paths";
import { db } from "./database";
import { env } from "../config/env";
import { logger } from "../utils/logger";

export function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL UNIQUE,
      executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const migrationsDir = resolveFromServerRoot(env.migrations);

  if (!fs.existsSync(migrationsDir)) {
    throw new Error(
      `Dossier de migrations introuvable : ${migrationsDir}`,
    );
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  const executed = db
    .prepare("SELECT filename FROM migrations")
    .all() as { filename: string }[];

  const executedSet = new Set(executed.map((row) => row.filename));

  for (const file of files) {
    if (executedSet.has(file)) continue;

    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf-8");

    const transaction = db.transaction(() => {
      db.exec(sql);

      db.prepare(`
        INSERT INTO migrations (filename)
        VALUES (?)
      `).run(file);
    });

    transaction();

    logger.info(`Migration exécutée : ${file}`);
  }
}
