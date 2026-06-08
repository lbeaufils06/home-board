import type { BoardLink } from "@/types";

/**
 * Prédicat de recherche unique pour les liens.
 * Un lien correspond si l'un des mots de son titre ou de sa description commence
 * par chaque terme saisi (insensible à la casse et aux espaces de bordure).
 * Une requête vide matche tout.
 */
export function matchesQuery(link: BoardLink, query: string): boolean {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const words = `${link.title} ${link.description ?? ""}`.toLowerCase().split(/\s+/).filter(Boolean);
  return terms.every((term) => words.some((word) => word.startsWith(term)));
}
