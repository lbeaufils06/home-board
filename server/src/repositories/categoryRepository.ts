import { db } from "../db/database";

export type Category = {
  id: string;
  pageId: string;
  name: string;
  position: number;
};

type CategoryRow = {
  id: string;
  page_id: string;
  name: string;
  position: number;
};

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    pageId: row.page_id,
    name: row.name,
    position: row.position,
  };
}

export function findAllCategories(pageId?: string): Category[] {
  const rows = pageId
    ? db
        .prepare(
          `
          SELECT id, page_id, name, position
          FROM categories
          WHERE page_id = ?
          ORDER BY position ASC
          `,
        )
        .all(pageId)
    : db
        .prepare(
          `
          SELECT id, page_id, name, position
          FROM categories
          ORDER BY page_id ASC, position ASC
          `,
        )
        .all();

  return (rows as CategoryRow[]).map(mapCategory);
}

export function findCategoryById(id: string): Category | null {
  const row = db
    .prepare(
      `
      SELECT id, page_id, name, position
      FROM categories
      WHERE id = ?
      `,
    )
    .get(id) as CategoryRow | undefined;

  return row ? mapCategory(row) : null;
}

export function createCategory(category: Category): Category {
  db.prepare(
    `
    INSERT INTO categories (id, page_id, name, position)
    VALUES (?, ?, ?, ?)
    `,
  ).run(
    category.id,
    category.pageId,
    category.name,
    category.position,
  );

  return category;
}

export function updateCategory(
  id: string,
  data: Omit<Category, "id">,
): Category | null {
  const result = db
    .prepare(
      `
      UPDATE categories
      SET page_id = ?, name = ?, position = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
      `,
    )
    .run(data.pageId, data.name, data.position, id);

  return result.changes === 0 ? null : { id, ...data };
}

export function deleteCategory(id: string): boolean {
  const result = db
    .prepare("DELETE FROM categories WHERE id = ?")
    .run(id);

  return result.changes > 0;
}
