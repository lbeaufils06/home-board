import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import app from "../../src/app";
import { db } from "../../src/db/database";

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
  deepLinks: [],
};

describe("API links", () => {
  async function uploadIcon(id: string) {
    const response = await request(app)
      .post(`/api/links/${id}/icon`)
      .set("Content-Type", "image/webp")
      .send(Buffer.from([0x52, 0x49, 0x46, 0x46]));

    expect(response.status).toBe(201);
    expect(response.body.data.url).toMatch(
      new RegExp(`^/uploads/icons/link-${id}-[a-f0-9-]+\\.webp$`),
    );

    return response.body.data.url as string;
  }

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
    ["not-an-url"],
    ["example.com"],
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

  it.each([
    ["obsidian://open?vault=Notes"],
    ["mailto:test@example.com"],
    ["tel:+33612345678"],
  ])("refuse un schéma applicatif dans l'URL web %s", async (url) => {
    await createCategory();

    const response = await request(app)
      .post("/api/links")
      .send({ ...link, url });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_REQUEST");
  });

  it("refuse une URL web comme deep link", async () => {
    await createCategory();

    const response = await request(app)
      .post("/api/links")
      .send({
        ...link,
        deepLinks: [{ url: "https://example.com", devices: ["android"] }],
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_REQUEST");
  });

  it("persiste un deep link et ses appareils cibles", async () => {
    await createCategory();

    const createResponse = await request(app)
      .post("/api/links")
      .send({
        ...link,
        deepLinks: [
          { url: "homeassistant://navigate/lovelace", devices: ["android"] },
          { url: "homeassistant://navigate/ios", devices: ["ios"] },
        ],
      });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.data.deepLinks).toEqual([
      { url: "homeassistant://navigate/lovelace", devices: ["android"] },
      { url: "homeassistant://navigate/ios", devices: ["ios"] },
    ]);

    const listResponse = await request(app)
      .get("/api/links")
      .query({ categoryId: "tools" });

    expect(listResponse.body.data[0].deepLinks).toEqual([
      { url: "homeassistant://navigate/lovelace", devices: ["android"] },
      { url: "homeassistant://navigate/ios", devices: ["ios"] },
    ]);
  });

  it("ignore les deep links invalides stockés en base", async () => {
    await createCategory();
    db.prepare(`
      INSERT INTO links (
        id, category_id, title, description, url, domain, icon, position, deep_links
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      "corrupt",
      "tools",
      "Corrupt",
      null,
      "https://example.com",
      "example.com",
      null,
      0,
      JSON.stringify([
        { url: "javascript:alert(1)", devices: ["android"] },
        { url: "obsidian://open", devices: ["watch"] },
      ]),
    );

    const response = await request(app).get("/api/links");
    expect(response.body.data[0].deepLinks).toEqual([]);
  });

  it("refuse un deep link sans appareil cible", async () => {
    await createCategory();

    const response = await request(app)
      .post("/api/links")
      .send({ ...link, deepLinks: [{ url: "obsidian://open", devices: [] }] });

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

  it("télécharge et sert une icône de lien", async () => {
    const icon = await uploadIcon("github");
    const response = await request(app).get(icon);

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("image/webp");
  });

  it("supprime l'icône avec la carte lien", async () => {
    await createCategory();
    const icon = await uploadIcon("github");

    await request(app).post("/api/links").send({ ...link, icon });
    expect((await request(app).get(icon)).status).toBe(200);

    expect((await request(app).delete("/api/links/github")).status)
      .toBe(204);
    expect((await request(app).get(icon)).status).toBe(404);
  });

  it("permet de retirer l'icône pendant l'édition", async () => {
    await createCategory();
    const icon = await uploadIcon("github");
    await request(app).post("/api/links").send({ ...link, icon });

    const deleteResponse = await request(app)
      .delete("/api/links/github/icon")
      .query({ url: icon });

    expect(deleteResponse.status).toBe(204);
    expect((await request(app).get(icon)).status).toBe(404);

    const linksResponse = await request(app).get("/api/links");
    expect(linksResponse.body.data[0].icon).toBeNull();
  });

  it("supprime l'ancienne icône après remplacement", async () => {
    await createCategory();
    const firstIcon = await uploadIcon("github");
    await request(app).post("/api/links").send({
      ...link,
      icon: firstIcon,
    });

    const secondIcon = await uploadIcon("github");
    await request(app).put("/api/links/github").send({
      ...link,
      id: undefined,
      icon: secondIcon,
    });

    expect((await request(app).get(firstIcon)).status).toBe(404);
    expect((await request(app).get(secondIcon)).status).toBe(200);
  });

  it("supprime l'icône avec la catégorie", async () => {
    await createCategory();
    const icon = await uploadIcon("github");
    await request(app).post("/api/links").send({ ...link, icon });

    await request(app).delete("/api/categories/tools");

    expect((await request(app).get(icon)).status).toBe(404);
  });

  describe("GET /api/links/icon-source", () => {
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("relaie une image distante", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
        new Response(new Uint8Array([1, 2, 3]), {
          status: 200,
          headers: { "Content-Type": "image/png" },
        }),
      ));

      const response = await request(app)
        .get("/api/links/icon-source")
        .query({ url: "https://img.test/logo.png" });

      expect(response.status).toBe(200);
      expect(response.headers["content-type"]).toContain("image/png");
      expect(response.body).toEqual(Buffer.from([1, 2, 3]));
      expect(fetch).toHaveBeenCalledWith(
        "https://img.test/logo.png",
        expect.objectContaining({
          headers: expect.objectContaining({
            Accept: expect.stringContaining("image/"),
            "User-Agent": expect.any(String),
          }),
        }),
      );
    });

    it("renvoie 502 si la source n'est pas une image", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
        new Response("<html>", {
          status: 200,
          headers: { "Content-Type": "text/html" },
        }),
      ));

      const response = await request(app)
        .get("/api/links/icon-source")
        .query({ url: "https://img.test/page.html" });

      expect(response.status).toBe(502);
    });

    it("refuse une URL non http(s)", async () => {
      const response = await request(app)
        .get("/api/links/icon-source")
        .query({ url: "ftp://img.test/logo.png" });

      expect(response.status).toBe(400);
    });
  });
});
