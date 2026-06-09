import { db } from "../db/database";
import { normalizeDeepLinks, type LinkDeepLink } from "../deepLinks";

export type Link = {
  id: string;
  categoryId: string;
  title: string;
  description: string | null;
  url: string;
  domain: string | null;
  icon: string | null;
  position: number;
  deepLinks: LinkDeepLink[];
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
  deep_links: string | null;
};

function parseDeepLinks(value: string | null): LinkDeepLink[] {
  if (!value) return [];
  try {
    return normalizeDeepLinks(JSON.parse(value));
  } catch {
    return [];
  }
}

function serializeDeepLinks(deepLinks: LinkDeepLink[]): string | null {
  const normalized = normalizeDeepLinks(deepLinks);
  return normalized.length ? JSON.stringify(normalized) : null;
}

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
    deepLinks: parseDeepLinks(row.deep_links),
  };
}

export function findAllLinks(categoryId?: string): Link[] {
  const rows = categoryId
    ? db
        .prepare(
          `
          SELECT id, category_id, title, description, url, domain,
                 icon, position, deep_links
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
                 icon, position, deep_links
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
             icon, position, deep_links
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
      id, category_id, title, description, url, domain, icon, position,
      deep_links
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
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
    serializeDeepLinks(link.deepLinks),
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
          deep_links = ?,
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
      serializeDeepLinks(data.deepLinks),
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
