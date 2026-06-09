import { Router } from "express";
import { getChanges } from "../controllers/changeController";

const router = Router();

router.get("/", getChanges);

export default router;
