import type { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError";
import { logger } from "../utils/logger";

function isJsonParseError(
  error: unknown,
): error is SyntaxError & { status: number } {
  return (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400
  );
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (isJsonParseError(err)) {
    return res.status(400).json({
      success: false,
      error: {
        status: 400,
        code: "INVALID_REQUEST",
        message: "Le corps de la requête contient un JSON invalide",
      },
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        status: err.statusCode,
        code: err.code,
        message: err.message,
      },
    });
  }

  logger.error("Erreur inattendue", err);

  return res.status(500).json({
    success: false,
    error: {
      status: 500,
      code: "INTERNAL_ERROR",
      message: "Erreur interne du serveur",
    },
  });
}
