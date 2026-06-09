import type { NextFunction, Request, Response } from "express";
import {
  getDashboardSnapshot,
  reorderDashboard,
} from "../services/dashboardService";
import { parseDashboardOrder } from "../validation/dashboardValidation";

export function getDashboard(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, data: getDashboardSnapshot() });
  } catch (error) {
    next(error);
  }
}

export function putDashboardOrder(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    res.json({
      success: true,
      data: reorderDashboard(parseDashboardOrder(req.body)),
    });
  } catch (error) {
    next(error);
  }
}
