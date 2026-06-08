import { env } from "./config/env";
import app from "./app";
import { db } from "./db/database";
import { migrate } from "./db/migrate";
import { logger } from "./utils/logger";
import { getSettings } from "./services/settingsService";

migrate();
getSettings();

const server = app.listen(env.port, () => {
  logger.info(`Serveur démarré sur le port ${env.port}`);
});

// Arrêt gracieux : on cesse d'accepter des connexions, puis on ferme la base
// avant de quitter — indispensable pour un `docker stop` propre (SIGTERM).
function shutdown(signal: string) {
  logger.info(`Signal ${signal} reçu, arrêt en cours...`);
  server.close(() => {
    db.close();
    logger.info("Serveur arrêté proprement");
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
