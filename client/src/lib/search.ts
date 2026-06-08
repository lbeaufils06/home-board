import type { BoardLink } from "@/types";

/**
 * Prédicat de recherche unique pour les liens.
 * Un lien correspond si son titre ou sa description contient le texte saisi
 * (insensible à la casse et aux espaces de bordure). Une requête vide matche tout.
 */
export function matchesQuery(link: BoardLink, query: string): boolean {
  const value = query.trim().toLowerCase();
  if (!value) return true;
  return `${link.title} ${link.description ?? ""}`.toLowerCase().includes(value);
}
