import { useEffect, useState } from "react";
import { GlobeIcon, PencilIcon } from "@/components/icons";
import { IconTile } from "@/components/board/IconTile";
import { getDevice, resolveHref, safeHref } from "@/lib/deepLink";
import type { DnD } from "@/dnd";
import type { BoardLink, Device } from "@/types";
import { useI18n } from "@/i18n";

// Suit le type d'appareil courant pour que le href s'adapte au redimensionnement.
function useDevice(): Device {
  const [device, setDevice] = useState<Device>(getDevice);
  useEffect(() => {
    const onResize = () => setDevice(getDevice());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return device;
}

export function LinkCard({ link, editable, dnd, isSource, onEdit }: {
  link: BoardLink; editable: boolean; dnd: DnD; isSource: boolean; onEdit: (link: BoardLink) => void;
}) {
  const { t } = useI18n();
  const device = useDevice();
  // Le deep link ouvre l'app sur les appareils ciblés ; l'URL web reste le repli.
  const deepLinkActive = !!link.deepLink && (link.deepLinkScope?.includes(device) ?? false);
  const webHref = safeHref(link.url);
  return <a
    className={`card${isSource ? " dnd-source" : ""}`}
    href={safeHref(resolveHref(link, device))}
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
    {!editable && deepLinkActive && webHref && <button type="button" className="card-web" title={t("openWeb")} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.preventDefault(); event.stopPropagation(); window.open(webHref, "_blank", "noopener,noreferrer"); }}><GlobeIcon /></button>}
  </a>;
}
