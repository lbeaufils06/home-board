// Règle de format des favoris : la description est portée par le titre, entre
// parenthèses (« Titre (Description) ») plutôt que par un attribut ; titres et
// descriptions commencent par une majuscule. Helpers partagés entre la
// sérialisation (export) et le parseur (import).

export function capitalizeFirst(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

// Retire tout ce qui est entre parenthèses (et d'éventuelles parenthèses
// orphelines), puis normalise les espaces.
export function stripParentheses(value: string): string {
  return value
    .replace(/\([^)]*\)/g, " ")
    .replace(/[()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Contenu de la première parenthèse (sans les parenthèses), ou null si absent.
export function firstParenthetical(value: string): string | null {
  const content = value.match(/\(([^)]*)\)/)?.[1].trim();
  return content ? content : null;
}
