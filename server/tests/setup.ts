import { afterAll, beforeAll, beforeEach } from "vitest";
import { db } from "../src/db/database";
import { migrate } from "../src/db/migrate";

beforeAll(() => {
  migrate();
});

beforeEach(() => {
  db.exec(`
    DELETE FROM links;
    DELETE FROM categories;
    DELETE FROM pages;
    DELETE FROM settings;
  `);
});

afterAll(() => {
  db.close();
});
