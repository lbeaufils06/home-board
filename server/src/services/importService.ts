import crypto from "node:crypto";
import { db } from "../db/database";
import { createPage, findAllPages } from "../repositories/pageRepository";
import {
  createCategory,
  findAllCategories,
} from "../repositories/categoryRepository";
import { createLink, findAllLinks } from "../repositories/linkRepository";
import { parseBookmarks } from "../bookmarks/parse";

export type ImportSummary = {
  pages: number;
  categories: number;
  links: number;
  skipped: number;
};

const DEFAULT_PAGE = "Importés";
const DEFAULT_CATEGORY = "Divers";

function domainOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "") || null;
  } catch {
    return null;
  }
}

// Mappage des niveaux de dossiers : 1er → page, 2e → catégorie, niveaux suivants
// aplatis dans le nom de catégorie joints par « / » (ex. « Unraid / Plugins »).
function mapTarget(path: string[]): { page: string; category: string } {
  const page = (path[0] ?? DEFAULT_PAGE).trim() || DEFAULT_PAGE;
  const category = path.slice(1).join(" / ").trim() || DEFAULT_CATEGORY;
  return { page, category };
}

/**
 * Importe un fichier de favoris (format Netscape) dans le tableau.
 * Non destructif : réutilise les pages/catégories existantes par nom et ignore
 * les liens dont l'URL est déjà présente dans la catégorie cible. Les entrées
 * non http(s) (place:, javascript:…) sont écartées.
 */
export function importBookmarks(html: string): ImportSummary {
  const bookmarks = parseBookmarks(html);

  const run = db.transaction((): ImportSummary => {
    const pages = findAllPages();
    const categories = findAllCategories();
    const links = findAllLinks();

    const pageByName = new Map(pages.map((page) => [page.name, page]));
    let nextPagePosition = pages.length;

    const categoryKey = (pageId: string, name: string) => `${pageId}\u0000${name}`;
    const categoryByKey = new Map(
      categories.map((category) => [categoryKey(category.pageId, category.name), category]),
    );
    const nextCategoryPosition = new Map<string, number>();
    for (const category of categories) {
      nextCategoryPosition.set(
        category.pageId,
        (nextCategoryPosition.get(category.pageId) ?? 0) + 1,
      );
    }

    const urlsByCategory = new Map<string, Set<string>>();
    const nextLinkPosition = new Map<string, number>();
    for (const category of categories) {
      urlsByCategory.set(category.id, new Set());
      nextLinkPosition.set(category.id, 0);
    }
    for (const link of links) {
      urlsByCategory.get(link.categoryId)?.add(link.url);
      nextLinkPosition.set(
        link.categoryId,
        (nextLinkPosition.get(link.categoryId) ?? 0) + 1,
      );
    }

    const summary: ImportSummary = { pages: 0, categories: 0, links: 0, skipped: 0 };

    for (const bookmark of bookmarks) {
      if (!/^https?:\/\//i.test(bookmark.url)) continue;
      const { page: pageName, category: categoryName } = mapTarget(bookmark.path);

      let page = pageByName.get(pageName);
      if (!page) {
        page = createPage({
          id: crypto.randomUUID(),
          name: pageName,
          position: nextPagePosition++,
        });
        pageByName.set(pageName, page);
        nextCategoryPosition.set(page.id, 0);
        summary.pages++;
      }

      const key = categoryKey(page.id, categoryName);
      let category = categoryByKey.get(key);
      if (!category) {
        const position = nextCategoryPosition.get(page.id) ?? 0;
        category = createCategory({
          id: crypto.randomUUID(),
          pageId: page.id,
          name: categoryName,
          position,
        });
        nextCategoryPosition.set(page.id, position + 1);
        categoryByKey.set(key, category);
        urlsByCategory.set(category.id, new Set());
        nextLinkPosition.set(category.id, 0);
        summary.categories++;
      }

      const seenUrls = urlsByCategory.get(category.id)!;
      if (seenUrls.has(bookmark.url)) {
        summary.skipped++;
        continue;
      }

      const position = nextLinkPosition.get(category.id) ?? 0;
      createLink({
        id: crypto.randomUUID(),
        categoryId: category.id,
        title: bookmark.title.slice(0, 200),
        description: bookmark.description,
        url: bookmark.url,
        domain: domainOf(bookmark.url),
        icon: bookmark.image,
        position,
        deepLinks: bookmark.deepLinks,
      });
      seenUrls.add(bookmark.url);
      nextLinkPosition.set(category.id, position + 1);
      summary.links++;
    }

    return summary;
  });

  return run();
}
