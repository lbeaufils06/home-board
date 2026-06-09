import { useCallback, useRef, useState } from "react";
import { ApiError, api } from "@/api";
import type {
  BoardLink,
  Category,
  DashboardOrder,
  DashboardSnapshot,
  Page,
} from "@/types";

function resolveActivePage(pages: Page[], current: string | null) {
  if (pages.some((page) => page.id === current)) return current;
  const hash = decodeURIComponent(window.location.hash.slice(1)).toLowerCase();
  return (
    pages.find((page) => page.name.toLowerCase() === hash)?.id ??
    pages.find((page) => page.id === hash)?.id ??
    pages[0]?.id ??
    null
  );
}

export function useDashboardData() {
  const [pages, setPages] = useState<Page[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [links, setLinks] = useState<BoardLink[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setErrorState] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const revisionRef = useRef(0);
  const orderChainRef = useRef<Promise<void>>(Promise.resolve());
  const pendingOrdersRef = useRef(0);

  const setError = useCallback((message: string | null) => {
    setErrorState(message);
    setErrorCode(null);
  }, []);

  const applySnapshot = useCallback((snapshot: DashboardSnapshot) => {
    revisionRef.current = snapshot.revision;
    setPages(snapshot.pages);
    setCategories(snapshot.categories);
    setLinks(snapshot.links);
    setActiveId((current) => resolveActivePage(snapshot.pages, current));
  }, []);

  const refreshDashboard = useCallback(async () => {
    const snapshot = await api.dashboard.get();
    applySnapshot(snapshot);
    return snapshot;
  }, [applySnapshot]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      await refreshDashboard();
      setError(null);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Impossible de charger le tableau",
      );
    } finally {
      setLoading(false);
    }
  }, [refreshDashboard, setError]);

  const persistOrder = useCallback((order: DashboardOrder) => {
    pendingOrdersRef.current += 1;
    setSavingOrder(true);
    const task = orderChainRef.current
      .catch(() => undefined)
      .then(async () => {
        const snapshot = await api.dashboard.reorder(
          revisionRef.current,
          order,
        );
        revisionRef.current = snapshot.revision;
        setError(null);
      })
      .catch(async (reason) => {
        if (reason instanceof ApiError && reason.code === "DASHBOARD_CHANGED") {
          setErrorState(reason.message);
          setErrorCode(reason.code);
        } else {
          setError(
            reason instanceof Error
              ? reason.message
              : "Échec de l’enregistrement",
          );
        }
        try {
          await refreshDashboard();
        } catch (refreshReason) {
          setError(
            refreshReason instanceof Error
              ? refreshReason.message
              : "Impossible de recharger le tableau",
          );
        }
      })
      .finally(() => {
        pendingOrdersRef.current -= 1;
        if (pendingOrdersRef.current === 0) setSavingOrder(false);
      });
    orderChainRef.current = task;
  }, [refreshDashboard, setError]);

  return {
    pages,
    setPages,
    categories,
    setCategories,
    links,
    setLinks,
    activeId,
    setActiveId,
    loading,
    error,
    errorCode,
    setError,
    savingOrder,
    revisionRef,
    refreshDashboard,
    loadDashboard,
    persistOrder,
  };
}
