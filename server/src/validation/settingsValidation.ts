import type { Settings } from "../repositories/settingsRepository";
import {
  readBoolean,
  readEnum,
  readIntegerInRange,
  readNonEmptyString,
  readNumberInRange,
  readObject,
  readOptionalString,
  readTimeZone,
} from "./validation";

const themes = ["dark", "light"] as const;
const cardStyles = ["glass", "solid"] as const;
const layoutUnits = ["%", "px"] as const;
const languages = ["fr", "en"] as const;

function readLayoutWidth(
  value: unknown,
  unit: "%" | "px",
  fieldName: string,
): number {
  return unit === "%"
    ? readIntegerInRange(value, fieldName, 10, 100)
    : readIntegerInRange(value, fieldName, 320, 2400);
}

export function parseSettings(body: unknown): Settings {
  const data = readObject(body);
  const shellWidthDesktopUnit = readEnum(
    data.shellWidthDesktopUnit,
    "shellWidthDesktopUnit",
    layoutUnits,
  );
  const shellWidthTabletUnit = readEnum(
    data.shellWidthTabletUnit,
    "shellWidthTabletUnit",
    layoutUnits,
  );
  const shellWidthMobileUnit = readEnum(
    data.shellWidthMobileUnit,
    "shellWidthMobileUnit",
    layoutUnits,
  );

  return {
    title: readNonEmptyString(data.title, "title"),
    description: readNonEmptyString(data.description, "description"),
    theme: readEnum(data.theme, "theme", themes),
    accent: readNonEmptyString(data.accent, "accent"),
    cardStyle: readEnum(data.cardStyle, "cardStyle", cardStyles),
    showClock: readBoolean(data.showClock, "showClock"),
    logo: readOptionalString(data.logo, "logo"),
    darkBgType: readNonEmptyString(data.darkBgType, "darkBgType"),
    darkBgValue: readNonEmptyString(data.darkBgValue, "darkBgValue"),
    lightBgType: readNonEmptyString(data.lightBgType, "lightBgType"),
    lightBgValue: readNonEmptyString(data.lightBgValue, "lightBgValue"),
    darkOverlay: readNumberInRange(
      data.darkOverlay,
      "darkOverlay",
      0,
      1,
    ),
    lightOverlay: readNumberInRange(
      data.lightOverlay,
      "lightOverlay",
      0,
      1,
    ),
    shellWidthDesktop: readLayoutWidth(
      data.shellWidthDesktop,
      shellWidthDesktopUnit,
      "shellWidthDesktop",
    ),
    shellWidthDesktopUnit,
    shellWidthTablet: readLayoutWidth(
      data.shellWidthTablet,
      shellWidthTabletUnit,
      "shellWidthTablet",
    ),
    shellWidthTabletUnit,
    shellWidthMobile: readLayoutWidth(
      data.shellWidthMobile,
      shellWidthMobileUnit,
      "shellWidthMobile",
    ),
    shellWidthMobileUnit,
    gridColumnsDesktop: readIntegerInRange(
      data.gridColumnsDesktop,
      "gridColumnsDesktop",
      1,
      8,
    ),
    gridColumnsTablet: readIntegerInRange(
      data.gridColumnsTablet,
      "gridColumnsTablet",
      1,
      8,
    ),
    gridColumnsMobile: readIntegerInRange(
      data.gridColumnsMobile,
      "gridColumnsMobile",
      1,
      8,
    ),
    cardMinWidth: readIntegerInRange(
      data.cardMinWidth,
      "cardMinWidth",
      140,
      400,
    ),
    language: readEnum(data.language, "language", languages),
    timeZone: readTimeZone(data.timeZone, "timeZone"),
  };
}
