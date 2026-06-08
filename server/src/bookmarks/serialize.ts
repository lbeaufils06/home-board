// Sérialisation vers le format « Netscape Bookmark File ».
// Symétrique du parseur : une catégorie dont le nom contient « / » est ré-éclatée
// en sous-dossiers imbriqués, pour un aller-retour import → export fidèle.

export type ExportLink = {
  title: string;
  url: string;
  image: string | null;
  description: string | null;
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

function renderFolder(folder: ExportFolder, indent: string): string {
  const inner = indent + "    ";
  let out = `${indent}<DT><H3>${escapeHtml(folder.name)}</H3>\n${indent}<DL><p>\n`;

  for (const child of folder.children) {
    out += renderFolder(child, inner);
  }
  for (const link of folder.links) {
    const image = link.image && !/^data:image\//i.test(link.image)
      ? ` data-img="${escapeHtml(link.image)}"`
      : "";
    const description = link.description
      ? ` data-desc="${escapeHtml(link.description)}"`
      : "";
    out += `${inner}<DT><A HREF="${escapeHtml(link.url)}"${image}${description}>${escapeHtml(link.title)}</A>\n`;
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
