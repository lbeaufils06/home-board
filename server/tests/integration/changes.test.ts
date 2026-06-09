import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";

async function getVersions() {
  const response = await request(app).get("/api/changes");
  expect(response.status).toBe(200);
  return response.body.data as { dashboard: number; settings: number };
}

describe("API changes", () => {
  it("retourne les revisions sans mise en cache", async () => {
    const response = await request(app).get("/api/changes");

    expect(response.status).toBe(200);
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.body.success).toBe(true);
    expect(response.body.data).toEqual({
      dashboard: expect.any(Number),
      settings: expect.any(Number),
    });
  });

  it("incremente uniquement la revision du dashboard", async () => {
    const before = await getVersions();

    const update = await request(app).post("/api/pages").send({
      id: "page-sync",
      name: "Synchronisation",
      position: 0,
    });
    expect(update.status).toBe(201);

    const after = await getVersions();
    expect(after.dashboard).toBe(before.dashboard + 1);
    expect(after.settings).toBe(before.settings);
  });

  it("incremente uniquement la revision des reglages", async () => {
    const settingsResponse = await request(app).get("/api/settings");
    const before = await getVersions();

    const update = await request(app)
      .put("/api/settings")
      .send({ ...settingsResponse.body.data, title: "Accueil synchronise" });
    expect(update.status).toBe(200);

    const after = await getVersions();
    expect(after.dashboard).toBe(before.dashboard);
    expect(after.settings).toBe(before.settings + 1);
  });

  it("ignore les ecritures refusees", async () => {
    const before = await getVersions();

    const update = await request(app).post("/api/pages").send({
      id: "",
      name: "",
      position: -1,
    });
    expect(update.status).toBe(400);

    expect(await getVersions()).toEqual(before);
  });
});
