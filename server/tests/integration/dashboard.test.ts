import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";

async function seedDashboard() {
  await request(app).post("/api/pages").send({
    id: "home",
    name: "Accueil",
    position: 0,
  });
  await request(app).post("/api/pages").send({
    id: "work",
    name: "Travail",
    position: 1,
  });
  await request(app).post("/api/categories").send({
    id: "tools",
    pageId: "home",
    name: "Outils",
    position: 0,
  });
  await request(app).post("/api/categories").send({
    id: "jobs",
    pageId: "work",
    name: "Emploi",
    position: 0,
  });
  await request(app).post("/api/links").send({
    id: "search",
    categoryId: "tools",
    title: "Recherche",
    description: null,
    url: "https://example.com",
    domain: "example.com",
    icon: null,
    position: 0,
  });
}

describe("API dashboard", () => {
  it("retourne un snapshot unique avec sa revision", async () => {
    await seedDashboard();

    const response = await request(app).get("/api/dashboard");

    expect(response.status).toBe(200);
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.body.data).toMatchObject({
      revision: expect.any(Number),
      pages: [
        { id: "home", position: 0 },
        { id: "work", position: 1 },
      ],
      categories: [
        { id: "tools", pageId: "home", position: 0 },
        { id: "jobs", pageId: "work", position: 0 },
      ],
      links: [
        { id: "search", categoryId: "tools", position: 0 },
      ],
    });
  });

  it("reordonne tout le dashboard dans une transaction", async () => {
    await seedDashboard();
    const before = (await request(app).get("/api/dashboard")).body.data;

    const response = await request(app)
      .put("/api/dashboard/order")
      .send({
        revision: before.revision,
        pages: [{ id: "work", position: 0 }, { id: "home", position: 1 }],
        categories: [{ id: "tools", pageId: "work", position: 1 }],
        links: [{ id: "search", categoryId: "jobs", position: 0 }],
      });

    expect(response.status).toBe(200);
    expect(response.body.data.revision).toBe(before.revision + 1);
    expect(response.body.data.pages.map((page: { id: string }) => page.id))
      .toEqual(["work", "home"]);
    expect(
      response.body.data.categories.find(
        (category: { id: string }) => category.id === "tools",
      ),
    ).toMatchObject({ pageId: "work", position: 1 });
    expect(response.body.data.links[0])
      .toMatchObject({ categoryId: "jobs", position: 0 });
  });

  it("refuse une revision obsolete sans modifier le dashboard", async () => {
    await seedDashboard();
    const before = (await request(app).get("/api/dashboard")).body.data;
    await request(app).put("/api/pages/home").send({
      name: "Maison",
      position: 0,
    });

    const response = await request(app)
      .put("/api/dashboard/order")
      .send({
        revision: before.revision,
        pages: [{ id: "work", position: 0 }],
        categories: [],
        links: [],
      });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("DASHBOARD_CHANGED");
    const after = (await request(app).get("/api/dashboard")).body.data;
    expect(after.pages.find((page: { id: string }) => page.id === "work").position)
      .toBe(1);
  });

  it("annule tout le lot si un element est introuvable", async () => {
    await seedDashboard();
    const before = (await request(app).get("/api/dashboard")).body.data;

    const response = await request(app)
      .put("/api/dashboard/order")
      .send({
        revision: before.revision,
        pages: [{ id: "work", position: 0 }],
        categories: [{ id: "missing", pageId: "home", position: 0 }],
        links: [],
      });

    expect(response.status).toBe(409);
    const after = (await request(app).get("/api/dashboard")).body.data;
    expect(after.revision).toBe(before.revision);
    expect(after.pages.find((page: { id: string }) => page.id === "work").position)
      .toBe(1);
  });
});
