import { Router } from "express";
import {
  getAppSettings,
  putAppSettings,
} from "../controllers/settingsController";

const router = Router();

router.get("/", getAppSettings);
router.put("/", putAppSettings);

export default router;
