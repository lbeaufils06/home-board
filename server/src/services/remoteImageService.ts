import https from "node:https";
import tls from "node:tls";

const IMAGE_FETCH_TIMEOUT_MS = 5_000;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const remoteImageHeaders = {
  Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
  "User-Agent": "Mozilla/5.0",
};
const compatibleTlsErrors = new Set([
  "CERT_UNTRUSTED",
  "DEPTH_ZERO_SELF_SIGNED_CERT",
  "SELF_SIGNED_CERT_IN_CHAIN",
  "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
]);

export type RemoteImage = {
  contentType: string;
  image: Buffer;
};

function tlsErrorCode(error: unknown): string | undefined {
  if (!(error instanceof Error)) return undefined;
  const cause = error.cause;
  return cause && typeof cause === "object" && "code" in cause
    ? String(cause.code)
    : undefined;
}

function fetchWithCompatibleTls(
  url: URL,
  redirects = 0,
): Promise<RemoteImage | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: RemoteImage | null) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    // Certains antivirus remplacent le certificat par une autorité du système
    // que Node ne connaît pas. Le repli conserve la vérification du nom d'hôte.
    const request = https.get(url, {
      headers: remoteImageHeaders,
      rejectUnauthorized: false,
      timeout: IMAGE_FETCH_TIMEOUT_MS,
    }, (response) => {
      const socket = response.socket as tls.TLSSocket;
      const certificate = socket.getPeerCertificate();
      if (
        !certificate.raw ||
        tls.checkServerIdentity(url.hostname, certificate)
      ) {
        response.destroy();
        finish(null);
        return;
      }

      const location = response.headers.location;
      if (
        location &&
        response.statusCode &&
        response.statusCode >= 300 &&
        response.statusCode < 400
      ) {
        response.resume();
        if (redirects >= MAX_REDIRECTS) {
          finish(null);
          return;
        }
        const nextUrl = new URL(location, url);
        if (nextUrl.protocol !== "https:") {
          finish(null);
          return;
        }
        void fetchWithCompatibleTls(nextUrl, redirects + 1).then(finish);
        return;
      }

      const contentType = response.headers["content-type"] ?? "";
      const contentLength = Number(response.headers["content-length"] ?? 0);
      if (
        response.statusCode !== 200 ||
        !contentType.toLowerCase().startsWith("image/") ||
        contentLength > MAX_IMAGE_SIZE
      ) {
        response.resume();
        finish(null);
        return;
      }

      const chunks: Buffer[] = [];
      let size = 0;
      response.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > MAX_IMAGE_SIZE) {
          response.destroy();
          finish(null);
          return;
        }
        chunks.push(chunk);
      });
      response.on("end", () => {
        finish(size > 0
          ? { contentType, image: Buffer.concat(chunks, size) }
          : null);
      });
      response.on("error", () => finish(null));
    });

    request.on("timeout", () => request.destroy());
    request.on("error", () => finish(null));
  });
}

export async function fetchRemoteImage(url: string): Promise<RemoteImage | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), IMAGE_FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: remoteImageHeaders,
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
  } catch (error) {
    if (compatibleTlsErrors.has(tlsErrorCode(error) ?? "")) {
      return fetchWithCompatibleTls(new URL(url));
    }
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
