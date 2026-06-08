import { Router } from "express";
import express from "express";
import { getExport, postImport } from "../controllers/bookmarkController";

const router = Router();

router.get("/export", getExport);
router.post(
  "/import",
  // Les favicons base64 alourdissent le fichier : on prévoit une limite large.
  express.text({ type: ["text/html", "text/plain"], limit: "25mb" }),
  postImport,
);

export default router;
