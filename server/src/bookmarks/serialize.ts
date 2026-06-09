// Sérialisation vers le format « Netscape Bookmark File ».
// Symétrique du parseur : une catégorie dont le nom contient « / » est ré-éclatée
// en sous-dossiers imbriqués, pour un aller-retour import → export fidèle.

import { capitalizeFirst, stripParentheses } from "./text";
import type { LinkDeviceScope } from "../repositories/linkRepository";

export type ExportLink = {
  title: string;
  url: string;
  image: string | null;
  description: string | null;
  deepLink: string | null;
  deepLinkScope: LinkDeviceScope[] | null;
};
export type ExportFolder = {
  name: string;
  children: ExportFolder[];
  links: ExportLink[];
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Construit le libellé du favori : titre nettoyé de toute parenthèse, suivi de la
// description entre parenthèses (« Titre (Description) »). Les deux commencent par
// une majuscule.
function buildLinkTitle(title: string, description: string | null): string {
  const cleanTitle = capitalizeFirst(stripParentheses(title));
  const cleanDescription = description
    ? capitalizeFirst(stripParentheses(description))
    : "";
  return cleanDescription ? `${cleanTitle} (${cleanDescription})` : cleanTitle;
}

function renderFolder(folder: ExportFolder, indent: string): string {
  const inner = indent + "    ";
  let out = `${indent}<DT><H3>${escapeHtml(folder.name)}</H3>\n${indent}<DL><p>\n`;

  for (const child of folder.children) {
    out += renderFolder(child, inner);
  }
  for (const link of folder.links) {
    const image = link.image
      ? ` data-img="${escapeHtml(link.image)}"`
      : "";
    const deepLink = link.deepLink
      ? ` data-deeplink="${escapeHtml(link.deepLink)}"`
      : "";
    const deepLinkDevices = link.deepLinkScope?.length
      ? ` data-deeplink-device="${escapeHtml(link.deepLinkScope.join(","))}"`
      : "";
    const title = buildLinkTitle(link.title, link.description);
    out += `${inner}<DT><A HREF="${escapeHtml(link.url)}"${image}${deepLink}${deepLinkDevices}>${escapeHtml(title)}</A>\n`;
  }

  out += `${indent}</DL><p>\n`;
  return out;
}

export function serializeBookmarks(roots: ExportFolder[]): string {
  const body = roots.map((folder) => renderFolder(folder, "    ")).join("");
  return (
    "<!DOCTYPE NETSCAPE-Bookmark-file-1>\n" +
    '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n' +
    "<TITLE>Bookmarks</TITLE>\n" +
    "<H1>Bookmarks</H1>\n" +
    "<DL><p>\n" +
    body +
    "</DL><p>\n"
  );
}
