import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import app from "../../src/app";

describe("GET /api/favicon", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("retourne la favicon lorsque Google répond en succès", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: { "Content-Type": "image/png" },
      }),
    ));

    const response = await request(app)
      .get("/api/favicon")
      .query({ domain: "example.com" });

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("image/png");
    expect(response.body).toEqual(Buffer.from([1, 2, 3]));
  });

  it("retourne 404 lorsque faviconV2 retourne 404", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), {
        status: 404,
        headers: { "Content-Type": "image/png" },
      }),
    ));

    const response = await request(app)
      .get("/api/favicon")
      .query({ domain: "missing.test" });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({});
  });
});
