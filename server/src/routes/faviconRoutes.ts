import { Router } from "express";
import { getFavicon } from "../controllers/faviconController";

const router = Router();

router.get("/", getFavicon);

export default router;
