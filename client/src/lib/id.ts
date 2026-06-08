/**
 * Génère un UUID v4.
 * Utilise crypto.randomUUID() en contexte sécurisé (HTTPS / localhost),
 * et crypto.getRandomValues() comme fallback (HTTP sur IP locale, Unraid…).
 */
export function generateId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // Fallback : crypto.getRandomValues est disponible hors contexte sécurisé.
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40; // version 4
  b[8] = (b[8] & 0x3f) | 0x80; // variant RFC 4122
  return [...b]
    .map((v, i) =>
      (i === 4 || i === 6 || i === 8 || i === 10 ? "-" : "") +
      v.toString(16).padStart(2, "0"),
    )
    .join("");
}
