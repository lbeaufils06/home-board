import { db } from "../db/database";

export type Theme = "dark" | "light";
export type CardStyle = "glass" | "solid";

export type Settings = {
  title: string;
  description: string;
  theme: Theme;
  accent: string;
  cardStyle: CardStyle;
  showClock: boolean;
  logo: string;
  darkBgType: string;
  darkBgValue: string;
  lightBgType: string;
  lightBgValue: string;
  darkOverlay: number;
  lightOverlay: number;
};

type SettingsRow = {
  title: string;
  description: string;
  theme: Theme;
  accent: string;
  card_style: CardStyle;
  show_clock: number;
  logo: string;
  dark_bg_type: string;
  dark_bg_value: string;
  light_bg_type: string;
  light_bg_value: string;
  dark_overlay: number;
  light_overlay: number;
};

function mapSettings(row: SettingsRow): Settings {
  return {
    title: row.title,
    description: row.description,
    theme: row.theme,
    accent: row.accent,
    cardStyle: row.card_style,
    showClock: row.show_clock === 1,
    logo: row.logo,
    darkBgType: row.dark_bg_type,
    darkBgValue: row.dark_bg_value,
    lightBgType: row.light_bg_type,
    lightBgValue: row.light_bg_value,
    darkOverlay: row.dark_overlay,
    lightOverlay: row.light_overlay,
  };
}

export function findSettings(): Settings {
  db.prepare("INSERT OR IGNORE INTO settings (id) VALUES (1)").run();

  const row = db
    .prepare(
      `
      SELECT title, description, theme, accent, card_style, show_clock,
             logo, dark_bg_type, dark_bg_value, light_bg_type,
             light_bg_value, dark_overlay, light_overlay
      FROM settings
      WHERE id = 1
      `,
    )
    .get() as SettingsRow;

  return mapSettings(row);
}

export function updateSettings(settings: Settings): Settings {
  db.prepare(
    `
    INSERT INTO settings (
      id, title, description, theme, accent, card_style, show_clock,
      logo, dark_bg_type, dark_bg_value, light_bg_type,
      light_bg_value, dark_overlay, light_overlay
    )
    VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      description = excluded.description,
      theme = excluded.theme,
      accent = excluded.accent,
      card_style = excluded.card_style,
      show_clock = excluded.show_clock,
      logo = excluded.logo,
      dark_bg_type = excluded.dark_bg_type,
      dark_bg_value = excluded.dark_bg_value,
      light_bg_type = excluded.light_bg_type,
      light_bg_value = excluded.light_bg_value,
      dark_overlay = excluded.dark_overlay,
      light_overlay = excluded.light_overlay,
      updated_at = CURRENT_TIMESTAMP
    `,
  ).run(
    settings.title,
    settings.description,
    settings.theme,
    settings.accent,
    settings.cardStyle,
    settings.showClock ? 1 : 0,
    settings.logo,
    settings.darkBgType,
    settings.darkBgValue,
    settings.lightBgType,
    settings.lightBgValue,
    settings.darkOverlay,
    settings.lightOverlay,
  );

  return settings;
}
