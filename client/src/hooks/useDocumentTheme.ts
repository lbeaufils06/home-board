import { useEffect } from "react";
import { resolveAssetUrl } from "@/api";
import { accents } from "@/presets";
import type { Settings } from "@/types";

/**
 * Applique les réglages au document : thème, style des cartes, couleur d'accent,
 * titre de l'onglet et favicon (le logo du tableau sert aussi de favicon).
 */
export function useDocumentTheme(settings: Settings) {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    root.dataset.card = settings.cardStyle;
    root.style.setProperty("--accent", accents.find((item) => item.id === settings.accent)?.css ?? accents[0].css);
    document.title = settings.title || "home-board";

    let icon = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (settings.logo) {
      if (!icon) {
        icon = document.createElement("link");
        icon.rel = "icon";
        document.head.appendChild(icon);
      }
      icon.href = resolveAssetUrl(settings.logo);
    } else {
      icon?.remove();
    }
  }, [settings]);
}
