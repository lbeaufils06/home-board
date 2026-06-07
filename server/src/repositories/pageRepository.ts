import { db } from "../db/database";

export type Page = {
  id: string;
  name: string;
  position: number;
};

export function findAllPages(): Page[] {
  return db
    .prepare(
      `
      SELECT id, name, position
      FROM pages
      ORDER BY position ASC
      `,
    )
    .all() as Page[];
}

export function findPageById(id: string): Page | null {
  const page = db
    .prepare(
      `
      SELECT id, name, position
      FROM pages
      WHERE id = ?
      `,
    )
    .get(id) as Page | undefined;

  return page ?? null;
}

export function createPage(page: Page): Page {
  db.prepare(
    `
    INSERT INTO pages (id, name, position)
    VALUES (?, ?, ?)
    `,
  ).run(page.id, page.name, page.position);

  return page;
}

export function updatePage(
  id: string,
  data: Pick<Page, "name" | "position">,
): Page | null {
  const result = db
    .prepare(
      `
      UPDATE pages
      SET name = ?, position = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
      `,
    )
    .run(data.name, data.position, id);

  if (result.changes === 0) return null;

  return {
    id,
    name: data.name,
    position: data.position,
  };
}

export function deletePage(id: string): boolean {
  const result = db
    .prepare(
      `
      DELETE FROM pages
      WHERE id = ?
      `,
    )
    .run(id);

  return result.changes > 0;
}
