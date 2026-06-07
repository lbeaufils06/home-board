import { AppError } from "../errors/AppError";
import {
  createPage,
  deletePage,
  findAllPages,
  findPageById,
  type Page,
  updatePage,
} from "../repositories/pageRepository";

export function listPages(): Page[] {
  return findAllPages();
}

export function addPage(page: Page): Page {
  if (findPageById(page.id)) {
    throw new AppError(
      409,
      "PAGE_ALREADY_EXISTS",
      "Une page avec cet identifiant existe déjà",
    );
  }

  return createPage(page);
}

export function editPage(
  id: string,
  data: Pick<Page, "name" | "position">,
): Page {
  const page = updatePage(id, data);

  if (!page) {
    throw new AppError(404, "PAGE_NOT_FOUND", "Page introuvable");
  }

  return page;
}

export function removePageById(id: string): void {
  if (!deletePage(id)) {
    throw new AppError(404, "PAGE_NOT_FOUND", "Page introuvable");
  }
}
