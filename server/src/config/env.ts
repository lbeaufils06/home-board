import path from "node:path";
import dotenv from "dotenv";

dotenv.config({
  path: path.resolve(process.cwd(), "../.env"),
});

export const env = {
  port: Number(process.env.PORT ?? 3000),
  databasePath:
    process.env.DATABASE_PATH ?? "./data/database.sqlite",
  migrations: process.env.MIGRATIONS_PATH ?? "./migrations/",
};