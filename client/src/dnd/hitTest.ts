// Hit-testing : interroge le DOM rendu (document.elementFromPoint + rects) pour
// déterminer la cible de dépôt sous le pointeur et la géométrie de l'indicateur
// d'insertion. Aucune logique métier ici, uniquement de la lecture de layout.

export type Indicator = { left: number; top: number; width?: number; height?: number; box?: boolean };

export function hitTestTab(x: number, y: number): { pageId: string; indicator: Indicator } | null {
  const element = document.elementFromPoint(x, y);
  const tab = element?.closest<HTMLElement>("[data-page-tab]");
  if (!tab) return null;
  const rect = tab.getBoundingClientRect();
  return {
    pageId: tab.getAttribute("data-page-tab") ?? "",
    indicator: { left: rect.left - 2, top: rect.top - 2, width: rect.width + 4, height: rect.height + 4, box: true },
  };
}

export function hitTestDrop(
  x: number,
  y: number,
): { catId: string | null; index: number; indicator: Indicator } {
  const element = document.elementFromPoint(x, y);
  const section = element?.closest<HTMLElement>("[data-cat]");
  const grid = section?.querySelector<HTMLElement>("[data-cat-grid]");
  if (!section || !grid) return { catId: null, index: 0, indicator: { left: 0, top: 0 } };
  const catId = section.getAttribute("data-cat");
  const cards = [...grid.querySelectorAll<HTMLElement>(".card")];

  if (cards.length === 0) {
    const rect = grid.getBoundingClientRect();
    return { catId, index: 0, indicator: { left: rect.left + 10, top: rect.top + 6, height: 56 } };
  }
  for (let i = 0; i < cards.length; i++) {
    const rect = cards[i].getBoundingClientRect();
    if (y < rect.top || (y <= rect.bottom && x < rect.left + rect.width / 2)) {
      return { catId, index: i, indicator: { left: rect.left - 7, top: rect.top, height: rect.height } };
    }
  }
  const last = cards[cards.length - 1].getBoundingClientRect();
  return { catId, index: cards.length, indicator: { left: last.right + 4, top: last.top, height: last.height } };
}

export function hitTestCat(x: number, y: number): { index: number; indicator?: Indicator } {
  const sections = [...document.querySelectorAll<HTMLElement>("[data-cat]")];
  if (sections.length === 0) return { index: 0 };
  for (let i = 0; i < sections.length; i++) {
    const rect = sections[i].getBoundingClientRect();
    if (y < rect.top + rect.height / 2) {
      return { index: i, indicator: { left: rect.left, top: rect.top - 7, width: rect.width, height: 3 } };
    }
  }
  const last = sections[sections.length - 1].getBoundingClientRect();
  return {
    index: sections.length,
    indicator: { left: last.left, top: last.bottom + 4, width: last.width, height: 3 },
  };
}

export function hitTestTabDrop(x: number, y: number): { index: number; indicator: Indicator } {
  const tabs = [...document.querySelectorAll<HTMLElement>("[data-page-tab]")];
  if (tabs.length === 0) return { index: 0, indicator: { left: 0, top: 0 } };
  for (let i = 0; i < tabs.length; i++) {
    const rect = tabs[i].getBoundingClientRect();
    // Même motif que hitTestDrop : on tient compte de y pour les layouts
    // multi-lignes (flex-wrap) où le x seul donne un index erroné.
    if (y < rect.top || (y <= rect.bottom && x < rect.left + rect.width / 2)) {
      return { index: i, indicator: { left: rect.left - 3, top: rect.top + 4, height: rect.height - 8 } };
    }
  }
  const last = tabs[tabs.length - 1].getBoundingClientRect();
  return { index: tabs.length, indicator: { left: last.right + 2, top: last.top + 4, height: last.height - 8 } };
}
