import type { Request, Response, NextFunction } from "express";
import {
  editSettings,
  getSettings,
} from "../services/settingsService";
import {
  parseSettings,
  parseTheme,
} from "../validation/settingsValidation";
import { saveBackground } from "../services/backgroundService";
import { saveLogo } from "../services/brandingService";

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

export function postBackground(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const theme = parseTheme(req.query.theme);
    const image = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const url = saveBackground(theme, req.headers["content-type"], image);

    res.status(201).json({
      success: true,
      data: { url },
    });
  } catch (error) {
    next(error);
  }
}

export function postLogo(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const image = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const url = saveLogo(req.headers["content-type"], image);

    res.status(201).json({
      success: true,
      data: { url },
    });
  } catch (error) {
    next(error);
  }
}
