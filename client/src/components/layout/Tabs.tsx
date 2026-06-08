import { useEffect, useRef, useState } from "react";
import { ChevronIcon, CloseIcon, PlusIcon } from "@/components/icons";
import type { DnD } from "@/dnd";
import type { Page } from "@/types";
import { useI18n } from "@/i18n";

export function Tabs({ pages, activeId, editable, dnd, draggingPageId, onSelect, onAdd, onEdit, onDelete }: {
  pages: Page[]; activeId: string | null; editable: boolean; dnd: DnD; draggingPageId: string | null;
  onSelect: (id: string) => void; onAdd: () => void; onEdit: (page: Page) => void; onDelete: (page: Page) => void;
}) {
  const { t } = useI18n();
  const trackRef = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState({ left: false, right: false });

  // Détecte de quel(s) côté(s) des onglets sont masqués, pour afficher les
  // chevrons et le dégradé de bord uniquement quand c'est utile.
  const updateOverflow = () => {
    const el = trackRef.current;
    if (!el) return;
    const left = el.scrollLeft > 1;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setOverflow((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  };

  useEffect(() => {
    updateOverflow();
    const el = trackRef.current;
    if (!el) return;
    const observer = new ResizeObserver(updateOverflow);
    observer.observe(el);
    return () => observer.disconnect();
  }, [pages.length]);

  // Garde l'onglet actif visible (sans faire défiler la page verticalement).
  useEffect(() => {
    const el = trackRef.current?.querySelector<HTMLElement>(`[data-page-tab="${activeId}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
  }, [activeId, pages.length]);

  // Convertit le défilement vertical de la molette en défilement horizontal du
  // ruban (listener non passif requis pour pouvoir appeler preventDefault).
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      el.scrollLeft += event.deltaY;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (el) el.scrollBy({ left: direction * Math.max(160, el.clientWidth * 0.7), behavior: "smooth" });
  };

  return <nav className="tabs">
    <div className={`tabs-strip${overflow.left ? " overflow-left" : ""}${overflow.right ? " overflow-right" : ""}`}>
      <button type="button" className="tabs-nav prev" aria-hidden="true" tabIndex={-1} onClick={() => scrollByStep(-1)}><ChevronIcon /></button>
      <div className="tabs-track" ref={trackRef} onScroll={updateOverflow}>
        {pages.map((page) => <div
          key={page.id}
          data-page-tab={page.id}
          className={`tab${page.id === activeId ? " active" : ""}${draggingPageId === page.id ? " dnd-source" : ""}`}
          onClick={() => { if (!dnd.suppressClick()) onSelect(page.id); }}
          onDoubleClick={() => editable && onEdit(page)}
          onPointerDown={editable ? (event) => dnd.onTabPointerDown(event, page) : undefined}
        >
          <span>{page.name}</span>
          {editable && page.id === activeId && <button className="tab-close" title={t("delete")} onClick={(event) => { event.stopPropagation(); onDelete(page); }}><CloseIcon /></button>}
        </div>)}
      </div>
      <button type="button" className="tabs-nav next" aria-hidden="true" tabIndex={-1} onClick={() => scrollByStep(1)}><ChevronIcon /></button>
    </div>
    {editable && pages.length > 0 && <button className="tab-add" title={t("newPage")} onClick={onAdd}><PlusIcon /></button>}
  </nav>;
}
