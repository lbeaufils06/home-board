import { Router } from "express";
import {
  getAppSettings,
  postBackground,
  postLogo,
  putAppSettings,
} from "../controllers/settingsController";
import express from "express";

const router = Router();

router.get("/", getAppSettings);
router.put("/", putAppSettings);
router.post(
  "/background",
  express.raw({ type: "image/*", limit: "10mb" }),
  postBackground,
);
router.post(
  "/logo",
  express.raw({ type: "image/*", limit: "10mb" }),
  postLogo,
);

export default router;
