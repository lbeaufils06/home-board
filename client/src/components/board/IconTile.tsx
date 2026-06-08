import { useEffect, useState } from "react";
import { resolveAssetUrl } from "@/api";
import type { BoardLink } from "@/types";

function hue(text: string) {
  return [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 360, 0);
}
function initials(text: string) {
  const parts = text.trim().split(/[\s._-]+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0]?.slice(0, 2) || "?").toUpperCase();
}

export function IconTile({ link }: { link: BoardLink }) {
  const [failed, setFailed] = useState(false);
  const source = link.icon
    ? resolveAssetUrl(link.icon)
    : link.domain
      ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(link.domain)}&sz=128`
      : null;
  useEffect(() => setFailed(false), [source]);
  return <div className="tile">{source && !failed
    ? <img src={source} alt="" onError={() => setFailed(true)} />
    : <div className="tile-letter" style={{ background: `linear-gradient(145deg, oklch(.68 .16 ${hue(link.title)}), oklch(.47 .16 ${(hue(link.title) + 45) % 360}))` }}>{initials(link.title)}</div>}
  </div>;
}
