import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { env } from "../config/env";
import { resolveFromServerRoot } from "../config/paths";
import { AppError } from "../errors/AppError";

const iconsDirectory = path.join(
  resolveFromServerRoot(env.uploadsPath),
  "icons",
);
const extensions = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

function safeId(linkId: string): string {
  if (!/^[a-zA-Z0-9_-]+$/.test(linkId)) {
    throw new AppError(
      400,
      "INVALID_REQUEST",
      "L'identifiant du lien ne permet pas de stocker une icône",
    );
  }

  return linkId;
}

function iconPathFromUrl(icon: string | null): string | null {
  if (!icon?.startsWith("/uploads/icons/")) {
    return null;
  }

  const filename = icon
    .slice("/uploads/icons/".length)
    .split("?")[0];

  if (!filename || path.basename(filename) !== filename) {
    return null;
  }

  return path.join(iconsDirectory, filename);
}

export function saveLinkIcon(
  linkId: string,
  contentType: string | undefined,
  image: Buffer,
): string {
  const extension = contentType ? extensions.get(contentType) : undefined;

  if (!extension) {
    throw new AppError(
      400,
      "INVALID_REQUEST",
      "L'icône doit être une image JPEG, PNG ou WebP",
    );
  }

  if (image.length === 0) {
    throw new AppError(400, "INVALID_REQUEST", "Le fichier image est vide");
  }

  fs.mkdirSync(iconsDirectory, { recursive: true });
  const id = safeId(linkId);

  const filename = `link-${id}-${randomUUID()}.${extension}`;
  fs.writeFileSync(path.join(iconsDirectory, filename), image);

  return `/uploads/icons/${filename}`;
}

export function deleteLinkIcon(icon: string | null): void {
  const filePath = iconPathFromUrl(icon);

  if (filePath) {
    fs.rmSync(filePath, { force: true });
  }
}
