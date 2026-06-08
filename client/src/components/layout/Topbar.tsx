import { useEffect, useRef, useState } from "react";
import { resolveAssetUrl } from "@/api";
import { CloseIcon, GearIcon, LockIcon, MoonIcon, SearchIcon, SunIcon, UnlockIcon } from "@/components/icons";
import { defaultLogo } from "@/presets";
import type { Settings } from "@/types";
import { useI18n } from "@/i18n";

export function Topbar({ settings, query, onQuery, locked, themeSaving, onToggleLock, onTheme, onSettings }: {
  settings: Settings; query: string; onQuery: (value: string) => void;
  locked: boolean; themeSaving: boolean; onToggleLock: () => void;
  onTheme: () => void; onSettings: () => void;
}) {
  const { t } = useI18n();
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

  useEffect(() => {
    if (!stickySearchOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!topbarRef.current?.contains(event.target as Node)) {
        setStickySearchOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [stickySearchOpen]);

  return <header ref={topbarRef} className={`topbar${stuck ? " stuck" : ""}${stickySearchOpen ? " search-open" : ""}`}>
    <div className="brand">
      <img className="brand-mark brand-logo" src={resolveAssetUrl(settings.logo || defaultLogo)} alt={settings.title} />
      <div><div className="brand-name">{settings.title}</div><div className="brand-sub">{settings.description}</div></div>
    </div>
    <div className={`search${stickySearchOpen ? " open" : ""}`}>
      <SearchIcon className="search-icon" />
      <input
        ref={searchInputRef}
        aria-label={t("searchLabel")}
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        placeholder={t("search")}
      />
      {query && (
        <button
          type="button"
          className="search-clear"
          title={t("clearSearch")}
          aria-label={t("clearSearch")}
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
          title={stickySearchOpen ? t("closeSearch") : t("openSearch")}
          aria-label={stickySearchOpen ? t("closeSearch") : t("openSearch")}
          aria-expanded={stickySearchOpen}
          onClick={() => setStickySearchOpen((open) => !open)}
        >
          <SearchIcon />
        </button>
      )}
      <button className={`icon-btn${locked ? "" : " accent"}`} title={locked ? t("unlock") : t("lock")} onClick={onToggleLock}>{locked ? <LockIcon /> : <UnlockIcon />}</button>
      <button className="icon-btn" disabled={themeSaving} title={t("changeTheme")} onClick={onTheme}>{settings.theme === "dark" ? <MoonIcon /> : <SunIcon />}</button>
      <button className="icon-btn" title={t("settings")} onClick={onSettings}><GearIcon /></button>
    </div>
  </header>;
}
