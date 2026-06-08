import type { Request, Response } from "express";
import { fetchGoogleFavicon } from "../services/faviconService";

export async function getFavicon(
  req: Request,
  res: Response,
) {
  const domain = typeof req.query.domain === "string"
    ? req.query.domain.trim()
    : "";

  if (!domain) {
    res.status(404).end();
    return;
  }

  const favicon = await fetchGoogleFavicon(domain);
  if (!favicon) {
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.status(404).end();
    return;
  }

  res.setHeader("Content-Type", favicon.contentType);
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.send(favicon.image);
}
