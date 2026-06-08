import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import app from "../../src/app";
import { db } from "../../src/db/database";

describe("GET /api/health", () => {
  it("retourne un statut ok quand la base est accessible", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: { status: "ok" },
    });
  });

  it("transmet les erreurs de base au middleware global", async () => {
    vi.spyOn(db, "prepare").mockImplementationOnce(() => {
      throw new Error("Base indisponible");
    });

    const response = await request(app).get("/api/health");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      success: false,
      error: {
        status: 500,
        code: "INTERNAL_ERROR",
        message: "Erreur interne du serveur",
      },
    });
  });
});
