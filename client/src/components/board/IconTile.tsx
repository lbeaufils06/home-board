import { useState } from "react";
import { resolveAssetUrl } from "@/api";
import { isFaviconFailed, markFaviconFailed } from "@/lib/faviconCache";
import { initials } from "@/lib/initials";
import type { BoardLink } from "@/types";

function hue(text: string) {
  return [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 360, 0);
}
export function IconTile({ link }: { link: BoardLink }) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  // On n'interroge le favicon que si le domaine n'est pas déjà connu en échec.
  const faviconSource = link.domain && !isFaviconFailed(link.domain)
    ? `/api/favicon?domain=${encodeURIComponent(link.domain)}`
    : null;
  const source = link.icon ? resolveAssetUrl(link.icon) : faviconSource;
  return <div className="tile">{source && failedSource !== source
    ? <img src={source} alt="" onError={() => {
        // Échec d'un favicon : on mémorise le domaine pour ne plus le redemander.
        if (source === faviconSource && link.domain) markFaviconFailed(link.domain);
        setFailedSource(source);
      }} />
    : <div className="tile-letter" style={{ background: `linear-gradient(145deg, oklch(.68 .16 ${hue(link.title)}), oklch(.47 .16 ${(hue(link.title) + 45) % 360}))` }}>{initials(link.title)}</div>}
  </div>;
}
