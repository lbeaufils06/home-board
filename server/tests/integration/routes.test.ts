import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";

describe("Routes générales", () => {
  it("retourne l'état du serveur", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: {
        status: "UP",
      },
    });
  });

  it("retourne une erreur JSON pour une route inconnue", async () => {
    const response = await request(app).get("/api/inconnue");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      error: {
        status: 404,
        code: "ROUTE_NOT_FOUND",
        message: "Route introuvable",
      },
    });
  });

  it("retourne une erreur JSON pour un corps JSON invalide", async () => {
    const response = await request(app)
      .post("/api/pages")
      .set("Content-Type", "application/json")
      .send("{");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      error: {
        status: 400,
        code: "INVALID_REQUEST",
        message: "Le corps de la requête contient un JSON invalide",
      },
    });
  });
});
