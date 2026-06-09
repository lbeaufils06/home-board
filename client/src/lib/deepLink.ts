import type { BoardLink, DeepLinkDevice } from "@/types";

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

type NavigatorInfo = Pick<Navigator, "maxTouchPoints" | "platform" | "userAgent">;

// La détection ne concerne que le choix du deep link. Elle distingue les deux
// plateformes mobiles utiles, avec le cas iPadOS qui se présente comme macOS.
export function deepLinkDeviceForNavigator(navigatorInfo: NavigatorInfo): DeepLinkDevice {
  if (/Android/i.test(navigatorInfo.userAgent)) return "android";
  if (
    /iPad|iPhone|iPod/i.test(navigatorInfo.userAgent) ||
    (/Mac/i.test(navigatorInfo.platform) && navigatorInfo.maxTouchPoints > 1)
  ) {
    return "ios";
  }
  return "desktop";
}

export function getDeepLinkDevice(): DeepLinkDevice {
  return typeof navigator === "undefined"
    ? "desktop"
    : deepLinkDeviceForNavigator(navigator);
}

// URL effective d'une card pour l'appareil courant : le deep link s'il cible cet
// appareil, sinon l'URL web (toujours le socle de repli).
export function resolveHref(
  link: Pick<BoardLink, "url" | "deepLink" | "deepLinkScope">,
  device: DeepLinkDevice,
): string {
  if (link.deepLink && link.deepLinkScope?.includes(device)) {
    return link.deepLink;
  }
  return link.url;
}
