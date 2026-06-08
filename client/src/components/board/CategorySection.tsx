import { useMemo } from "react";
import { PencilIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { LinkCard } from "@/components/board/LinkCard";
import type { DnD } from "@/dnd";
import { matchesQuery } from "@/lib/search";
import type { BoardLink, Category } from "@/types";
import { useI18n } from "@/i18n";

export function CategorySection({ category, links, query, editable, dnd, draggingId, draggingCatId, onAdd, onEditCategory, onDeleteCategory, onEditLink }: {
  category: Category; links: BoardLink[]; query: string; editable: boolean; dnd: DnD;
  draggingId: string | null; draggingCatId: string | null; onAdd: (category: Category) => void;
  onEditCategory: (category: Category) => void; onDeleteCategory: (category: Category) => void;
  onEditLink: (link: BoardLink) => void;
}) {
  const { t } = useI18n();
  const filtered = useMemo(() => {
    const ordered = [...links].sort((a, b) => a.position - b.position);
    return query ? ordered.filter((link) => matchesQuery(link, query)) : ordered;
  }, [links, query]);
  if (query && filtered.length === 0) return null;
  return <section className={`section${draggingCatId === category.id ? " cat-dragging" : ""}`} data-cat={category.id}>
    <div className="section-head">
      <h2
        className={editable ? "draggable" : ""}
        title={editable ? t("dragToMove") : undefined}
        onPointerDown={editable ? (event) => dnd.onCatPointerDown(event, category) : undefined}
      >{category.name}</h2>
      <span className="section-count">{query ? filtered.length : links.length}</span><div className="section-line" />
      {editable && <>
        <button className="sec-tool" title={t("rename")} onClick={() => onEditCategory(category)}><PencilIcon /></button>
        <button className="sec-tool danger" title={t("delete")} onClick={() => onDeleteCategory(category)}><TrashIcon /></button>
        <button className="section-add" onClick={() => onAdd(category)}><PlusIcon /> {t("add")}</button>
      </>}
    </div>
    <div className="grid" data-cat-grid={category.id}>
      {filtered.map((link) => <LinkCard key={link.id} link={link} editable={editable} dnd={dnd} isSource={draggingId === link.id} onEdit={onEditLink} />)}
      {editable && !query && <button className="add-card" onClick={() => onAdd(category)}><PlusIcon /> {t("newLink")}</button>}
    </div>
  </section>;
}
