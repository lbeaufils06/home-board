import { findAllPages } from "../repositories/pageRepository";
import { findAllCategories } from "../repositories/categoryRepository";
import { findAllLinks, type Link } from "../repositories/linkRepository";
import {
  serializeBookmarks,
  type ExportFolder,
} from "../bookmarks/serialize";
import { readLinkIconAsDataUri } from "./linkIconService";

// Fige l'icône pour l'export : une image uploadée sur la card est convertie en
// data URI base64 (portable hors de ce serveur), placée dans data-img ; les URLs
// distantes et les data URIs déjà personnalisées sont conservées telles quelles.
function exportImage(icon: string | null): string | null {
  return readLinkIconAsDataUri(icon) ?? icon;
}

// Descend (en créant au besoin) la chaîne de sous-dossiers correspondant aux
// segments d'un nom de catégorie éclaté sur « / », et renvoie le dossier feuille.
function descend(root: ExportFolder, segments: string[]): ExportFolder {
  let current = root;
  for (const segment of segments) {
    let child = current.children.find((folder) => folder.name === segment);
    if (!child) {
      child = { name: segment, children: [], links: [] };
      current.children.push(child);
    }
    current = child;
  }
  return current;
}

/** Exporte le tableau complet au format « Netscape Bookmark File ». */
export function exportBookmarks(): string {
  const pages = [...findAllPages()].sort((a, b) => a.position - b.position);
  const categories = findAllCategories();
  const links = findAllLinks();

  const linksByCategory = new Map<string, Link[]>();
  for (const link of links) {
    const list = linksByCategory.get(link.categoryId);
    if (list) list.push(link);
    else linksByCategory.set(link.categoryId, [link]);
  }
  for (const list of linksByCategory.values()) {
    list.sort((a, b) => a.position - b.position);
  }

  const roots: ExportFolder[] = pages.map((page) => {
    const root: ExportFolder = { name: page.name, children: [], links: [] };
    const pageCategories = categories
      .filter((category) => category.pageId === page.id)
      .sort((a, b) => a.position - b.position);

    for (const category of pageCategories) {
      const segments = category.name
        .split(" / ")
        .map((segment) => segment.trim())
        .filter(Boolean);
      const target = segments.length ? descend(root, segments) : root;
      for (const link of linksByCategory.get(category.id) ?? []) {
        target.links.push({
          title: link.title,
          url: link.url,
          image: exportImage(link.icon),
          description: link.description,
          deepLink: link.deepLink,
          deepLinkScope: link.deepLinkScope,
        });
      }
    }

    return root;
  });

  return serializeBookmarks(roots);
}
