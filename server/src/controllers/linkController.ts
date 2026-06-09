import type { Request, Response, NextFunction } from "express";
import {
  addLink,
  editLink,
  listLinks,
  removeLinkById,
} from "../services/linkService";
import {
  parseLinkCreate,
  parseLinkId,
  parseLinkUpdate,
  parseOptionalCategoryId,
  parseRemoteImageUrl,
} from "../validation/linkValidation";
import {
  deleteUploadedLinkIcon,
  uploadLinkIcon,
} from "../services/linkService";
import { fetchRemoteImage } from "../services/remoteImageService";
import { AppError } from "../errors/AppError";

export function getLinks(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const categoryId = parseOptionalCategoryId(req.query.categoryId);

    res.json({
      success: true,
      data: listLinks(categoryId),
    });
  } catch (error) {
    next(error);
  }
}

export function postLink(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const link = addLink(parseLinkCreate(req.body));

    res.status(201).json({
      success: true,
      data: link,
    });
  } catch (error) {
    next(error);
  }
}

export function putLink(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = parseLinkId(req.params.id);
    const link = editLink(id, parseLinkUpdate(req.body));

    res.json({
      success: true,
      data: link,
    });
  } catch (error) {
    next(error);
  }
}

export function removeLink(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    removeLinkById(parseLinkId(req.params.id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

// Relais de téléchargement : le client envoie une URL d'image distante (logo
// personnalisé), le serveur la récupère et renvoie les octets bruts, que le
// client passera ensuite par sa moulinette de recadrage avant l'upload.
export async function getLinkIconSource(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const url = parseRemoteImageUrl(req.query.url);
    const image = await fetchRemoteImage(url);

    if (!image) {
      throw new AppError(
        502,
        "INVALID_REQUEST",
        "Impossible de télécharger l'image distante",
      );
    }

    res.setHeader("Content-Type", image.contentType);
    res.setHeader("Cache-Control", "no-store");
    res.send(image.image);
  } catch (error) {
    next(error);
  }
}

export function postLinkIcon(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = parseLinkId(req.params.id);
    const image = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const url = uploadLinkIcon(id, req.headers["content-type"], image);

    res.status(201).json({
      success: true,
      data: { url },
    });
  } catch (error) {
    next(error);
  }
}

export function removeLinkIcon(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const icon = typeof req.query.url === "string"
      ? req.query.url
      : undefined;
    deleteUploadedLinkIcon(parseLinkId(req.params.id), icon);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
