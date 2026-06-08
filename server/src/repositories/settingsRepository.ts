import { db } from "../db/database";

export type Theme = "dark" | "light";
export type CardStyle = "glass" | "solid";
export type LayoutUnit = "%" | "px";
export type Language = "fr" | "en";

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
  shellWidthDesktop: number;
  shellWidthDesktopUnit: LayoutUnit;
  shellWidthTablet: number;
  shellWidthTabletUnit: LayoutUnit;
  shellWidthMobile: number;
  shellWidthMobileUnit: LayoutUnit;
  gridColumnsDesktop: number;
  gridColumnsTablet: number;
  gridColumnsMobile: number;
  cardMinWidth: number;
  language: Language;
  timeZone: string;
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
  shell_width_desktop: number;
  shell_width_desktop_unit: LayoutUnit;
  shell_width_tablet: number;
  shell_width_tablet_unit: LayoutUnit;
  shell_width_mobile: number;
  shell_width_mobile_unit: LayoutUnit;
  grid_columns_desktop: number;
  grid_columns_tablet: number;
  grid_columns_mobile: number;
  card_min_width: number;
  language: Language;
  time_zone: string;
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
    shellWidthDesktop: row.shell_width_desktop,
    shellWidthDesktopUnit: row.shell_width_desktop_unit,
    shellWidthTablet: row.shell_width_tablet,
    shellWidthTabletUnit: row.shell_width_tablet_unit,
    shellWidthMobile: row.shell_width_mobile,
    shellWidthMobileUnit: row.shell_width_mobile_unit,
    gridColumnsDesktop: row.grid_columns_desktop,
    gridColumnsTablet: row.grid_columns_tablet,
    gridColumnsMobile: row.grid_columns_mobile,
    cardMinWidth: row.card_min_width,
    language: row.language,
    timeZone: row.time_zone,
  };
}

export function findSettings(): Settings {
  db.prepare("INSERT OR IGNORE INTO settings (id) VALUES (1)").run();

  const row = db
    .prepare(
      `
      SELECT title, description, theme, accent, card_style, show_clock,
             logo, dark_bg_type, dark_bg_value, light_bg_type,
             light_bg_value, dark_overlay, light_overlay,
             shell_width_desktop, shell_width_desktop_unit,
             shell_width_tablet, shell_width_tablet_unit,
             shell_width_mobile, shell_width_mobile_unit,
             grid_columns_desktop, grid_columns_tablet, grid_columns_mobile,
             card_min_width, language, time_zone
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
      light_bg_value, dark_overlay, light_overlay,
      shell_width_desktop, shell_width_desktop_unit,
      shell_width_tablet, shell_width_tablet_unit,
      shell_width_mobile, shell_width_mobile_unit,
      grid_columns_desktop, grid_columns_tablet, grid_columns_mobile,
      card_min_width, language, time_zone
    )
    VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
      shell_width_desktop = excluded.shell_width_desktop,
      shell_width_desktop_unit = excluded.shell_width_desktop_unit,
      shell_width_tablet = excluded.shell_width_tablet,
      shell_width_tablet_unit = excluded.shell_width_tablet_unit,
      shell_width_mobile = excluded.shell_width_mobile,
      shell_width_mobile_unit = excluded.shell_width_mobile_unit,
      grid_columns_desktop = excluded.grid_columns_desktop,
      grid_columns_tablet = excluded.grid_columns_tablet,
      grid_columns_mobile = excluded.grid_columns_mobile,
      card_min_width = excluded.card_min_width,
      language = excluded.language,
      time_zone = excluded.time_zone,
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
    settings.shellWidthDesktop,
    settings.shellWidthDesktopUnit,
    settings.shellWidthTablet,
    settings.shellWidthTabletUnit,
    settings.shellWidthMobile,
    settings.shellWidthMobileUnit,
    settings.gridColumnsDesktop,
    settings.gridColumnsTablet,
    settings.gridColumnsMobile,
    settings.cardMinWidth,
    settings.language,
    settings.timeZone,
  );

  return settings;
}
