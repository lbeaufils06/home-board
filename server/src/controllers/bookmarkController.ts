import type { Request, Response, NextFunction } from "express";
import { importBookmarks } from "../services/importService";
import { exportBookmarks } from "../services/exportService";
import { invalidRequest } from "../validation/validation";

export function postImport(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const html = typeof req.body === "string" ? req.body : "";
    if (!html.trim()) {
      invalidRequest("Le fichier de favoris est vide");
    }

    res.status(201).json({
      success: true,
      data: importBookmarks(html),
    });
  } catch (error) {
    next(error);
  }
}

export function getExport(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="home-board-bookmarks.html"',
    );
    res.send(exportBookmarks());
  } catch (error) {
    next(error);
  }
}
