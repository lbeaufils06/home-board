import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";

describe("GET /api/health", () => {
  it("retourne un statut ok quand la base est accessible", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: { status: "ok" },
    });
  });
});
