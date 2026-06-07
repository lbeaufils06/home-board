// Glisser-déposer du home-board.
// Long-press (tactile) / seuil de déplacement (souris) pour saisir une carte ou
// une catégorie, puis dépôt : réordonnancement dans une catégorie, déplacement
// vers une autre catégorie, ou dépôt sur un onglet pour changer de page.
// Le fantôme et l'indicateur d'insertion sont positionnés par écritures DOM
// directes (pas de re-rendu React à chaque mouvement) pour la fluidité.
import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { BoardLink, Category, Page } from "./types";
import { IconTile } from "./components";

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

// ---- Hit-testing (lit le DOM rendu) ----------------------------------------
type Indicator = { left: number; top: number; width?: number; height?: number; box?: boolean };

function hitTestTab(x: number, y: number): { pageId: string; indicator: Indicator } | null {
  const element = document.elementFromPoint(x, y);
  const tab = element?.closest<HTMLElement>("[data-page-tab]");
  if (!tab) return null;
  const rect = tab.getBoundingClientRect();
  return {
    pageId: tab.getAttribute("data-page-tab") ?? "",
    indicator: { left: rect.left - 2, top: rect.top - 2, width: rect.width + 4, height: rect.height + 4, box: true },
  };
}

function hitTestDrop(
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

function hitTestCat(x: number, y: number): { index: number; indicator?: Indicator } {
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

function hitTestTabDrop(x: number, y: number): { index: number; indicator: Indicator } {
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

// ---- Hook -------------------------------------------------------------------
type Target =
  | { kind: "card"; catId: string; index: number }
  | { kind: "cat"; index: number }
  | { kind: "tab"; index: number }
  | { kind: "page"; pageId: string }
  | null;

type Drag =
  | { mode: "card"; link: BoardLink }
  | { mode: "cat"; category: Category }
  | { mode: "tab"; page: Page }
  | null;

export type DnDCommit = {
  moveLink: (id: string, toCatId: string, toIndex: number, fromCatId: string) => void;
  moveCategory: (id: string, toIndex: number) => void;
  moveLinkToPage: (id: string, toPageId: string) => void;
  moveCategoryToPage: (id: string, toPageId: string) => void;
  movePage: (id: string, toIndex: number) => void;
};

type Session = {
  mode: "card" | "cat" | "tab";
  x0: number;
  y0: number;
  pointerType: string;
  started: boolean;
  suppress: boolean;
  timer: number | null;
  scrolling: boolean; // scroll manuel quand touch-action:none bloque le natif
  prevX: number;
  prevY: number;
  link?: BoardLink;
  fromCat?: string;
  category?: Category;
  page?: Page;
  target: Target;
};

export function useDnD(editable: boolean, commit: DnDCommit) {
  const [drag, setDrag] = useState<Drag>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLDivElement>(null);
  const state = useRef<Session>({} as Session);

  const api = useMemo(() => {
    const s = state.current;

    const positionGhost = (x: number, y: number) => {
      if (ghostRef.current) ghostRef.current.style.transform = `translate(${x + 14}px, ${y + 16}px)`;
    };
    const showIndicator = (indicator: Indicator | null | undefined) => {
      const element = indicatorRef.current;
      if (!element) return;
      if (!indicator) {
        element.style.display = "none";
        return;
      }
      element.className = "drop-indicator" + (indicator.box ? " as-box" : "");
      element.style.display = "block";
      element.style.left = `${indicator.left}px`;
      element.style.top = `${indicator.top}px`;
      element.style.width = `${indicator.width ?? 3}px`;
      element.style.height = `${indicator.height ?? 3}px`;
    };

    const start = (x: number, y: number) => {
      if (s.started) return;
      s.started = true;
      document.body.classList.add("dnd-active");
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch { /* ignore */ } }
      setDrag(
        s.mode === "cat" ? { mode: "cat", category: s.category! } :
        s.mode === "tab" ? { mode: "tab", page: s.page! } :
        { mode: "card", link: s.link! },
      );
      requestAnimationFrame(() => positionGhost(x, y));
    };

    const onMove = (event: PointerEvent) => {
      const dx = event.clientX - s.x0;
      const dy = event.clientY - s.y0;
      if (!s.started) {
        if (s.pointerType === "touch" && s.scrolling) {
          // Scroll manuel : touch-action:none bloque le scroll natif sur les
          // éléments draggables, on le restitue à la main ici.
          window.scrollBy(s.prevX - event.clientX, s.prevY - event.clientY);
          s.prevX = event.clientX;
          s.prevY = event.clientY;
          return;
        }
        if (s.pointerType !== "touch") {
          if (Math.hypot(dx, dy) > 6) start(event.clientX, event.clientY);
        } else if (Math.hypot(dx, dy) > 14 && s.timer) {
          // Mouvement rapide → l'utilisateur fait défiler, pas un long-press.
          // On annule le timer et on bascule en mode scroll manuel sans détacher.
          clearTimeout(s.timer);
          s.timer = null;
          s.scrolling = true;
          s.prevX = event.clientX;
          s.prevY = event.clientY;
          return;
        }
        if (!s.started) return;
      }
      event.preventDefault();
      positionGhost(event.clientX, event.clientY);

      if (s.mode === "tab") {
        const hit = hitTestTabDrop(event.clientX, event.clientY);
        s.target = { kind: "tab", index: hit.index };
        showIndicator(hit.indicator);
      } else {
        const tab = hitTestTab(event.clientX, event.clientY);
        if (tab) {
          s.target = { kind: "page", pageId: tab.pageId };
          showIndicator(tab.indicator);
        } else if (s.mode === "cat") {
          const hit = hitTestCat(event.clientX, event.clientY);
          s.target = { kind: "cat", index: hit.index };
          showIndicator(hit.indicator);
        } else {
          const hit = hitTestDrop(event.clientX, event.clientY);
          s.target = hit.catId != null ? { kind: "card", catId: hit.catId, index: hit.index } : null;
          showIndicator(hit.catId != null ? hit.indicator : null);
        }
      }

      const margin = 90;
      if (event.clientY < margin) window.scrollBy(0, -14);
      else if (event.clientY > window.innerHeight - margin) window.scrollBy(0, 14);
    };

    const onUp = () => {
      if (s.timer) { clearTimeout(s.timer); s.timer = null; }
      s.scrolling = false;
      detach();
      if (s.started) {
        s.suppress = true;
        const target = s.target;
        if (s.mode === "card" && s.link) {
          if (target?.kind === "page") commit.moveLinkToPage(s.link.id, target.pageId);
          else if (target?.kind === "card") commit.moveLink(s.link.id, target.catId, target.index, s.fromCat!);
        } else if (s.mode === "cat" && s.category) {
          if (target?.kind === "page") commit.moveCategoryToPage(s.category.id, target.pageId);
          else if (target?.kind === "cat") commit.moveCategory(s.category.id, target.index);
        } else if (s.mode === "tab" && s.page) {
          if (target?.kind === "tab") commit.movePage(s.page.id, target.index);
        }
        setTimeout(() => { s.suppress = false; }, 400);
      }
      document.body.classList.remove("dnd-active");
      s.started = false;
      if (indicatorRef.current) indicatorRef.current.style.display = "none";
      setDrag(null);
    };

    // Empêche le menu contextuel Android (long-press) pendant un drag potentiel.
    const onContextMenu = (e: Event) => e.preventDefault();

    const detach = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("contextmenu", onContextMenu);
    };

    const attach = () => {
      window.addEventListener("pointermove", onMove, { passive: false });
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
      window.addEventListener("contextmenu", onContextMenu);
    };

    const onCardPointerDown = (event: ReactPointerEvent, catId: string, link: BoardLink) => {
      if (event.button === 1 || event.button === 2) return;
      if ((event.target as HTMLElement).closest(".card-edit")) return;
      Object.assign(s, {
        mode: "card", x0: event.clientX, y0: event.clientY, fromCat: catId, link,
        category: undefined, started: false, pointerType: event.pointerType, target: null,
        scrolling: false, prevX: 0, prevY: 0,
      });
      attach();
      if (event.pointerType === "touch") {
        s.timer = window.setTimeout(() => start(event.clientX, event.clientY), 360);
      }
    };

    const onCatPointerDown = (event: ReactPointerEvent, category: Category) => {
      if (event.button === 1 || event.button === 2) return;
      Object.assign(s, {
        mode: "cat", x0: event.clientX, y0: event.clientY, category, link: undefined,
        started: false, pointerType: event.pointerType, target: null,
        scrolling: false, prevX: 0, prevY: 0,
      });
      attach();
      if (event.pointerType === "touch") {
        s.timer = window.setTimeout(() => start(event.clientX, event.clientY), 360);
      }
    };

    const onTabPointerDown = (event: ReactPointerEvent, page: Page) => {
      if (event.button === 1 || event.button === 2) return;
      Object.assign(s, {
        mode: "tab", x0: event.clientX, y0: event.clientY, page, link: undefined,
        category: undefined, started: false, pointerType: event.pointerType, target: null,
        scrolling: false, prevX: 0, prevY: 0,
      });
      attach();
      if (event.pointerType === "touch") {
        s.timer = window.setTimeout(() => start(event.clientX, event.clientY), 360);
      }
    };

    const suppressClick = () => s.suppress;

    return { onCardPointerDown, onCatPointerDown, onTabPointerDown, suppressClick };
  }, [commit]);

  const noop = useMemo(
    () => ({
      onCardPointerDown: (_event: ReactPointerEvent, _catId: string, _link: BoardLink) => {},
      onCatPointerDown: (_event: ReactPointerEvent, _category: Category) => {},
      onTabPointerDown: (_event: ReactPointerEvent, _page: Page) => {},
      suppressClick: () => false,
    }),
    [],
  );

  return {
    ...(editable ? api : noop),
    drag,
    ghostRef,
    indicatorRef,
    draggingId: drag?.mode === "card" ? drag.link.id : null,
    draggingCatId: drag?.mode === "cat" ? drag.category.id : null,
    draggingPageId: drag?.mode === "tab" ? drag.page.id : null,
  };
}

export type DnD = ReturnType<typeof useDnD>;

export function DragOverlay({ drag, ghostRef, indicatorRef }: Pick<DnD, "drag" | "ghostRef" | "indicatorRef">) {
  return <>
    <div ref={indicatorRef} className="drop-indicator" style={{ display: "none" }} />
    {drag?.mode === "card" && (
      <div ref={ghostRef} className="drag-ghost" style={{ transform: "translate(-9999px,-9999px)" }}>
        <div className="card">
          <IconTile link={drag.link} />
          <div className="card-body">
            <div className="card-title">{drag.link.title}</div>
            {drag.link.description && <div className="card-desc">{drag.link.description}</div>}
          </div>
        </div>
      </div>
    )}
    {drag?.mode === "cat" && (
      <div ref={ghostRef} className="cat-ghost" style={{ transform: "translate(-9999px,-9999px)" }}>
        <div className="cat-pill">{drag.category.name}</div>
      </div>
    )}
    {drag?.mode === "tab" && (
      <div ref={ghostRef} className="cat-ghost" style={{ transform: "translate(-9999px,-9999px)" }}>
        <div className="cat-pill">{drag.page.name}</div>
      </div>
    )}
  </>;
}
