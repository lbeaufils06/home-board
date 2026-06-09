import { describe, expect, it } from "vitest";
import { db } from "../../src/db/database";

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
    ]);
  });
});
