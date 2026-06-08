import { useEffect, useRef, useState } from "react";
import { resolveAssetUrl } from "@/api";
import { GearIcon, LockIcon, MoonIcon, SearchIcon, SunIcon, UnlockIcon } from "@/components/icons";
import type { Settings } from "@/types";

export function Topbar({ settings, query, onQuery, locked, onToggleLock, onTheme, onSettings }: {
  settings: Settings; query: string; onQuery: (value: string) => void;
  locked: boolean; onToggleLock: () => void; onTheme: () => void; onSettings: () => void;
}) {
  const topbarRef = useRef<HTMLElement>(null);
  const [stuck, setStuck] = useState(false);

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

  return <header ref={topbarRef} className={`topbar${stuck ? " stuck" : ""}`}>
    <div className="brand">
      {settings.logo
        ? <img className="brand-mark brand-logo" src={resolveAssetUrl(settings.logo)} alt={settings.title} />
        : <div className="brand-mark">{settings.title.charAt(0).toLowerCase() || "h"}</div>}
      <div><div className="brand-name">{settings.title}</div><div className="brand-sub">{settings.description}</div></div>
    </div>
    <label className="search"><SearchIcon /><input value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Rechercher un lien..." /></label>
    <div className="controls">
      <button className={`icon-btn${locked ? "" : " accent"}`} title={locked ? "Déverrouiller l’édition" : "Verrouiller l’édition"} onClick={onToggleLock}>{locked ? <LockIcon /> : <UnlockIcon />}</button>
      <button className="icon-btn" title="Changer de thème" onClick={onTheme}>{settings.theme === "dark" ? <MoonIcon /> : <SunIcon />}</button>
      <button className="icon-btn" title="Réglages" onClick={onSettings}><GearIcon /></button>
    </div>
  </header>;
}
