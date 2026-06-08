import { fileURLToPath, URL } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // Charge le .env de la racine du dépôt (le même que celui lu par le serveur),
  // pour que le port du client soit configurable et que le proxy /api · /uploads
  // suive automatiquement le port du serveur.
  const repoRoot = fileURLToPath(new URL("..", import.meta.url));
  const env = loadEnv(mode, repoRoot, "");
  const serverPort = env.PORT || "3000";
  const clientPort = Number(env.CLIENT_PORT) || 5173;
  const apiTarget = `http://localhost:${serverPort}`;

  return {
    plugins: [react()],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: {
      port: clientPort,
      proxy: {
        "/api": apiTarget,
        "/uploads": apiTarget,
      },
    },
  };
});
