import { Router } from "express";
import { db } from "../db/database";

const router = Router();

// Sonde de vivacité : confirme que le process répond et que la base SQLite est
// accessible. Utilisée par le HEALTHCHECK Docker.
router.get("/", (_req, res) => {
  db.prepare("SELECT 1").get();
  res.json({ success: true, data: { status: "ok" } });
});

export default router;
