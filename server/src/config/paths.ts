import path from "node:path";

export const serverRoot = path.resolve(__dirname, "../..");
export const workspaceRoot = path.dirname(serverRoot);

export function resolveFromServerRoot(configuredPath: string): string {
  if (path.isAbsolute(configuredPath)) {
    return configuredPath;
  }

  return path.resolve(serverRoot, configuredPath);
}
