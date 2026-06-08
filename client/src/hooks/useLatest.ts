import { useRef } from "react";

/**
 * Renvoie une ref dont `.current` reflète toujours la dernière valeur passée.
 * Utile pour lire un état frais dans des handlers/effets attachés une seule fois
 * (glisser-déposer, écouteurs d'historique) sans les ré-abonner à chaque rendu.
 */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}
