// Hook de glisser-déposer du home-board.
// Long-press (tactile) / seuil de déplacement (souris) pour saisir une carte ou
// une catégorie, puis dépôt : réordonnancement dans une catégorie, déplacement
// vers une autre catégorie, ou dépôt sur un onglet pour changer de page.
// Le fantôme et l'indicateur d'insertion sont positionnés par écritures DOM
// directes (pas de re-rendu React à chaque mouvement) pour la fluidité.
import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { hitTestCat, hitTestDrop, hitTestTab, hitTestTabDrop, type Indicator } from "@/dnd/hitTest";
import type { BoardLink, Category, Page } from "@/types";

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
  const pointer = useRef({ x: 0, y: 0 });
  const autoScrollRaf = useRef<number | null>(null);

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

    const stopAutoScroll = () => {
      if (autoScrollRaf.current != null) {
        cancelAnimationFrame(autoScrollRaf.current);
        autoScrollRaf.current = null;
      }
    };

    // Fait défiler le ruban horizontalement quand un élément glissé survole sa
    // hauteur près d'un bord. La cible est réévaluée en continu car les onglets
    // défilent sous le pointeur, même quand celui-ci reste immobile.
    const EDGE = 56;
    const autoScrollTick = () => {
      const track = document.querySelector<HTMLElement>(".tabs-track");
      if (track && s.started) {
        const rect = track.getBoundingClientRect();
        const { x, y } = pointer.current;
        let delta = 0;
        const overTrack = y >= rect.top && y <= rect.bottom;
        if (overTrack && x >= rect.left && x < rect.left + EDGE) {
          delta = -Math.ceil(2 + Math.min(1, (rect.left + EDGE - x) / EDGE) * 16);
        } else if (overTrack && x <= rect.right && x > rect.right - EDGE) {
          delta = Math.ceil(2 + Math.min(1, (x - (rect.right - EDGE)) / EDGE) * 16);
        }
        if (delta !== 0) {
          const before = track.scrollLeft;
          // « instant » : ignore le scroll-behavior:smooth du CSS, sinon le
          // défilement par image s'anime et n'avance pas.
          track.scrollBy({ left: delta, behavior: "instant" });
          if (track.scrollLeft !== before) {
            if (s.mode === "tab") {
              const hit = hitTestTabDrop(x, y);
              s.target = { kind: "tab", index: hit.index };
              showIndicator(hit.indicator);
            } else {
              const tab = hitTestTab(x, y);
              if (tab) {
                s.target = { kind: "page", pageId: tab.pageId };
                showIndicator(tab.indicator);
              }
            }
          }
        }
      }
      autoScrollRaf.current = requestAnimationFrame(autoScrollTick);
    };

    const start = (x: number, y: number) => {
      if (s.started) return;
      s.started = true;
      pointer.current = { x, y };
      document.body.classList.add("dnd-active");
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch { /* ignore */ } }
      setDrag(
        s.mode === "cat" ? { mode: "cat", category: s.category! } :
        s.mode === "tab" ? { mode: "tab", page: s.page! } :
        { mode: "card", link: s.link! },
      );
      autoScrollRaf.current = requestAnimationFrame(autoScrollTick);
      requestAnimationFrame(() => positionGhost(x, y));
    };

    const onMove = (event: PointerEvent) => {
      const dx = event.clientX - s.x0;
      const dy = event.clientY - s.y0;
      if (!s.started) {
        if (s.pointerType !== "touch") {
          if (Math.hypot(dx, dy) > 6) start(event.clientX, event.clientY);
        } else if (Math.hypot(dx, dy) > 14 && s.timer) {
          // Mouvement rapide avant 360 ms → défilement, pas un long-press.
          // On abandonne le DnD et on restitue le toucher au navigateur.
          clearTimeout(s.timer);
          s.timer = null;
          detach();
          return;
        }
        if (!s.started) return;
      }
      event.preventDefault();
      positionGhost(event.clientX, event.clientY);
      pointer.current = { x: event.clientX, y: event.clientY };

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

    // Bloque le scroll natif UNIQUEMENT pendant un drag actif. Tant que le drag
    // n'a pas démarré (avant le long-press de 360 ms), on laisse le navigateur
    // gérer le scroll nativement (rapide, avec inertie). Au démarrage du drag, le
    // doigt est immobile : aucun scroll n'a commencé, donc preventDefault est
    // respecté par iOS/Android et le scroll ne démarrera pas. Le toucher étant
    // non-passif, le navigateur attend ce JS avant de scroller.
    const onTouchMove = (event: TouchEvent) => {
      if (s.started) event.preventDefault();
    };

    const detach = () => {
      stopAutoScroll();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("touchmove", onTouchMove);
    };

    const attach = () => {
      window.addEventListener("pointermove", onMove, { passive: false });
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
      window.addEventListener("contextmenu", onContextMenu);
      window.addEventListener("touchmove", onTouchMove, { passive: false });
    };

    // Démarrage commun aux trois types de saisie : réinitialise la session, attache
    // les écouteurs globaux et arme le long-press tactile (360 ms).
    const begin = (event: ReactPointerEvent, fields: Partial<Session>) => {
      Object.assign(s, {
        x0: event.clientX, y0: event.clientY, started: false,
        pointerType: event.pointerType, target: null,
        link: undefined, category: undefined, page: undefined, fromCat: undefined,
        ...fields,
      });
      attach();
      if (event.pointerType === "touch") {
        s.timer = window.setTimeout(() => start(event.clientX, event.clientY), 360);
      }
    };

    const onCardPointerDown = (event: ReactPointerEvent, catId: string, link: BoardLink) => {
      if (event.button === 1 || event.button === 2) return;
      if ((event.target as HTMLElement).closest(".card-edit")) return;
      begin(event, { mode: "card", fromCat: catId, link });
    };

    const onCatPointerDown = (event: ReactPointerEvent, category: Category) => {
      if (event.button === 1 || event.button === 2) return;
      begin(event, { mode: "cat", category });
    };

    const onTabPointerDown = (event: ReactPointerEvent, page: Page) => {
      if (event.button === 1 || event.button === 2) return;
      begin(event, { mode: "tab", page });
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
