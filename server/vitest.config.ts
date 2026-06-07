import { defineConfig } from "vitest/config";

process.env.DATABASE_PATH = "./data/test.sqlite";
process.env.MIGRATIONS_PATH = "./migrations";
process.env.UPLOADS_PATH = "./data/test-uploads";
process.env.LOG_LEVEL = "error";

export default defineConfig({
  test: {
    environment: "node",
    fileParallelism: false,
    globalSetup: ["./tests/globalSetup.ts"],
    setupFiles: ["./tests/setup.ts"],
  },
});
