import { Router } from "express";
import {
  getAppSettings,
  postBackground,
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

export default router;
