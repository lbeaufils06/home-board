import type { Request, Response, NextFunction } from "express";
import {
  addPage,
  editPage,
  listPages,
  removePageById,
} from "../services/pageService";
import {
  parsePageCreate,
  parsePageId,
  parsePageUpdate,
} from "../validation/pageValidation";

export function getPages(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const pages = listPages();

    res.json({
      success: true,
      data: pages,
    });
  } catch (error) {
    next(error);
  }
}

export function postPage(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const page = addPage(parsePageCreate(req.body));

    res.status(201).json({
      success: true,
      data: page,
    });
  } catch (error) {
    next(error);
  }
}

export function putPage(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = parsePageId(req.params.id);
    const page = editPage(id, parsePageUpdate(req.body));

    res.json({
      success: true,
      data: page,
    });
  } catch (error) {
    next(error);
  }
}

export function removePage(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = parsePageId(req.params.id);
    removePageById(id);

    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
