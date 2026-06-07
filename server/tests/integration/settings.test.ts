import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";

const settings = {
  title: "Mon accueil",
  theme: "light",
  accent: "a-green",
  cardStyle: "solid",
  showClock: false,
  darkBgType: "image",
  darkBgValue: "dark.jpg",
  lightBgType: "color",
  lightBgValue: "#ffffff",
  darkOverlay: 0.5,
  lightOverlay: 0.2,
};

describe("API settings", () => {
  it("retourne les réglages par défaut", async () => {
    const response = await request(app).get("/api/settings");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      title: "home-board",
      theme: "dark",
      accent: "a-blue",
      cardStyle: "glass",
      showClock: true,
      darkBgType: "gradient",
      darkBgValue: "g-midnight",
      lightBgType: "gradient",
      lightBgValue: "lg-daylight",
      darkOverlay: 0.35,
      lightOverlay: 0.3,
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
    [{ ...settings, theme: "blue" }],
    [{ ...settings, cardStyle: "transparent" }],
    [{ ...settings, showClock: 1 }],
    [{ ...settings, darkOverlay: -0.1 }],
    [{ ...settings, lightOverlay: 1.1 }],
  ])("refuse les réglages invalides : %o", async (body) => {
    const response = await request(app)
      .put("/api/settings")
      .send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_REQUEST");
  });
});
