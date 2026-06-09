import { PencilIcon } from "@/components/icons";
import { IconTile } from "@/components/board/IconTile";
import { getDeepLinkDevice, isDeepLink, resolveHref, safeHref } from "@/lib/deepLink";
import type { DnD } from "@/dnd";
import type { BoardLink } from "@/types";
import { useI18n } from "@/i18n";

export function LinkCard({ link, editable, dnd, isSource, onEdit }: {
  link: BoardLink; editable: boolean; dnd: DnD; isSource: boolean; onEdit: (link: BoardLink) => void;
}) {
  const { t } = useI18n();
  const device = getDeepLinkDevice();
  const href = safeHref(resolveHref(link, device));
  const opensNativeApp = href ? isDeepLink(href) : false;
  return <a
    className={`card${isSource ? " dnd-source" : ""}`}
    href={href}
    target={opensNativeApp ? undefined : "_blank"}
    rel={opensNativeApp ? undefined : "noreferrer"}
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
