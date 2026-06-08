import { CloseIcon, PlusIcon } from "@/components/icons";
import type { DnD } from "@/dnd";
import type { Page } from "@/types";

export function Tabs({ pages, activeId, editable, dnd, draggingPageId, onSelect, onAdd, onEdit, onDelete }: {
  pages: Page[]; activeId: string | null; editable: boolean; dnd: DnD; draggingPageId: string | null;
  onSelect: (id: string) => void; onAdd: () => void; onEdit: (page: Page) => void; onDelete: (page: Page) => void;
}) {
  return <nav className="tabs">
    {pages.map((page) => <div
      key={page.id}
      data-page-tab={page.id}
      className={`tab${page.id === activeId ? " active" : ""}${draggingPageId === page.id ? " dnd-source" : ""}`}
      onClick={() => { if (!dnd.suppressClick()) onSelect(page.id); }}
      onDoubleClick={() => editable && onEdit(page)}
      onPointerDown={editable ? (event) => dnd.onTabPointerDown(event, page) : undefined}
    >
      <span>{page.name}</span>
      {editable && page.id === activeId && <button className="tab-close" title="Supprimer" onClick={(event) => { event.stopPropagation(); onDelete(page); }}><CloseIcon /></button>}
    </div>)}
    {editable && pages.length > 0 && <button className="tab-add" title="Nouvelle page" onClick={onAdd}><PlusIcon /></button>}
  </nav>;
}
