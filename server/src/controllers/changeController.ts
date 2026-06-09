import type { NextFunction, Request, Response } from "express";
import { getChangeVersions } from "../services/changeService";

export function getChanges(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    res.setHeader("Cache-Control", "no-store");
    res.json({
      success: true,
      data: getChangeVersions(),
    });
  } catch (error) {
    next(error);
  }
}
