import { useEffect, useRef, useState } from "react";
import { resolveAssetUrl } from "@/api";
import { CloseIcon, GearIcon, LockIcon, MoonIcon, SearchIcon, SunIcon, UnlockIcon } from "@/components/icons";
import type { Settings } from "@/types";

export function Topbar({ settings, query, onQuery, locked, themeSaving, onToggleLock, onTheme, onSettings }: {
  settings: Settings; query: string; onQuery: (value: string) => void;
  locked: boolean; themeSaving: boolean; onToggleLock: () => void;
  onTheme: () => void; onSettings: () => void;
}) {
  const topbarRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [stuck, setStuck] = useState(false);
  const [stickySearchOpen, setStickySearchOpen] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const top = topbarRef.current?.getBoundingClientRect().top ?? 1;
        setStuck(top <= 0 && window.scrollY > 0);
      });
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    if (!stuck) {
      setStickySearchOpen(false);
    }
  }, [stuck]);

  useEffect(() => {
    if (stuck && stickySearchOpen) {
      searchInputRef.current?.focus();
    }
  }, [stuck, stickySearchOpen]);

  return <header ref={topbarRef} className={`topbar${stuck ? " stuck" : ""}${stickySearchOpen ? " search-open" : ""}`}>
    <div className="brand">
      {settings.logo
        ? <img className="brand-mark brand-logo" src={resolveAssetUrl(settings.logo)} alt={settings.title} />
        : <div className="brand-mark">{settings.title.charAt(0).toLowerCase() || "h"}</div>}
      <div><div className="brand-name">{settings.title}</div><div className="brand-sub">{settings.description}</div></div>
    </div>
    <div className={`search${stickySearchOpen ? " open" : ""}`}>
      <SearchIcon className="search-icon" />
      <input
        ref={searchInputRef}
        aria-label="Rechercher un lien"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        placeholder="Rechercher un lien..."
      />
      {query && (
        <button
          type="button"
          className="search-clear"
          title="Effacer la recherche"
          aria-label="Effacer la recherche"
          onClick={() => onQuery("")}
        >
          <CloseIcon />
        </button>
      )}
    </div>
    <div className="controls">
      {stuck && (
        <button
          type="button"
          className={`icon-btn sticky-search-toggle${stickySearchOpen ? " active" : ""}`}
          title={stickySearchOpen ? "Fermer la recherche" : "Ouvrir la recherche"}
          aria-label={stickySearchOpen ? "Fermer la recherche" : "Ouvrir la recherche"}
          aria-expanded={stickySearchOpen}
          onClick={() => setStickySearchOpen((open) => !open)}
        >
          <SearchIcon />
        </button>
      )}
      <button className={`icon-btn${locked ? "" : " accent"}`} title={locked ? "Déverrouiller l’édition" : "Verrouiller l’édition"} onClick={onToggleLock}>{locked ? <LockIcon /> : <UnlockIcon />}</button>
      <button className="icon-btn" disabled={themeSaving} title="Changer de thème" onClick={onTheme}>{settings.theme === "dark" ? <MoonIcon /> : <SunIcon />}</button>
      <button className="icon-btn" title="Réglages" onClick={onSettings}><GearIcon /></button>
    </div>
  </header>;
}
