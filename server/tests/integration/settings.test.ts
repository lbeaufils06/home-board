import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";

const settings = {
  title: "Mon accueil",
  description: "Mes services à portée de clic",
  theme: "light",
  accent: "a-green",
  cardStyle: "solid",
  showClock: false,
  logo: "/uploads/branding/logo.webp",
  darkBgType: "image",
  darkBgValue: "dark.jpg",
  lightBgType: "color",
  lightBgValue: "#ffffff",
  darkOverlay: 0.5,
  lightOverlay: 0.2,
  shellWidthDesktop: 1280,
  shellWidthDesktopUnit: "px",
  shellWidthTablet: 90,
  shellWidthTabletUnit: "%",
  shellWidthMobile: 640,
  shellWidthMobileUnit: "px",
  gridColumnsDesktop: 5,
  gridColumnsTablet: 3,
  gridColumnsMobile: 2,
  cardMinWidth: 210,
  language: "en",
  timeZone: "America/New_York",
};

describe("API settings", () => {
  it("retourne les réglages par défaut", async () => {
    const response = await request(app).get("/api/settings");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      title: "home-board",
      description: "Tableau de bord personnel",
      theme: "dark",
      accent: "a-blue",
      cardStyle: "glass",
      showClock: true,
      logo: "",
      darkBgType: "gradient",
      darkBgValue: "g-midnight",
      lightBgType: "gradient",
      lightBgValue: "lg-daylight",
      darkOverlay: 0.35,
      lightOverlay: 0.3,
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
    });
  });

  it("modifie tous les réglages", async () => {
    const updateResponse = await request(app)
      .put("/api/settings")
      .send(settings);

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data).toEqual(settings);

    const getResponse = await request(app).get("/api/settings");
    expect(getResponse.body.data).toEqual(settings);
  });

  it.each([
    [{ ...settings, title: "" }],
    [{ ...settings, description: "" }],
    [{ ...settings, theme: "blue" }],
    [{ ...settings, cardStyle: "transparent" }],
    [{ ...settings, showClock: 1 }],
    [{ ...settings, darkOverlay: -0.1 }],
    [{ ...settings, lightOverlay: 1.1 }],
    [{ ...settings, shellWidthDesktop: 319 }],
    [{ ...settings, shellWidthDesktopUnit: "rem" }],
    [{ ...settings, shellWidthTablet: 100.5 }],
    [{ ...settings, shellWidthMobile: 2401 }],
    [{ ...settings, gridColumnsDesktop: 0 }],
    [{ ...settings, gridColumnsTablet: 2.5 }],
    [{ ...settings, gridColumnsMobile: 21 }],
    [{ ...settings, cardMinWidth: 139 }],
    [{ ...settings, cardMinWidth: 400.5 }],
    [{ ...settings, language: "de" }],
    [{ ...settings, timeZone: "Mars/Olympus" }],
  ])("refuse les réglages invalides : %o", async (body) => {
    const response = await request(app)
      .put("/api/settings")
      .send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_REQUEST");
  });

  it("télécharge une image de fond", async () => {
    const image = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);

    const response = await request(app)
      .post("/api/settings/background?theme=dark")
      .set("Content-Type", "image/png")
      .send(image);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.url).toMatch(
      /^\/uploads\/backgrounds\/background-dark\.png\?v=\d+$/,
    );

    const imageResponse = await request(app)
      .get(response.body.data.url);

    expect(imageResponse.status).toBe(200);
    expect(imageResponse.headers["content-type"]).toContain("image/png");
  });

  it("refuse un fichier qui n'est pas une image", async () => {
    const response = await request(app)
      .post("/api/settings/background?theme=light")
      .set("Content-Type", "text/plain")
      .send("not an image");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_REQUEST");
  });

  it("télécharge un logo", async () => {
    const image = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);

    const response = await request(app)
      .post("/api/settings/logo")
      .set("Content-Type", "image/png")
      .send(image);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.url).toMatch(
      /^\/uploads\/branding\/logo\.png\?v=\d+$/,
    );

    const imageResponse = await request(app).get(response.body.data.url);

    expect(imageResponse.status).toBe(200);
    expect(imageResponse.headers["content-type"]).toContain("image/png");
  });

  it("refuse un logo qui n'est pas une image", async () => {
    const response = await request(app)
      .post("/api/settings/logo")
      .set("Content-Type", "text/plain")
      .send("not an image");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_REQUEST");
  });
});
