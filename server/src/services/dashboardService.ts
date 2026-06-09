import { AppError } from "../errors/AppError";
import { db } from "../db/database";
import { findAllCategories } from "../repositories/categoryRepository";
import { findAllLinks } from "../repositories/linkRepository";
import { findAllPages } from "../repositories/pageRepository";
import {
  getChangeVersion,
  markChanged,
} from "./changeService";
import type { DashboardOrder } from "../validation/dashboardValidation";

export type DashboardSnapshot = {
  revision: number;
  pages: ReturnType<typeof findAllPages>;
  categories: ReturnType<typeof findAllCategories>;
  links: ReturnType<typeof findAllLinks>;
};

const readSnapshot = db.transaction((): DashboardSnapshot => ({
  revision: getChangeVersion("dashboard"),
  pages: findAllPages(),
  categories: findAllCategories(),
  links: findAllLinks(),
}));

export function getDashboardSnapshot(): DashboardSnapshot {
  return readSnapshot();
}

const applyOrder = db.transaction((order: DashboardOrder): DashboardSnapshot => {
  if (getChangeVersion("dashboard") !== order.revision) {
    throw new AppError(
      409,
      "DASHBOARD_CHANGED",
      "Le tableau a été modifié depuis un autre client",
    );
  }

  const updatePage = db.prepare(
    "UPDATE pages SET position = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
  );
  for (const page of order.pages) {
    if (updatePage.run(page.position, page.id).changes !== 1) {
      throw new AppError(
        409,
        "DASHBOARD_CHANGED",
        "Page introuvable pendant le réordonnancement",
      );
    }
  }

  const updateCategory = db.prepare(
    `UPDATE categories
     SET page_id = ?, position = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
  );
  for (const category of order.categories) {
    if (
      updateCategory.run(
        category.pageId,
        category.position,
        category.id,
      ).changes !== 1
    ) {
      throw new AppError(
        409,
        "DASHBOARD_CHANGED",
        "Catégorie introuvable pendant le réordonnancement",
      );
    }
  }

  const updateLink = db.prepare(
    `UPDATE links
     SET category_id = ?, position = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
  );
  for (const link of order.links) {
    if (
      updateLink.run(
        link.categoryId,
        link.position,
        link.id,
      ).changes !== 1
    ) {
      throw new AppError(
        409,
        "DASHBOARD_CHANGED",
        "Lien introuvable pendant le réordonnancement",
      );
    }
  }

  markChanged("dashboard");
  return {
    revision: getChangeVersion("dashboard"),
    pages: findAllPages(),
    categories: findAllCategories(),
    links: findAllLinks(),
  };
});

export function reorderDashboard(order: DashboardOrder): DashboardSnapshot {
  return applyOrder(order);
}
