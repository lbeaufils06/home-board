import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { db } from "../../src/db/database";
import { migrationsDir } from "../../src/config/paths";

describe("Migrations", () => {
  it("crée les tables principales", () => {
    const tables = db
      .prepare(
        `
        SELECT name
        FROM sqlite_master
        WHERE type = 'table'
        `,
      )
      .all() as { name: string }[];

    expect(tables.map((table) => table.name)).toEqual(
      expect.arrayContaining([
        "migrations",
        "settings",
        "pages",
        "categories",
        "links",
        "change_versions",
      ]),
    );
  });

  it("enregistre la migration exécutée", () => {
    const migrations = db
      .prepare("SELECT filename FROM migrations ORDER BY filename")
      .all();

    expect(migrations).toEqual([
      { filename: "001_create_home_board_schema.sql" },
      { filename: "002_add_settings_description.sql" },
      { filename: "003_add_settings_branding.sql" },
      { filename: "004_add_responsive_layout_settings.sql" },
      { filename: "005_add_card_min_width_setting.sql" },
      { filename: "006_add_shell_width_units.sql" },
      { filename: "007_add_locale_settings.sql" },
      { filename: "008_add_change_versions.sql" },
      { filename: "009_add_link_deep_link.sql" },
      { filename: "010_migrate_deep_link_devices.sql" },
      { filename: "011_add_multiple_deep_links.sql" },
      { filename: "012_drop_legacy_deep_link_columns.sql" },
    ]);
  });

  it("convertit les anciennes colonnes deep link vers la liste JSON", () => {
    const migrationDb = new Database(":memory:");
    try {
      migrationDb.exec(`
        CREATE TABLE links (
          deep_link TEXT,
          deep_link_scope TEXT
        );
        INSERT INTO links VALUES (
          'homeassistant://navigate/lovelace',
          '["android","ios"]'
        );
      `);
      migrationDb.exec(
        fs.readFileSync(
          path.join(migrationsDir, "011_add_multiple_deep_links.sql"),
          "utf8",
        ),
      );
      migrationDb.exec(
        fs.readFileSync(
          path.join(migrationsDir, "012_drop_legacy_deep_link_columns.sql"),
          "utf8",
        ),
      );

      const row = migrationDb.prepare("SELECT deep_links FROM links").get() as {
        deep_links: string;
      };
      expect(JSON.parse(row.deep_links)).toEqual([{
        url: "homeassistant://navigate/lovelace",
        devices: ["android", "ios"],
      }]);
      const columns = migrationDb.prepare("PRAGMA table_info(links)").all() as {
        name: string;
      }[];
      expect(columns.map((column) => column.name)).toEqual(["deep_links"]);
    } finally {
      migrationDb.close();
    }
  });
});
