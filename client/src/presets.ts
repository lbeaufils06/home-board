import type { Settings } from "@/types";
import { resolveAssetUrl } from "@/api";

export const accents = [
  { id: "a-blue", name: "Bleu", css: "oklch(0.68 0.16 245)" },
  { id: "a-indigo", name: "Indigo", css: "oklch(0.60 0.17 275)" },
  { id: "a-violet", name: "Violet", css: "oklch(0.68 0.16 295)" },
  { id: "a-magenta", name: "Magenta", css: "oklch(0.68 0.20 340)" },
  { id: "a-rose", name: "Rose", css: "oklch(0.70 0.16 15)" },
  { id: "a-red", name: "Rouge", css: "oklch(0.64 0.20 28)" },
  { id: "a-orange", name: "Orange", css: "oklch(0.72 0.17 55)" },
  { id: "a-amber", name: "Ambre", css: "oklch(0.78 0.15 75)" },
  { id: "a-lime", name: "Lime", css: "oklch(0.80 0.16 125)" },
  { id: "a-green", name: "Vert", css: "oklch(0.74 0.15 155)" },
  { id: "a-teal", name: "Turquoise", css: "oklch(0.72 0.12 185)" },
  { id: "a-cyan", name: "Cyan", css: "oklch(0.74 0.13 200)" },
] as const;

export const backgrounds = {
  dark: [
    { id: "g-midnight", name: "Midnight", css: "radial-gradient(120% 120% at 80% 0%, #16233b 0%, #0a0f1a 55%, #05070d 100%)" },
    { id: "g-nebula", name: "Nebula", css: "radial-gradient(130% 130% at 20% 10%, #3a1c5e 0%, #1a1136 45%, #0a0814 100%)" },
    { id: "g-forest", name: "Forest", css: "radial-gradient(120% 120% at 70% 20%, #103a32 0%, #0a201d 55%, #060f0d 100%)" },
    { id: "g-ember", name: "Ember", css: "radial-gradient(120% 120% at 50% 0%, #3a1b1b 0%, #1d1012 50%, #0c0708 100%)" },
    { id: "g-slate", name: "Slate", css: "linear-gradient(160deg, #1c1f26 0%, #11141a 60%, #0a0c10 100%)" },
    { id: "g-aurora", name: "Aurora", css: "linear-gradient(135deg, #07111f 0%, #0e2a3a 40%, #16203f 70%, #2a1740 100%)" },
  ],
  light: [
    { id: "lg-daylight", name: "Daylight", css: "radial-gradient(120% 120% at 80% 0%, #eef3fb 0%, #e2e9f4 60%, #dae3f0 100%)" },
    { id: "lg-linen", name: "Linen", css: "linear-gradient(160deg, #f6f3ec 0%, #ece5d8 100%)" },
    { id: "lg-sky", name: "Sky", css: "radial-gradient(120% 120% at 20% 10%, #eaf3fd 0%, #dae8f8 55%, #cfe0f3 100%)" },
    { id: "lg-mint", name: "Mint", css: "linear-gradient(160deg, #edf5f1 0%, #dcece5 100%)" },
    { id: "lg-blush", name: "Blush", css: "linear-gradient(160deg, #f8eff1 0%, #efe2e8 100%)" },
    { id: "lg-pearl", name: "Pearl", css: "linear-gradient(160deg, #f4f5f7 0%, #e7ebf1 100%)" },
  ],
} as const;

const fallbackTimeZones = [
  "Europe/Paris",
  "Europe/London",
  "Europe/Berlin",
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Toronto",
  "America/Sao_Paulo",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Shanghai",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Pacific/Auckland",
] as const;

const intlWithTimeZones = Intl as typeof Intl & {
  supportedValuesOf?: (key: "timeZone") => string[];
};

export const timeZones = intlWithTimeZones.supportedValuesOf?.("timeZone")
  ?? [...fallbackTimeZones];

// Logo livré avec l'app (client/public/logo.png), utilisé pour le header et le
// favicon tant qu'aucun logo personnalisé n'a été enregistré dans les réglages.
export const defaultLogo = "/logo.png";

export const defaultSettings: Settings = {
  title: "home-board", description: "Tableau de bord personnel",
  theme: "dark", accent: "a-blue",
  cardStyle: "glass", showClock: true,
  logo: "",
  darkBgType: "gradient", darkBgValue: "g-midnight",
  lightBgType: "gradient", lightBgValue: "lg-daylight",
  darkOverlay: 0.35, lightOverlay: 0.3,
  shellWidthDesktop: 1180, shellWidthDesktopUnit: "px",
  shellWidthTablet: 100, shellWidthTabletUnit: "%",
  shellWidthMobile: 100, shellWidthMobileUnit: "%",
  gridColumnsDesktop: 5, gridColumnsTablet: 4, gridColumnsMobile: 2,
  cardMinWidth: 160,
  language: "fr",
  timeZone: "Europe/Paris",
};

export function getBackground(settings: Settings): string {
  const theme = settings.theme;
  const value = theme === "dark" ? settings.darkBgValue : settings.lightBgValue;
  const type = theme === "dark" ? settings.darkBgType : settings.lightBgType;
  if (type === "image") {
    return `url("${resolveAssetUrl(value)}")`;
  }
  return backgrounds[theme].find((item) => item.id === value)?.css
    ?? backgrounds[theme][0].css;
}
