import type { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError";
import { logger } from "../utils/logger";

export function notFoundHandler(
  _req: Request,
  _res: Response,
  next: NextFunction,
) {
  logger.error("notFoundHandler:", "Route introuvable");
  next(new AppError(404, "ROUTE_NOT_FOUND", "Route introuvable"));
}
