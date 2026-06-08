import { describe, expect, it } from "vitest";
import { AppError } from "../src/errors/AppError";
import { parseLinkCreate } from "../src/validation/linkValidation";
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
    });
  });

  it("rejette les protocoles de lien non HTTP", () => {
    expect(() => parseLinkCreate({
      id: "link-1",
      categoryId: "category-1",
      title: "Exemple",
      description: null,
      url: "ftp://example.com",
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

  it("applique la plage correspondant à l’unité de largeur", () => {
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
