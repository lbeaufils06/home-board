import { env } from "./config/env";
import app from "./app";
import { migrate } from "./db/migrate";

migrate();

app.listen(env.port, () => {
  console.log(`Serveur démarré sur le port ${env.port}`);
});