import fs from "node:fs";
import path from "node:path";
import { resolveFromServerRoot } from "../config/paths";
import { AppError } from "../errors/AppError";
import type { Theme } from "../repositories/settingsRepository";
import { env } from "../config/env";

const backgroundsDirectory = path.join(
  resolveFromServerRoot(env.uploadsPath),
  "backgrounds",
);
const extensions = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

export function saveBackground(
  theme: Theme,
  contentType: string | undefined,
  image: Buffer,
): string {
  const extension = contentType ? extensions.get(contentType) : undefined;

  if (!extension) {
    throw new AppError(
      400,
      "INVALID_REQUEST",
      "Le fichier doit être une image JPEG, PNG, WebP ou GIF",
    );
  }

  if (image.length === 0) {
    throw new AppError(400, "INVALID_REQUEST", "Le fichier image est vide");
  }

  fs.mkdirSync(backgroundsDirectory, { recursive: true });

  for (const existingExtension of extensions.values()) {
    fs.rmSync(
      path.join(backgroundsDirectory, `background-${theme}.${existingExtension}`),
      { force: true },
    );
  }

  const filename = `background-${theme}.${extension}`;
  fs.writeFileSync(path.join(backgroundsDirectory, filename), image);

  return `/uploads/backgrounds/${filename}?v=${Date.now()}`;
}
