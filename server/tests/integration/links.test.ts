import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";

async function createCategory() {
  await request(app).post("/api/pages").send({
    id: "home",
    name: "Accueil",
    position: 0,
  });
  await request(app).post("/api/categories").send({
    id: "tools",
    pageId: "home",
    name: "Outils",
    position: 0,
  });
}

const link = {
  id: "github",
  categoryId: "tools",
  title: "GitHub",
  description: "Dépôts de code",
  url: "https://github.com",
  domain: "github.com",
  icon: "github",
  position: 0,
};

describe("API links", () => {
  it("crée, liste, modifie et supprime un lien", async () => {
    await createCategory();

    const createResponse = await request(app)
      .post("/api/links")
      .send(link);

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.data).toEqual(link);

    const listResponse = await request(app)
      .get("/api/links")
      .query({ categoryId: "tools" });

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data).toEqual([link]);

    const updateResponse = await request(app)
      .put("/api/links/github")
      .send({
        ...link,
        id: undefined,
        title: "GitHub personnel",
        description: null,
        domain: null,
        icon: null,
        position: 3,
      });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data).toEqual({
      ...link,
      title: "GitHub personnel",
      description: null,
      domain: null,
      icon: null,
      position: 3,
    });

    expect((await request(app).delete("/api/links/github")).status)
      .toBe(204);
    expect((await request(app).get("/api/links")).body.data)
      .toEqual([]);
  });

  it("accepte les champs facultatifs absents", async () => {
    await createCategory();

    const response = await request(app)
      .post("/api/links")
      .send({
        id: "docs",
        categoryId: "tools",
        title: "Documentation",
        url: "https://example.com/docs",
        position: 1,
      });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      description: null,
      domain: null,
      icon: null,
    });
  });

  it("refuse un lien lié à une catégorie absente", async () => {
    const response = await request(app)
      .post("/api/links")
      .send(link);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("CATEGORY_NOT_FOUND");
  });

  it("refuse un identifiant déjà utilisé", async () => {
    await createCategory();
    await request(app).post("/api/links").send(link);

    const response = await request(app)
      .post("/api/links")
      .send(link);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("LINK_ALREADY_EXISTS");
  });

  it.each([
    ["ftp://example.com"],
    ["not-an-url"],
  ])("refuse l'URL invalide %s", async (url) => {
    await createCategory();

    const response = await request(app)
      .post("/api/links")
      .send({
        ...link,
        url,
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_REQUEST");
  });

  it("retourne 404 pour un lien absent", async () => {
    await createCategory();

    const updateResponse = await request(app)
      .put("/api/links/missing")
      .send({
        ...link,
        id: undefined,
      });
    const deleteResponse = await request(app)
      .delete("/api/links/missing");

    expect(updateResponse.status).toBe(404);
    expect(updateResponse.body.error.code).toBe("LINK_NOT_FOUND");
    expect(deleteResponse.status).toBe(404);
    expect(deleteResponse.body.error.code).toBe("LINK_NOT_FOUND");
  });

  it("supprime les liens avec leur catégorie", async () => {
    await createCategory();
    await request(app).post("/api/links").send(link);

    await request(app).delete("/api/categories/tools");

    expect((await request(app).get("/api/links")).body.data)
      .toEqual([]);
  });
});
