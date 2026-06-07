import { env } from "./config/env";
import app from "./app";
import { migrate } from "./db/migrate";
import { logger } from "./utils/logger";

migrate();

app.listen(env.port, () => {
  logger.info(`Serveur démarré sur le port ${env.port}`);
});