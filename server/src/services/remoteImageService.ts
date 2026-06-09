// Téléchargement d'une image distante côté serveur (sans contrainte CORS), pour
// que le client puisse ensuite la passer par la même moulinette que les uploads
// (recadrage carré → WebP 256×256). On borne le délai et la taille de la source.

const IMAGE_FETCH_TIMEOUT_MS = 5_000;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export type RemoteImage = {
  contentType: string;
  image: Buffer;
};

export async function fetchRemoteImage(url: string): Promise<RemoteImage | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), IMAGE_FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
    });
    const contentType = response.headers.get("content-type") ?? "";

    if (!response.ok || !contentType.toLowerCase().startsWith("image/")) {
      return null;
    }

    const image = Buffer.from(await response.arrayBuffer());
    if (image.length === 0 || image.length > MAX_IMAGE_SIZE) {
      return null;
    }

    return { contentType, image };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
