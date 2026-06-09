import { PencilIcon } from "@/components/icons";
import { IconTile } from "@/components/board/IconTile";
import type { DnD } from "@/dnd";
import type { BoardLink } from "@/types";
import { useI18n } from "@/i18n";

// Neutralise au rendu un href dont le schéma serait exécuté par le navigateur
// (javascript:, data:, vbscript:) — défense en profondeur en plus de la validation serveur.
const DANGEROUS_HREF = /^\s*(javascript|data|vbscript):/i;
function safeHref(url: string): string | undefined {
  return DANGEROUS_HREF.test(url.replace(/[\t\n\r]/g, "")) ? undefined : url;
}

export function LinkCard({ link, editable, dnd, isSource, onEdit }: {
  link: BoardLink; editable: boolean; dnd: DnD; isSource: boolean; onEdit: (link: BoardLink) => void;
}) {
  const { t } = useI18n();
  return <a
    className={`card${isSource ? " dnd-source" : ""}`}
    href={safeHref(link.url)}
    target="_blank"
    rel="noreferrer"
    draggable={false}
    onPointerDown={editable ? (event) => dnd.onCardPointerDown(event, link.categoryId, link) : undefined}
    onPointerMove={(event) => {
      // Projecteur de survol : le voile suit le curseur horizontalement (souris uniquement).
      if (event.pointerType !== "mouse") return;
      const rect = event.currentTarget.getBoundingClientRect();
      event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    }}
    onClick={(event) => {
      if (dnd.suppressClick()) { event.preventDefault(); return; }
      if (editable) { event.preventDefault(); onEdit(link); }
    }}
  >
    <IconTile link={link} />
    <div className="card-body"><div className="card-title">{link.title}</div>{link.description && <div className="card-desc">{link.description}</div>}</div>
    {editable && <button className="card-edit" title={t("edit")} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onEdit(link); }}><PencilIcon /></button>}
  </a>;
}
