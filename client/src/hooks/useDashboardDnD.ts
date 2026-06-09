import { useMemo, type Dispatch, type SetStateAction } from "react";
import {
  moveCategoryToPage,
  moveLinkToPage,
  reorderCategory,
  reorderLink,
  reorderPage,
  useDnD,
  type DnDCommit,
} from "@/dnd";
import { useLatest } from "@/hooks/useLatest";
import type {
  BoardLink,
  Category,
  DashboardOrder,
  Page,
} from "@/types";

type DashboardDnDOptions = {
  enabled: boolean;
  pages: Page[];
  categories: Category[];
  links: BoardLink[];
  activeId: string | null;
  setPages: Dispatch<SetStateAction<Page[]>>;
  setCategories: Dispatch<SetStateAction<Category[]>>;
  setLinks: Dispatch<SetStateAction<BoardLink[]>>;
  persistOrder: (order: DashboardOrder) => void;
};

export function useDashboardDnD({
  enabled,
  pages,
  categories,
  links,
  activeId,
  setPages,
  setCategories,
  setLinks,
  persistOrder,
}: DashboardDnDOptions) {
  const pagesRef = useLatest(pages);
  const categoriesRef = useLatest(categories);
  const linksRef = useLatest(links);
  const activeIdRef = useLatest(activeId);

  const commit = useMemo<DnDCommit>(() => {
    const saveOrder = (order: Partial<DashboardOrder>) => {
      const completeOrder: DashboardOrder = {
        pages: order.pages ?? [],
        categories: order.categories ?? [],
        links: order.links ?? [],
      };
      if (
        completeOrder.pages.length ||
        completeOrder.categories.length ||
        completeOrder.links.length
      ) {
        persistOrder(completeOrder);
      }
    };
    return {
      moveLink: (id, toCategoryId, toIndex, fromCategoryId) => {
        const result = reorderLink(
          linksRef.current,
          id,
          toCategoryId,
          toIndex,
          fromCategoryId,
        );
        setLinks(result.links);
        const changed = new Set(result.changedIds);
        saveOrder({
          links: result.links
            .filter((link) => changed.has(link.id))
            .map(({ id, categoryId, position }) => ({
              id, categoryId, position,
            })),
        });
      },
      moveCategory: (id, toIndex) => {
        if (!activeIdRef.current) return;
        const result = reorderCategory(
          categoriesRef.current,
          id,
          toIndex,
          activeIdRef.current,
        );
        setCategories(result.categories);
        const changed = new Set(result.changedIds);
        saveOrder({
          categories: result.categories
            .filter((category) => changed.has(category.id))
            .map(({ id, pageId, position }) => ({ id, pageId, position })),
        });
      },
      moveLinkToPage: (id, pageId) => {
        if (pageId === activeIdRef.current) return;
        const result = moveLinkToPage(
          linksRef.current,
          categoriesRef.current,
          id,
          pageId,
        );
        setLinks(result.links);
        const changed = new Set(result.changedIds);
        saveOrder({
          links: result.links
            .filter((link) => changed.has(link.id))
            .map(({ id, categoryId, position }) => ({
              id, categoryId, position,
            })),
        });
      },
      moveCategoryToPage: (id, pageId) => {
        const result = moveCategoryToPage(
          categoriesRef.current,
          id,
          pageId,
        );
        setCategories(result.categories);
        const changed = new Set(result.changedIds);
        saveOrder({
          categories: result.categories
            .filter((category) => changed.has(category.id))
            .map(({ id, pageId, position }) => ({ id, pageId, position })),
        });
      },
      movePage: (id, toIndex) => {
        const result = reorderPage(pagesRef.current, id, toIndex);
        setPages(result.pages);
        const changed = new Set(result.changedIds);
        saveOrder({
          pages: result.pages
            .filter((page) => changed.has(page.id))
            .map(({ id, position }) => ({ id, position })),
        });
      },
    };
  }, [persistOrder, setCategories, setLinks, setPages]);

  return useDnD(enabled, commit);
}
