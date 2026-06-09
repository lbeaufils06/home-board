import { db } from "../db/database";

export type ChangeScope = "dashboard" | "settings";

export type ChangeVersions = {
  dashboard: number;
  settings: number;
};

export function getChangeVersions(): ChangeVersions {
  const rows = db
    .prepare("SELECT scope, revision FROM change_versions")
    .all() as { scope: ChangeScope; revision: number }[];
  const versions: ChangeVersions = { dashboard: 0, settings: 0 };
  for (const row of rows) versions[row.scope] = row.revision;
  return versions;
}

export function getChangeVersion(scope: ChangeScope): number {
  const row = db
    .prepare("SELECT revision FROM change_versions WHERE scope = ?")
    .get(scope) as { revision: number } | undefined;
  return row?.revision ?? 0;
}

export function markChanged(scope: ChangeScope): number {
  db.prepare(
    "UPDATE change_versions SET revision = revision + 1 WHERE scope = ?",
  ).run(scope);
  return getChangeVersion(scope);
}
