import fs from "node:fs";
import path from "node:path";
import { resolveFromServerRoot } from "../config/paths";
import { AppError } from "../errors/AppError";
import { env } from "../config/env";

const brandingDirectory = path.join(
  resolveFromServerRoot(env.uploadsPath),
  "branding",
);
const extensions = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

export function saveLogo(
  contentType: string | undefined,
  image: Buffer,
): string {
  const extension = contentType ? extensions.get(contentType) : undefined;

  if (!extension) {
    throw new AppError(
      400,
      "INVALID_REQUEST",
      "Le fichier doit être une image JPEG, PNG ou WebP",
    );
  }

  if (image.length === 0) {
    throw new AppError(400, "INVALID_REQUEST", "Le fichier image est vide");
  }

  fs.mkdirSync(brandingDirectory, { recursive: true });

  for (const existingExtension of extensions.values()) {
    fs.rmSync(path.join(brandingDirectory, `logo.${existingExtension}`), {
      force: true,
    });
  }

  const filename = `logo.${extension}`;
  fs.writeFileSync(path.join(brandingDirectory, filename), image);

  return `/uploads/branding/${filename}?v=${Date.now()}`;
}
