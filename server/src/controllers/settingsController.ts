import type { Request, Response, NextFunction } from "express";
import {
  editSettings,
  getSettings,
} from "../services/settingsService";
import { parseSettings } from "../validation/settingsValidation";

export function getAppSettings(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    res.json({
      success: true,
      data: getSettings(),
    });
  } catch (error) {
    next(error);
  }
}

export function putAppSettings(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    res.json({
      success: true,
      data: editSettings(parseSettings(req.body)),
    });
  } catch (error) {
    next(error);
  }
}
