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
      deepLink: null,
      deepLinkScope: null,
    });
  });

  it("accepte les schémas personnalisés d'applications", () => {
    const customUrls = [
      "obsidian://open?vault=Notes",
      "notion://space/abc123",
      "vscode://file/proj/main.ts",
      "steam://run/12345",
      "mailto:test@example.com",
      "tel:+33612345678",
    ];
    for (const url of customUrls) {
      const result = parseLinkCreate({
        id: "link-1",
        categoryId: "category-1",
        title: "Custom",
        description: null,
        url,
        domain: null,
        icon: null,
        position: 0,
      });
      expect(result.url).toBe(url);
    }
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
  ])("rejette une URL au schéma dangereux %s", (url) => {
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
        message: 'Le champ "url" utilise un schéma non autorisé',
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

  it("accepte un deep link avec ses appareils cibles", () => {
    const result = parseLinkCreate({
      ...baseLink,
      deepLink: "obsidian://open?vault=Notes",
      deepLinkScope: ["mobile", "tablet"],
    });
    expect(result.deepLink).toBe("obsidian://open?vault=Notes");
    expect(result.deepLinkScope).toEqual(["mobile", "tablet"]);
  });

  it("met deepLink et deepLinkScope à null par défaut", () => {
    const result = parseLinkCreate(baseLink);
    expect(result.deepLink).toBeNull();
    expect(result.deepLinkScope).toBeNull();
  });

  it.each([
    [undefined],
    [[]],
  ])("rejette un deep link sans appareil cible (scope %s)", (scope) => {
    expect(() => parseLinkCreate({
      ...baseLink,
      deepLink: "obsidian://open?vault=Notes",
      deepLinkScope: scope,
    })).toThrowError(
      expect.objectContaining<AppError>({
        name: "AppError",
        statusCode: 400,
        code: "INVALID_REQUEST",
      }),
    );
  });

  it("rejette un deep link au schéma dangereux", () => {
    expect(() => parseLinkCreate({
      ...baseLink,
      deepLink: "javascript:alert(1)",
      deepLinkScope: ["mobile"],
    })).toThrowError(
      expect.objectContaining<AppError>({
        name: "AppError",
        statusCode: 400,
        code: "INVALID_REQUEST",
        message: 'Le champ "url" utilise un schéma non autorisé',
      }),
    );
  });

  it("rejette un appareil cible inconnu", () => {
    expect(() => parseLinkCreate({
      ...baseLink,
      deepLink: "obsidian://open",
      deepLinkScope: ["watch"],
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
