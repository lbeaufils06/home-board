import { IconTile } from "@/components/board/IconTile";
import type { DnD } from "@/dnd/useDnD";

export function DragOverlay({ drag, ghostRef, indicatorRef }: Pick<DnD, "drag" | "ghostRef" | "indicatorRef">) {
  return <>
    <div ref={indicatorRef} className="drop-indicator" style={{ display: "none" }} />
    {drag?.mode === "card" && (
      <div ref={ghostRef} className="drag-ghost" style={{ transform: "translate(-9999px,-9999px)" }}>
        <div className="card">
          <IconTile link={drag.link} />
          <div className="card-body">
            <div className="card-title">{drag.link.title}</div>
            {drag.link.description && <div className="card-desc">{drag.link.description}</div>}
          </div>
        </div>
      </div>
    )}
    {drag?.mode === "cat" && (
      <div ref={ghostRef} className="cat-ghost" style={{ transform: "translate(-9999px,-9999px)" }}>
        <div className="cat-pill">{drag.category.name}</div>
      </div>
    )}
    {drag?.mode === "tab" && (
      <div ref={ghostRef} className="cat-ghost" style={{ transform: "translate(-9999px,-9999px)" }}>
        <div className="cat-pill">{drag.page.name}</div>
      </div>
    )}
  </>;
}
