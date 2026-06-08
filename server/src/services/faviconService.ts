const FAVICON_TIMEOUT_MS = 5_000;
const MAX_FAVICON_SIZE = 1024 * 1024;

export type Favicon = {
  contentType: string;
  image: Buffer;
};

export async function fetchGoogleFavicon(
  domain: string,
): Promise<Favicon | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FAVICON_TIMEOUT_MS);

  try {
    const url = new URL("https://www.google.com/s2/favicons");
    url.searchParams.set("domain", domain);
    url.searchParams.set("sz", "128");

    const response = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
    });
    const contentType = response.headers.get("content-type") ?? "";
    const contentLength = Number(response.headers.get("content-length") ?? 0);

    if (
      !response.ok ||
      !contentType.toLowerCase().startsWith("image/") ||
      contentLength > MAX_FAVICON_SIZE
    ) {
      return null;
    }

    const image = Buffer.from(await response.arrayBuffer());
    if (image.length === 0 || image.length > MAX_FAVICON_SIZE) {
      return null;
    }

    return { contentType, image };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
