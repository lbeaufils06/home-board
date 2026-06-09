import { Router } from "express";
import {
  getDashboard,
  putDashboardOrder,
} from "../controllers/dashboardController";

const router = Router();

router.get("/", getDashboard);
router.put("/order", putDashboardOrder);

export default router;
