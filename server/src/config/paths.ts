import path from "node:path";

export const serverRoot = path.resolve(__dirname, "../..");
export const workspaceRoot = path.dirname(serverRoot);

// Emplacements structurels (fixés par l'agencement du dépôt et de l'image),
// volontairement non configurables par variable d'environnement.
export const migrationsDir = path.join(serverRoot, "migrations");
export const clientDistDir = path.join(workspaceRoot, "client", "dist");

export function resolveFromServerRoot(configuredPath: string): string {
  if (path.isAbsolute(configuredPath)) {
    return configuredPath;
  }

  return path.resolve(serverRoot, configuredPath);
}
