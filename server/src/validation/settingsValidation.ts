import { z } from "zod";
import type {
  LayoutUnit,
  Settings,
} from "../repositories/settingsRepository";
import {
  booleanSchema,
  enumSchema,
  integerInRange,
  nonEmptyString,
  numberInRange,
  optionalString,
  parseBody,
  parseValue,
  timeZoneSchema,
} from "./validation";

const themes = ["dark", "light"] as const;
const cardStyles = ["glass", "solid"] as const;
const layoutUnits = ["%", "px"] as const;
const languages = ["fr", "en"] as const;

const layoutUnitSchema = (fieldName: string) =>
  enumSchema(fieldName, layoutUnits);

const layoutWidthSchema = (fieldName: string) =>
  z.number({
    error: `Le champ "${fieldName}" doit être un nombre entre 10 et 2400`,
  }).int(`Le champ "${fieldName}" doit être un entier entre 10 et 2400`);

function validateLayoutWidth(
  value: number,
  unit: LayoutUnit,
  fieldName: string,
  context: z.RefinementCtx,
) {
  const [min, max] = unit === "%" ? [10, 100] : [320, 2400];
  if (value < min || value > max) {
    context.addIssue({
      code: "custom",
      path: [fieldName],
      message:
        `Le champ "${fieldName}" doit être un nombre entre ${min} et ${max}`,
    });
  }
}

const settingsSchema = z.object({
  shellWidthDesktopUnit: layoutUnitSchema("shellWidthDesktopUnit"),
  shellWidthTabletUnit: layoutUnitSchema("shellWidthTabletUnit"),
  shellWidthMobileUnit: layoutUnitSchema("shellWidthMobileUnit"),
  title: nonEmptyString("title"),
  description: nonEmptyString("description"),
  theme: enumSchema("theme", themes),
  accent: nonEmptyString("accent"),
  cardStyle: enumSchema("cardStyle", cardStyles),
  showClock: booleanSchema("showClock"),
  logo: optionalString("logo"),
  darkBgType: nonEmptyString("darkBgType"),
  darkBgValue: nonEmptyString("darkBgValue"),
  lightBgType: nonEmptyString("lightBgType"),
  lightBgValue: nonEmptyString("lightBgValue"),
  darkOverlay: numberInRange("darkOverlay", 0, 1),
  lightOverlay: numberInRange("lightOverlay", 0, 1),
  shellWidthDesktop: layoutWidthSchema("shellWidthDesktop"),
  shellWidthTablet: layoutWidthSchema("shellWidthTablet"),
  shellWidthMobile: layoutWidthSchema("shellWidthMobile"),
  gridColumnsDesktop: integerInRange("gridColumnsDesktop", 1, 20),
  gridColumnsTablet: integerInRange("gridColumnsTablet", 1, 20),
  gridColumnsMobile: integerInRange("gridColumnsMobile", 1, 20),
  cardMinWidth: integerInRange("cardMinWidth", 140, 400),
  language: enumSchema("language", languages),
  timeZone: timeZoneSchema("timeZone"),
}).superRefine((settings, context) => {
  validateLayoutWidth(
    settings.shellWidthDesktop,
    settings.shellWidthDesktopUnit,
    "shellWidthDesktop",
    context,
  );
  validateLayoutWidth(
    settings.shellWidthTablet,
    settings.shellWidthTabletUnit,
    "shellWidthTablet",
    context,
  );
  validateLayoutWidth(
    settings.shellWidthMobile,
    settings.shellWidthMobileUnit,
    "shellWidthMobile",
    context,
  );
});

export function parseSettings(body: unknown): Settings {
  return parseBody(settingsSchema, body);
}

export function parseTheme(value: unknown): Settings["theme"] {
  return parseValue(enumSchema("theme", themes), value);
}
