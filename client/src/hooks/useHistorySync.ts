import { useEffect, useRef } from "react";
import { useLatest } from "@/hooks/useLatest";
import type { Page } from "@/types";

/**
 * Synchronise l'historique du navigateur avec l'état de l'application :
 *  - l'URL (#nom-de-page) suit la page active, sans empiler d'entrée ;
 *  - démarrer une recherche empile une entrée #search ;
 *  - le bouton « Précédent » ferme d'abord la modale ouverte, puis efface la
 *    recherche, puis seulement ensuite revient à la page précédente.
 */
export function useHistorySync(opts: {
  activeId: string | null;
  pages: Page[];
  query: string;
  settingsOpen: boolean;
  nameEditorOpen: boolean;
  linkEditorOpen: boolean;
  confirmOpen: boolean;
  setActiveId: (id: string) => void;
  setQuery: (query: string) => void;
  closeSettings: () => void;
  closeNameEditor: () => void;
  closeLinkEditor: () => void;
  closeConfirm: () => void;
}) {
  const {
    activeId, pages, query, settingsOpen, nameEditorOpen, linkEditorOpen, confirmOpen,
    setActiveId, setQuery, closeSettings, closeNameEditor, closeLinkEditor, closeConfirm,
  } = opts;

  // Références « toujours à jour » lues par l'écouteur popstate (attaché une fois).
  const pagesRef = useLatest(pages);
  const queryRef = useLatest(query);
  const prevQueryRef = useRef("");

  // L'URL (#nom-de-page) suit la page active, en remplaçant l'entrée d'historique
  // (sans l'empiler). Ignoré en recherche : l'ancre #search reste en place.
  useEffect(() => {
    if (query || settingsOpen || nameEditorOpen || linkEditorOpen || confirmOpen || !activeId) return;
    const page = pages.find((p) => p.id === activeId);
    const hash = page ? encodeURIComponent(page.name.toLowerCase()) : activeId;
    history.replaceState(null, "", `#${hash}`);
  }, [activeId, pages, query, settingsOpen, nameEditorOpen, linkEditorOpen, confirmOpen]);

  // Empile #search une seule fois quand la recherche démarre.
  useEffect(() => {
    if (query && !prevQueryRef.current) history.pushState(null, "", "#search");
    prevQueryRef.current = query;
  }, [query]);

  // Ferme la modale, efface la recherche ou navigue entre pages sur « Précédent ».
  useEffect(() => {
    const onPop = () => {
      if (confirmOpen) { closeConfirm(); return; }
      if (settingsOpen) { closeSettings(); return; }
      if (nameEditorOpen) { closeNameEditor(); return; }
      if (linkEditorOpen) { closeLinkEditor(); return; }
      // Si une recherche est active, le retour l'efface (sans changer de page).
      if (queryRef.current) { setQuery(""); return; }
      // Navigation entre pages via le hash (nom ou UUID pour les vieux liens).
      const hash = decodeURIComponent(window.location.hash.slice(1)).toLowerCase();
      const target =
        pagesRef.current.find((p) => p.name.toLowerCase() === hash) ??
        pagesRef.current.find((p) => p.id === hash);
      if (target) setActiveId(target.id);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [settingsOpen, nameEditorOpen, linkEditorOpen, confirmOpen]);
}
