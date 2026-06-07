import { AppError } from "../errors/AppError";
import { findCategoryById } from "../repositories/categoryRepository";
import {
  createLink,
  deleteLink,
  findAllLinks,
  findLinkById,
  type Link,
  updateLinkIcon,
  updateLink,
} from "../repositories/linkRepository";
import {
  deleteLinkIcon,
  saveLinkIcon,
} from "./linkIconService";

function ensureCategoryExists(categoryId: string): void {
  if (!findCategoryById(categoryId)) {
    throw new AppError(
      404,
      "CATEGORY_NOT_FOUND",
      "Catégorie introuvable",
    );
  }
}

export function listLinks(categoryId?: string): Link[] {
  if (categoryId) {
    ensureCategoryExists(categoryId);
  }

  return findAllLinks(categoryId);
}

export function addLink(link: Link): Link {
  if (findLinkById(link.id)) {
    throw new AppError(
      409,
      "LINK_ALREADY_EXISTS",
      "Un lien avec cet identifiant existe déjà",
    );
  }

  ensureCategoryExists(link.categoryId);

  return createLink(link);
}

export function editLink(
  id: string,
  data: Omit<Link, "id">,
): Link {
  ensureCategoryExists(data.categoryId);
  const previousLink = findLinkById(id);

  const link = updateLink(id, data);

  if (!link) {
    throw new AppError(404, "LINK_NOT_FOUND", "Lien introuvable");
  }

  if (previousLink?.icon !== link.icon) {
    deleteLinkIcon(previousLink?.icon ?? null);
  }

  return link;
}

export function removeLinkById(id: string): void {
  const link = findLinkById(id);

  if (!deleteLink(id)) {
    throw new AppError(404, "LINK_NOT_FOUND", "Lien introuvable");
  }

  deleteLinkIcon(link?.icon ?? null);
}

export function uploadLinkIcon(
  id: string,
  contentType: string | undefined,
  image: Buffer,
): string {
  return saveLinkIcon(id, contentType, image);
}

export function deleteUploadedLinkIcon(
  id: string,
  iconToDelete?: string,
): void {
  const link = findLinkById(id);
  const icon = iconToDelete ?? link?.icon ?? null;

  deleteLinkIcon(icon);

  if (link && link.icon === icon) {
    updateLinkIcon(id, null);
  }
}
