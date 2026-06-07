import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";

describe("API pages", () => {
  it("retourne une liste vide au démarrage", async () => {
    const response = await request(app).get("/api/pages");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: [],
    });
  });

  it("crée puis liste une page", async () => {
    const page = {
      id: "home",
      name: "Accueil",
      position: 0,
    };

    const createResponse = await request(app)
      .post("/api/pages")
      .send(page);

    expect(createResponse.status).toBe(201);
    expect(createResponse.body).toEqual({
      success: true,
      data: page,
    });

    const listResponse = await request(app).get("/api/pages");

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data).toEqual([page]);
  });

  it("trie les pages par position", async () => {
    await request(app).post("/api/pages").send({
      id: "second",
      name: "Deuxième",
      position: 2,
    });
    await request(app).post("/api/pages").send({
      id: "first",
      name: "Première",
      position: 1,
    });

    const response = await request(app).get("/api/pages");

    expect(response.body.data.map((page: { id: string }) => page.id))
      .toEqual(["first", "second"]);
  });

  it("modifie une page", async () => {
    await request(app).post("/api/pages").send({
      id: "home",
      name: "Accueil",
      position: 0,
    });

    const response = await request(app)
      .put("/api/pages/home")
      .send({
        name: "Maison",
        position: 2,
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: {
        id: "home",
        name: "Maison",
        position: 2,
      },
    });
  });

  it("supprime une page", async () => {
    await request(app).post("/api/pages").send({
      id: "home",
      name: "Accueil",
      position: 0,
    });

    const deleteResponse = await request(app)
      .delete("/api/pages/home");

    expect(deleteResponse.status).toBe(204);
    expect(deleteResponse.text).toBe("");

    const listResponse = await request(app).get("/api/pages");
    expect(listResponse.body.data).toEqual([]);
  });

  it("refuse un identifiant déjà utilisé", async () => {
    const page = {
      id: "home",
      name: "Accueil",
      position: 0,
    };

    await request(app).post("/api/pages").send(page);
    const response = await request(app).post("/api/pages").send(page);

    expect(response.status).toBe(409);
    expect(response.body.error).toMatchObject({
      status: 409,
      code: "PAGE_ALREADY_EXISTS",
    });
  });

  it.each([
    [{ id: "", name: "Accueil", position: 0 }],
    [{ id: "home", name: "", position: 0 }],
    [{ id: "home", name: "Accueil", position: -1 }],
    [{ id: "home", name: "Accueil", position: 1.5 }],
  ])("refuse une page invalide : %o", async (body) => {
    const response = await request(app).post("/api/pages").send(body);

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      status: 400,
      code: "INVALID_REQUEST",
    });
  });

  it("retourne 404 pour la modification d'une page absente", async () => {
    const response = await request(app)
      .put("/api/pages/missing")
      .send({
        name: "Absente",
        position: 0,
      });

    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({
      status: 404,
      code: "PAGE_NOT_FOUND",
    });
  });

  it("retourne 404 pour la suppression d'une page absente", async () => {
    const response = await request(app)
      .delete("/api/pages/missing");

    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({
      status: 404,
      code: "PAGE_NOT_FOUND",
    });
  });
});
