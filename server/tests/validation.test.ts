import { describe, expect, it } from "vitest";
import { AppError } from "../src/errors/AppError";
import { parseLinkCreate, parseRemoteImageUrl } from "../src/validation/linkValidation";
import { parseSettings } from "../src/validation/settingsValidation";

const validSettings = {
  title: "Home",
  description: "Mes liens",
  theme: "dark",
  accent: "blue",
  cardStyle: "glass",
  showClock: true,
  logo: "",
  darkBgType: "gradient",
  darkBgValue: "midnight",
  lightBgType: "gradient",
  lightBgValue: "cloud",
  darkOverlay: 0.7,
  lightOverlay: 0.2,
  shellWidthDesktop: 1180,
  shellWidthDesktopUnit: "px",
  shellWidthTablet: 100,
  shellWidthTabletUnit: "%",
  shellWidthMobile: 100,
  shellWidthMobileUnit: "%",
  gridColumnsDesktop: 5,
  gridColumnsTablet: 4,
  gridColumnsMobile: 2,
  cardMinWidth: 160,
  language: "fr",
  timeZone: "Europe/Paris",
};

describe("validation Zod", () => {
  it("nettoie les chaînes et ignore les champs inconnus", () => {
    expect(parseLinkCreate({
      id: " link-1 ",
      categoryId: " category-1 ",
      title: " Exemple ",
      description: "",
      url: " https://example.com ",
      domain: null,
      icon: undefined,
      position: 0,
      ignored: "value",
    })).toEqual({
      id: "link-1",
      categoryId: "category-1",
      title: "Exemple",
      description: null,
      url: "https://example.com",
      domain: null,
      icon: null,
      position: 0,
      deepLinks: [],
    });
  });

  it.each([
    ["obsidian://open?vault=Notes"],
    ["notion://space/abc123"],
    ["mailto:test@example.com"],
    ["tel:+33612345678"],
  ])("refuse un schéma applicatif dans l'URL web %s", (url) => {
    expect(() => parseLinkCreate({
      id: "link-1",
      categoryId: "category-1",
      title: "Custom",
      description: null,
      url,
      domain: null,
      icon: null,
      position: 0,
    })).toThrowError(
      expect.objectContaining<AppError>({
        name: "AppError",
        statusCode: 400,
        code: "INVALID_REQUEST",
        message: 'Le champ "url" doit utiliser HTTP ou HTTPS',
      }),
    );
  });

  it("rejette une URL sans schéma", () => {
    expect(() => parseLinkCreate({
      id: "link-1",
      categoryId: "category-1",
      title: "Exemple",
      description: null,
      url: "example.com",
      domain: null,
      icon: null,
      position: 0,
    })).toThrowError(
      expect.objectContaining<AppError>({
        name: "AppError",
        statusCode: 400,
        code: "INVALID_REQUEST",
        message: 'Le champ "url" doit contenir une URL valide',
      }),
    );
  });

  it.each([
    ["javascript:alert(1)"],
    ["JavaScript:alert(document.cookie)"],
    ["data:text/html,<script>alert(1)</script>"],
    ["vbscript:msgbox(1)"],
  ])("rejette une URL web au schéma dangereux %s", (url) => {
    expect(() => parseLinkCreate({
      id: "link-1",
      categoryId: "category-1",
      title: "Exemple",
      description: null,
      url,
      domain: null,
      icon: null,
      position: 0,
    })).toThrowError(
      expect.objectContaining<AppError>({
        name: "AppError",
        statusCode: 400,
        code: "INVALID_REQUEST",
        message: 'Le champ "url" doit utiliser HTTP ou HTTPS',
      }),
    );
  });

  it("rejette une URL d'image non HTTP(S)", () => {
    expect(() => parseRemoteImageUrl("ftp://img.test/logo.png")).toThrowError(
      expect.objectContaining<AppError>({
        name: "AppError",
        statusCode: 400,
        code: "INVALID_REQUEST",
        message: 'Le champ "url" doit utiliser HTTP ou HTTPS',
      }),
    );
    expect(() => parseRemoteImageUrl("obsidian://open?vault=Notes")).toThrowError(
      expect.objectContaining<AppError>({
        name: "AppError",
        statusCode: 400,
        code: "INVALID_REQUEST",
        message: 'Le champ "url" doit utiliser HTTP ou HTTPS',
      }),
    );
  });

  const baseLink = {
    id: "link-1",
    categoryId: "category-1",
    title: "Exemple",
    description: null,
    url: "https://example.com",
    domain: null,
    icon: null,
    position: 0,
  };

  it("accepte plusieurs deep links avec leurs appareils cibles", () => {
    const result = parseLinkCreate({
      ...baseLink,
      deepLinks: [
        { url: "obsidian://open?vault=Notes", devices: ["android"] },
        { url: "obsidian://open?vault=Desktop", devices: ["desktop"] },
      ],
    });
    expect(result.deepLinks).toEqual([
      { url: "obsidian://open?vault=Notes", devices: ["android"] },
      { url: "obsidian://open?vault=Desktop", devices: ["desktop"] },
    ]);
  });

  it("met deepLinks à un tableau vide par défaut", () => {
    const result = parseLinkCreate(baseLink);
    expect(result.deepLinks).toEqual([]);
  });

  it("rejette un deep link sans appareil cible", () => {
    expect(() => parseLinkCreate({
      ...baseLink,
      deepLinks: [{ url: "obsidian://open?vault=Notes", devices: [] }],
    })).toThrowError(
      expect.objectContaining<AppError>({
        name: "AppError",
        statusCode: 400,
        code: "INVALID_REQUEST",
      }),
    );
  });

  it.each([
    ["mailto:test@example.com"],
    ["tel:+33612345678"],
    ["homeassistant://navigate/lovelace"],
  ])("accepte les protocoles d'application comme deep link %s", (deepLink) => {
    const result = parseLinkCreate({
      ...baseLink,
      deepLinks: [{ url: deepLink, devices: ["android"] }],
    });
    expect(result.deepLinks[0].url).toBe(deepLink);
  });

  it.each([
    ["https://example.com"],
    ["http://example.com"],
  ])("refuse une URL web comme deep link %s", (deepLink) => {
    expect(() => parseLinkCreate({
      ...baseLink,
      deepLinks: [{ url: deepLink, devices: ["android"] }],
    })).toThrowError(
      expect.objectContaining<AppError>({
        name: "AppError",
        statusCode: 400,
        code: "INVALID_REQUEST",
        message:
          'Le champ "deepLink" doit utiliser un protocole d\'application (ex. obsidian://), pas http(s)',
      }),
    );
  });

  it("rejette un deep link au schéma dangereux", () => {
    expect(() => parseLinkCreate({
      ...baseLink,
      deepLinks: [{ url: "javascript:alert(1)", devices: ["android"] }],
    })).toThrowError(
      expect.objectContaining<AppError>({
        name: "AppError",
        statusCode: 400,
        code: "INVALID_REQUEST",
        message: 'Le champ "deepLink" utilise un schéma non autorisé',
      }),
    );
  });

  it.each(["mobile", "tablet", "watch"])("rejette l'appareil cible %s", (device) => {
    expect(() => parseLinkCreate({
      ...baseLink,
      deepLinks: [{ url: "obsidian://open", devices: [device] }],
    })).toThrowError(
      expect.objectContaining<AppError>({
        name: "AppError",
        statusCode: 400,
        code: "INVALID_REQUEST",
      }),
    );
  });

  it("rejette deux deep links ciblant le même appareil", () => {
    expect(() => parseLinkCreate({
      ...baseLink,
      deepLinks: [
        { url: "obsidian://first", devices: ["android"] },
        { url: "obsidian://second", devices: ["android"] },
      ],
    })).toThrowError(
      expect.objectContaining<AppError>({
        name: "AppError",
        statusCode: 400,
        code: "INVALID_REQUEST",
      }),
    );
  });

  it("applique la plage correspondant à l'unité de largeur", () => {
    expect(() => parseSettings({
      ...validSettings,
      shellWidthDesktop: 150,
      shellWidthDesktopUnit: "%",
    })).toThrowError(
      expect.objectContaining<AppError>({
        name: "AppError",
        statusCode: 400,
        code: "INVALID_REQUEST",
        message:
          'Le champ "shellWidthDesktop" doit être un nombre entre 10 et 100',
      }),
    );
  });

  it("rejette un fuseau horaire IANA invalide", () => {
    expect(() => parseSettings({
      ...validSettings,
      timeZone: "Europe/Inconnue",
    })).toThrowError(
      expect.objectContaining<AppError>({
        name: "AppError",
        statusCode: 400,
        code: "INVALID_REQUEST",
        message:
          'Le champ "timeZone" doit être un fuseau horaire IANA valide',
      }),
    );
  });
});
