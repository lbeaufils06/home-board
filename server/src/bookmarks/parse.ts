// Parseur du format « Netscape Bookmark File » (export standard des navigateurs).
// Le fichier est du HTML laxiste (<DT>/<A> souvent non fermés) : on ne l'analyse
// donc pas avec un parseur XML strict, mais via un automate à pile sur les seules
// balises significatives — <H3> (dossier), <A> (favori), <DL>/<\/DL> (imbrication).

import { capitalizeFirst, firstParenthetical, stripParentheses } from "./text";
import type { LinkDeviceScope } from "../repositories/linkRepository";

export type ParsedBookmark = {
  // Chemin des dossiers, du 1er niveau jusqu'au dossier contenant le favori.
  path: string[];
  title: string;
  url: string;
  image: string | null;
  description: string | null;
  deepLink: string | null;
  deepLinkScope: LinkDeviceScope[] | null;
};

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function decodeEntities(value: string): string {
  return value.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const isHex = code[1] === "x" || code[1] === "X";
      const point = isHex ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(point) ? String.fromCodePoint(point) : match;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });
}

function readAttribute(tag: string, name: string): string | null {
  const match = tag.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`, "i"));
  return match ? decodeEntities(match[1]) : null;
}

function readImage(tag: string): string | null {
  const image = readAttribute(tag, "data-img")?.trim();
  return image &&
    (/^https?:\/\//i.test(image) ||
      /^data:image\//i.test(image) ||
      image.startsWith("/uploads/"))
    ? image
    : null;
}

const DEEP_LINK_DEVICES = new Set<LinkDeviceScope>(["android", "ios", "desktop"]);

function readDeepLink(tag: string): {
  deepLink: string | null;
  deepLinkScope: LinkDeviceScope[] | null;
} {
  const deepLink = readAttribute(tag, "data-deeplink")?.trim();
  const devices = readAttribute(tag, "data-deeplink-device")
    ?.split(",")
    .map((device) => device.trim().toLowerCase())
    .filter((device): device is LinkDeviceScope =>
      DEEP_LINK_DEVICES.has(device as LinkDeviceScope),
    );

  if (!deepLink || !devices?.length) {
    return { deepLink: null, deepLinkScope: null };
  }

  try {
    const protocol = new URL(deepLink).protocol;
    if (["http:", "https:", "javascript:", "data:", "vbscript:"].includes(protocol)) {
      return { deepLink: null, deepLinkScope: null };
    }
  } catch {
    return { deepLink: null, deepLinkScope: null };
  }

  return {
    deepLink,
    deepLinkScope: [...new Set(devices)],
  };
}

export function parseBookmarks(html: string): ParsedBookmark[] {
  const bookmarks: ParsedBookmark[] = [];
  // Pile des noms de dossiers ouverts ; la frame "" correspond au <DL> racine.
  const stack: string[] = [];
  let pendingFolder: string | null = null;

  const token =
    /<h3[^>]*>([\s\S]*?)<\/h3>|<a\s+([^>]*?)>([\s\S]*?)<\/a>|<dl[^>]*>|<\/dl>/gi;

  let match: RegExpExecArray | null;
  while ((match = token.exec(html)) !== null) {
    const tag = match[0].toLowerCase();

    if (tag.startsWith("<h3")) {
      // Nomme le prochain <DL> qui sera ouvert.
      pendingFolder = decodeEntities(match[1]).trim();
    } else if (tag.startsWith("<a")) {
      const href = readAttribute(match[2], "href");
      if (!href) continue;
      // La description est portée par la première parenthèse du titre ; on retire
      // ensuite toute parenthèse du titre avant de le conserver.
      const rawTitle = decodeEntities(match[3]).trim();
      const description = firstParenthetical(rawTitle);
      const title = stripParentheses(rawTitle);
      const deepLink = readDeepLink(match[2]);
      bookmarks.push({
        path: stack.filter((name) => name !== ""),
        title: title ? capitalizeFirst(title) : href,
        url: href,
        image: readImage(match[2]),
        description: description ? capitalizeFirst(description) : null,
        ...deepLink,
      });
    } else if (tag.startsWith("<dl")) {
      stack.push(pendingFolder ?? "");
      pendingFolder = null;
    } else {
      stack.pop();
    }
  }

  return bookmarks;
}
