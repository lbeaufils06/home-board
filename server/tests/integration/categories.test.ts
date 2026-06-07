import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";

async function createPage(id = "home") {
  await request(app).post("/api/pages").send({
    id,
    name: "Accueil",
    position: 0,
  });
}

describe("API categories", () => {
  it("crée, liste, modifie et supprime une catégorie", async () => {
    await createPage();

    const category = {
      id: "tools",
      pageId: "home",
      name: "Outils",
      position: 0,
    };

    const createResponse = await request(app)
      .post("/api/categories")
      .send(category);

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.data).toEqual(category);

    const listResponse = await request(app)
      .get("/api/categories")
      .query({ pageId: "home" });

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data).toEqual([category]);

    const updateResponse = await request(app)
      .put("/api/categories/tools")
      .send({
        pageId: "home",
        name: "Mes outils",
        position: 2,
      });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data).toEqual({
      id: "tools",
      pageId: "home",
      name: "Mes outils",
      position: 2,
    });

    expect(
      (await request(app).delete("/api/categories/tools")).status,
    ).toBe(204);
    expect((await request(app).get("/api/categories")).body.data)
      .toEqual([]);
  });

  it("refuse une catégorie liée à une page absente", async () => {
    const response = await request(app)
      .post("/api/categories")
      .send({
        id: "tools",
        pageId: "missing",
        name: "Outils",
        position: 0,
      });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("PAGE_NOT_FOUND");
  });

  it("refuse un identifiant déjà utilisé", async () => {
    await createPage();
    const category = {
      id: "tools",
      pageId: "home",
      name: "Outils",
      position: 0,
    };

    await request(app).post("/api/categories").send(category);
    const response = await request(app)
      .post("/api/categories")
      .send(category);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe(
      "CATEGORY_ALREADY_EXISTS",
    );
  });

  it("valide les champs obligatoires", async () => {
    await createPage();

    const response = await request(app)
      .post("/api/categories")
      .send({
        id: "tools",
        pageId: "home",
        name: "",
        position: -1,
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_REQUEST");
  });

  it("retourne 404 pour une catégorie absente", async () => {
    await createPage();

    const updateResponse = await request(app)
      .put("/api/categories/missing")
      .send({
        pageId: "home",
        name: "Absente",
        position: 0,
      });
    const deleteResponse = await request(app)
      .delete("/api/categories/missing");

    expect(updateResponse.status).toBe(404);
    expect(updateResponse.body.error.code).toBe(
      "CATEGORY_NOT_FOUND",
    );
    expect(deleteResponse.status).toBe(404);
    expect(deleteResponse.body.error.code).toBe(
      "CATEGORY_NOT_FOUND",
    );
  });

  it("supprime les catégories avec leur page", async () => {
    await createPage();
    await request(app).post("/api/categories").send({
      id: "tools",
      pageId: "home",
      name: "Outils",
      position: 0,
    });

    await request(app).delete("/api/pages/home");

    expect((await request(app).get("/api/categories")).body.data)
      .toEqual([]);
  });
});
