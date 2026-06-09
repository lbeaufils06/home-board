import { useEffect, useRef, type RefObject } from "react";
import { api } from "@/api";
import { useLatest } from "@/hooks/useLatest";
import type { ChangeVersions } from "@/types";

export function useRemoteSync({
  enabled,
  dashboardRevision,
  dashboardBlocked,
  settingsBlocked,
  refreshDashboard,
  refreshSettings,
}: {
  enabled: boolean;
  dashboardRevision: RefObject<number>;
  dashboardBlocked: boolean;
  settingsBlocked: boolean;
  refreshDashboard: () => Promise<unknown>;
  refreshSettings: () => Promise<unknown>;
}) {
  const dashboardBlockedRef = useLatest(dashboardBlocked);
  const settingsBlockedRef = useLatest(settingsBlocked);
  const versionsRef = useRef<ChangeVersions | null>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    let disposed = false;
    const sync = async () => {
      if (disposed || inFlightRef.current || document.hidden) return;
      inFlightRef.current = true;
      try {
        const versions = await api.changes.get();
        const current = versionsRef.current;

        if (!current) {
          if (!settingsBlockedRef.current) {
            await refreshSettings();
            versionsRef.current = versions;
          }
          return;
        }

        if (
          versions.dashboard !== dashboardRevision.current &&
          !dashboardBlockedRef.current
        ) {
          await refreshDashboard();
        }
        if (
          versions.settings !== current.settings &&
          !settingsBlockedRef.current
        ) {
          await refreshSettings();
          current.settings = versions.settings;
        }
        current.dashboard = versions.dashboard;
      } catch {
        // Le chargement initial et le bouton de nouvelle tentative gèrent l'erreur.
      } finally {
        inFlightRef.current = false;
      }
    };

    void sync();
    const interval = window.setInterval(() => void sync(), 5000);
    const onFocus = () => void sync();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      disposed = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [
    dashboardRevision,
    enabled,
    refreshDashboard,
    refreshSettings,
  ]);
}
