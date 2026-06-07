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
} from "../validation/linkValidation";
import {
  deleteUploadedLinkIcon,
  uploadLinkIcon,
} from "../services/linkService";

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
