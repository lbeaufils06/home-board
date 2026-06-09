import type { NextFunction, Request, Response } from "express";
import { markChanged, type ChangeScope } from "../services/changeService";

const mutationMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function getChangeScope(req: Request): ChangeScope | null {
  if (!mutationMethods.has(req.method)) return null;
  if (req.path === "/api/dashboard/order") return null;

  if (req.method === "PUT" && req.path === "/api/settings") {
    return "settings";
  }
  if (
    /^\/api\/(?:pages|categories|links)(?:\/[^/]+)?$/.test(req.path) ||
    (req.method === "POST" && req.path === "/api/import")
  ) {
    return "dashboard";
  }
  return null;
}

export function trackChanges(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const scope = getChangeScope(req);
  if (scope) {
    res.on("finish", () => {
      if (res.statusCode < 400) markChanged(scope);
    });
  }
  next();
}
