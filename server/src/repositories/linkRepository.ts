import { db } from "../db/database";

export type Link = {
  id: string;
  categoryId: string;
  title: string;
  description: string | null;
  url: string;
  domain: string | null;
  icon: string | null;
  position: number;
};

type LinkRow = {
  id: string;
  category_id: string;
  title: string;
  description: string | null;
  url: string;
  domain: string | null;
  icon: string | null;
  position: number;
};

function mapLink(row: LinkRow): Link {
  return {
    id: row.id,
    categoryId: row.category_id,
    title: row.title,
    description: row.description,
    url: row.url,
    domain: row.domain,
    icon: row.icon,
    position: row.position,
  };
}

export function findAllLinks(categoryId?: string): Link[] {
  const rows = categoryId
    ? db
        .prepare(
          `
          SELECT id, category_id, title, description, url, domain,
                 icon, position
          FROM links
          WHERE category_id = ?
          ORDER BY position ASC
          `,
        )
        .all(categoryId)
    : db
        .prepare(
          `
          SELECT id, category_id, title, description, url, domain,
                 icon, position
          FROM links
          ORDER BY category_id ASC, position ASC
          `,
        )
        .all();

  return (rows as LinkRow[]).map(mapLink);
}

export function findLinkById(id: string): Link | null {
  const row = db
    .prepare(
      `
      SELECT id, category_id, title, description, url, domain,
             icon, position
      FROM links
      WHERE id = ?
      `,
    )
    .get(id) as LinkRow | undefined;

  return row ? mapLink(row) : null;
}

export function createLink(link: Link): Link {
  db.prepare(
    `
    INSERT INTO links (
      id, category_id, title, description, url, domain, icon, position
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
  ).run(
    link.id,
    link.categoryId,
    link.title,
    link.description,
    link.url,
    link.domain,
    link.icon,
    link.position,
  );

  return link;
}

export function updateLink(
  id: string,
  data: Omit<Link, "id">,
): Link | null {
  const result = db
    .prepare(
      `
      UPDATE links
      SET category_id = ?, title = ?, description = ?, url = ?,
          domain = ?, icon = ?, position = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
      `,
    )
    .run(
      data.categoryId,
      data.title,
      data.description,
      data.url,
      data.domain,
      data.icon,
      data.position,
      id,
    );

  return result.changes === 0 ? null : { id, ...data };
}

export function deleteLink(id: string): boolean {
  const result = db.prepare("DELETE FROM links WHERE id = ?").run(id);

  return result.changes > 0;
}

export function updateLinkIcon(
  id: string,
  icon: string | null,
): boolean {
  const result = db
    .prepare(
      `
      UPDATE links
      SET icon = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
      `,
    )
    .run(icon, id);

  return result.changes > 0;
}
