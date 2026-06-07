import type { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError";

export function notFoundHandler(
  _req: Request,
  _res: Response,
  next: NextFunction,
) {
  next(new AppError(404, "ROUTE_NOT_FOUND", "Route introuvable"));
}
