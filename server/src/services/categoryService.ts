import { AppError } from "../errors/AppError";
import {
  createCategory,
  deleteCategory,
  findAllCategories,
  findCategoryById,
  type Category,
  updateCategory,
} from "../repositories/categoryRepository";
import { findPageById } from "../repositories/pageRepository";
import { findAllLinks } from "../repositories/linkRepository";
import { deleteLinkIcon } from "./linkIconService";

function ensurePageExists(pageId: string): void {
  if (!findPageById(pageId)) {
    throw new AppError(404, "PAGE_NOT_FOUND", "Page introuvable");
  }
}

export function listCategories(pageId?: string): Category[] {
  if (pageId) {
    ensurePageExists(pageId);
  }

  return findAllCategories(pageId);
}

export function addCategory(category: Category): Category {
  if (findCategoryById(category.id)) {
    throw new AppError(
      409,
      "CATEGORY_ALREADY_EXISTS",
      "Une catégorie avec cet identifiant existe déjà",
    );
  }

  ensurePageExists(category.pageId);

  return createCategory(category);
}

export function editCategory(
  id: string,
  data: Omit<Category, "id">,
): Category {
  ensurePageExists(data.pageId);

  const category = updateCategory(id, data);

  if (!category) {
    throw new AppError(
      404,
      "CATEGORY_NOT_FOUND",
      "Catégorie introuvable",
    );
  }

  return category;
}

export function removeCategoryById(id: string): void {
  const links = findAllLinks(id);

  if (!deleteCategory(id)) {
    throw new AppError(
      404,
      "CATEGORY_NOT_FOUND",
      "Catégorie introuvable",
    );
  }

  for (const link of links) {
    deleteLinkIcon(link.icon);
  }
}
