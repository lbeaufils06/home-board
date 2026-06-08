// Mémorise les domaines dont le favicon a renvoyé une erreur (404…), pour
// afficher directement les initiales sans relancer la requête à chaque
// chargement. Persisté dans localStorage et indexé par domaine : un domaine
// différent (ou modifié) est retenté automatiquement. Une durée de vie évite
// de blacklister un domaine pour toujours — un favicon ajouté plus tard finit
// par être réessayé.

const STORAGE_KEY = "homeboard.favicon-failures";
const TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours

let cache: Map<string, number> | null = null;

function load(): Map<string, number> {
  if (cache) return cache;
  cache = new Map();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const now = Date.now();
      for (const [domain, at] of Object.entries(JSON.parse(raw) as Record<string, number>)) {
        if (now - at <= TTL_MS) cache.set(domain, at);
      }
    }
  } catch { /* localStorage indisponible ou JSON corrompu */ }
  return cache;
}

function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(load()))); } catch { /* quota / mode privé */ }
}

export function isFaviconFailed(domain: string): boolean {
  const map = load();
  const at = map.get(domain);
  if (at === undefined) return false;
  if (Date.now() - at > TTL_MS) {
    map.delete(domain);
    persist();
    return false;
  }
  return true;
}

export function markFaviconFailed(domain: string): void {
  const map = load();
  if (!map.has(domain)) {
    map.set(domain, Date.now());
    persist();
  }
}
