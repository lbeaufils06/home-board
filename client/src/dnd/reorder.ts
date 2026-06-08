// Réordonnancement pur (sans React ni DOM) : calcule les nouvelles positions
// après un déplacement et liste les éléments dont la position/parent a changé,
// pour ne persister que le strict nécessaire. Entièrement testable en isolation.
import type { BoardLink, Category, Page } from "@/types";

const byPos = (a: { position: number }, b: { position: number }) =>
  a.position - b.position;
const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max));

export type LinkMove = { links: BoardLink[]; changedIds: string[] };
export type CategoryMove = { categories: Category[]; changedIds: string[] };
export type PageMove = { pages: Page[]; changedIds: string[] };

export function reorderLink(
  links: BoardLink[],
  id: string,
  toCatId: string,
  toIndex: number | null,
  fromCatId: string,
): LinkMove {
  const moved = links.find((link) => link.id === id);
  if (!moved) return { links, changedIds: [] };

  const updates = new Map<string, { position: number; categoryId: string }>();
  const apply = (list: BoardLink[], categoryId: string) =>
    list.forEach((link, index) => updates.set(link.id, { position: index, categoryId }));

  if (toCatId === fromCatId) {
    const list = links.filter((link) => link.categoryId === fromCatId).sort(byPos);
    const current = list.findIndex((link) => link.id === id);
    list.splice(current, 1);
    let index = toIndex == null ? list.length : toIndex;
    if (current < index) index -= 1;
    list.splice(clamp(index, list.length), 0, moved);
    apply(list, fromCatId);
  } else {
    const from = links
      .filter((link) => link.categoryId === fromCatId && link.id !== id)
      .sort(byPos);
    const to = links
      .filter((link) => link.categoryId === toCatId && link.id !== id)
      .sort(byPos);
    const index = toIndex == null ? to.length : toIndex;
    to.splice(clamp(index, to.length), 0, moved);
    apply(from, fromCatId);
    apply(to, toCatId);
  }

  const changedIds: string[] = [];
  const next = links.map((link) => {
    const update = updates.get(link.id);
    if (!update) return link;
    if (update.position !== link.position || update.categoryId !== link.categoryId) {
      changedIds.push(link.id);
    }
    return { ...link, position: update.position, categoryId: update.categoryId };
  });
  return { links: next, changedIds };
}

export function moveLinkToPage(
  links: BoardLink[],
  categories: Category[],
  id: string,
  toPageId: string,
): LinkMove {
  const firstCat = categories
    .filter((category) => category.pageId === toPageId)
    .sort(byPos)[0];
  const link = links.find((item) => item.id === id);
  if (!firstCat || !link) return { links, changedIds: [] };
  return reorderLink(links, id, firstCat.id, null, link.categoryId);
}

export function reorderCategory(
  categories: Category[],
  id: string,
  toIndex: number | null,
  pageId: string,
): CategoryMove {
  const list = categories.filter((category) => category.pageId === pageId).sort(byPos);
  const current = list.findIndex((category) => category.id === id);
  if (current < 0) return { categories, changedIds: [] };

  const [moved] = list.splice(current, 1);
  let index = toIndex == null ? list.length : toIndex;
  if (current < index) index -= 1;
  list.splice(clamp(index, list.length), 0, moved);

  const position = new Map(list.map((category, i) => [category.id, i]));
  const changedIds: string[] = [];
  const next = categories.map((category) => {
    const nextPosition = position.get(category.id);
    if (nextPosition == null || nextPosition === category.position) return category;
    changedIds.push(category.id);
    return { ...category, position: nextPosition };
  });
  return { categories: next, changedIds };
}

export function moveCategoryToPage(
  categories: Category[],
  id: string,
  toPageId: string,
): CategoryMove {
  const moved = categories.find((category) => category.id === id);
  if (!moved || moved.pageId === toPageId) return { categories, changedIds: [] };

  const fromPageId = moved.pageId;
  const updates = new Map<string, { pageId: string; position: number }>();
  updates.set(id, {
    pageId: toPageId,
    position: categories.filter((category) => category.pageId === toPageId).length,
  });
  categories
    .filter((category) => category.pageId === fromPageId && category.id !== id)
    .sort(byPos)
    .forEach((category, index) =>
      updates.set(category.id, { pageId: fromPageId, position: index }),
    );

  const changedIds: string[] = [];
  const next = categories.map((category) => {
    const update = updates.get(category.id);
    if (!update) return category;
    if (update.pageId !== category.pageId || update.position !== category.position) {
      changedIds.push(category.id);
    }
    return { ...category, pageId: update.pageId, position: update.position };
  });
  return { categories: next, changedIds };
}

export function reorderPage(pages: Page[], id: string, toIndex: number): PageMove {
  const list = [...pages].sort(byPos);
  const current = list.findIndex((p) => p.id === id);
  if (current < 0) return { pages, changedIds: [] };
  const [moved] = list.splice(current, 1);
  let index = toIndex;
  if (current < index) index -= 1;
  list.splice(clamp(index, list.length), 0, moved);
  const position = new Map(list.map((p, i) => [p.id, i]));
  const changedIds: string[] = [];
  const next = pages.map((p) => {
    const nextPos = position.get(p.id);
    if (nextPos == null || nextPos === p.position) return p;
    changedIds.push(p.id);
    return { ...p, position: nextPos };
  });
  return { pages: next, changedIds };
}
