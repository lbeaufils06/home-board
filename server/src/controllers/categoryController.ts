import type { Request, Response, NextFunction } from "express";
import {
  addCategory,
  editCategory,
  listCategories,
  removeCategoryById,
} from "../services/categoryService";
import {
  parseCategoryCreate,
  parseCategoryId,
  parseCategoryUpdate,
  parseOptionalPageId,
} from "../validation/categoryValidation";

export function getCategories(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const pageId = parseOptionalPageId(req.query.pageId);

    res.json({
      success: true,
      data: listCategories(pageId),
    });
  } catch (error) {
    next(error);
  }
}

export function postCategory(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const category = addCategory(parseCategoryCreate(req.body));

    res.status(201).json({
      success: true,
      data: category,
    });
  } catch (error) {
    next(error);
  }
}

export function putCategory(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = parseCategoryId(req.params.id);
    const category = editCategory(
      id,
      parseCategoryUpdate(req.body),
    );

    res.json({
      success: true,
      data: category,
    });
  } catch (error) {
    next(error);
  }
}

export function removeCategory(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    removeCategoryById(parseCategoryId(req.params.id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
