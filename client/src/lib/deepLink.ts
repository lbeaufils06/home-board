import type { BoardLink, Device } from "@/types";

// Neutralise une URL dont le schéma serait exécuté par le navigateur
// (javascript:, data:, vbscript:) — défense en profondeur en plus de la validation serveur.
const DANGEROUS_HREF = /^\s*(javascript|data|vbscript):/i;

export function safeHref(url: string): string | undefined {
  return DANGEROUS_HREF.test(url.replace(/[\t\n\r]/g, "")) ? undefined : url;
}

export function hasScheme(value: string): boolean {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value);
}

// URL web : préfixe https:// si aucun protocole n'est saisi (exemple.com → https://exemple.com).
export function normalizeWebUrl(value: string): string {
  return hasScheme(value) ? value : `https://${value}`;
}

// Vrai uniquement pour une URL web http(s) valide.
export function isWebUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

// Vrai uniquement pour un deep link applicatif (protocole ≠ http(s) et non dangereux).
export function isDeepLink(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    if (protocol === "http:" || protocol === "https:") return false;
    return !["javascript:", "data:", "vbscript:"].includes(protocol);
  } catch {
    return false;
  }
}

// Type d'appareil dérivé de la largeur du viewport — mêmes seuils que la mise en
// page responsive : mobile ≤ 520, tablette 521-1060, desktop > 1060.
export function deviceForWidth(width: number): Device {
  if (width <= 520) return "mobile";
  if (width <= 1060) return "tablet";
  return "desktop";
}

export function getDevice(): Device {
  return deviceForWidth(typeof window === "undefined" ? 1280 : window.innerWidth);
}

// URL effective d'une card pour l'appareil courant : le deep link s'il cible cet
// appareil, sinon l'URL web (toujours le socle de repli).
export function resolveHref(
  link: Pick<BoardLink, "url" | "deepLink" | "deepLinkScope">,
  device: Device,
): string {
  if (link.deepLink && link.deepLinkScope?.includes(device)) {
    return link.deepLink;
  }
  return link.url;
}
