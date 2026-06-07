import type { Settings } from "../repositories/settingsRepository";
import {
  readBoolean,
  readEnum,
  readNonEmptyString,
  readNumberInRange,
  readObject,
  readOptionalString,
} from "./validation";

const themes = ["dark", "light"] as const;
const cardStyles = ["glass", "solid"] as const;

export function parseSettings(body: unknown): Settings {
  const data = readObject(body);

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
  };
}
