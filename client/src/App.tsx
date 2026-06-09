import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties } from "react";
import { api } from "@/api";
import { CategorySection, ConfirmModal, Empty, Hero, LinkModal, NameModal, ScrollToTop, SettingsPanel, Tabs, Topbar, type ConfirmRequest } from "@/components";
import { PlusIcon } from "@/components/icons";
import { defaultSettings, getBackground } from "@/presets";
import { DragOverlay, moveCategoryToPage, moveLinkToPage, reorderCategory, reorderLink, reorderPage, useDnD, type DnDCommit } from "@/dnd";
import { useDocumentTheme } from "@/hooks/useDocumentTheme";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useHistorySync } from "@/hooks/useHistorySync";
import { useLatest } from "@/hooks/useLatest";
import { generateId } from "@/lib/id";
import { matchesQuery } from "@/lib/search";
import { I18nProvider, translate } from "@/i18n";
import type { BoardLink, Category, ChangeVersions, Page } from "@/types";

type NameEditor = { kind: "page"; item?: Page } | { kind: "category"; item?: Category };
type LinkEditor = { item?: BoardLink; categoryId: string };

export default function App() {
  const [pages, setPages] = useState<Page[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [links, setLinks] = useState<BoardLink[]>([]);
  const [settings, setSettings] = useState(defaultSettings);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [nameEditor, setNameEditor] = useState<NameEditor | null>(null);
  const [linkEditor, setLinkEditor] = useState<LinkEditor | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [importingBookmarks, setImportingBookmarks] = useState(false);
  const [themeSaving, setThemeSaving] = useState(false);
  const themeSavingRef = useRef(false);
  const emptyImportInput = useRef<HTMLInputElement>(null);
  const [locked, setLocked] = useState(() => localStorage.getItem("homeboard.locked") !== "false");
  const editable = !locked;
  const t = (key: Parameters<typeof translate>[1], variables?: Parameters<typeof translate>[2]) =>
    translate(settings.language, key, variables);

  const toggleLock = () => setLocked((current) => {
    const next = !current;
    localStorage.setItem("homeboard.locked", String(next));
    return next;
  });
  const updateQuery = (value: string) => {
    if (!query && value) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    setQuery(value);
  };
  const toggleTheme = async () => {
    if (themeSavingRef.current) return;

    const previous = settings;
    const next = {
      ...settings,
      theme: settings.theme === "dark" ? "light" as const : "dark" as const,
    };
    themeSavingRef.current = true;
    setThemeSaving(true);
    setSettings(next);
    try {
      setSettings(await api.settings.update(next));
      setError(null);
    } catch (reason) {
      setSettings(previous);
      setError(reason instanceof Error ? reason.message : "Échec du changement de thème");
    } finally {
      themeSavingRef.current = false;
      setThemeSaving(false);
    }
  };

  const refreshDashboard = useCallback(async () => {
    const [nextPages, nextCategories, nextLinks] = await Promise.all([
      api.pages.list(), api.categories.list(), api.links.list(),
    ]);
    setPages(nextPages);
    setCategories(nextCategories);
    setLinks(nextLinks);
    if (nextPages.length === 0 && nextCategories.length === 0 && nextLinks.length === 0) {
      setLocked(false);
      localStorage.setItem("homeboard.locked", "false");
    }
    setActiveId((current) => {
      if (nextPages.some((page) => page.id === current)) return current;
      const hash = decodeURIComponent(window.location.hash.slice(1)).toLowerCase();
      return (
        nextPages.find((page) => page.name.toLowerCase() === hash)?.id ??
        nextPages.find((page) => page.id === hash)?.id ??
        nextPages[0]?.id ?? null
      );
    });
  }, []);

  const refreshSettings = useCallback(async () => {
    setSettings(await api.settings.get());
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    // Réglages (logo, thème, titre) appliqués dès que possible, sans attendre les
    // données du tableau, pour éviter le flash du logo par défaut au 1er chargement.
    void api.settings.get().then(setSettings).catch(() => {
      /* une panne serveur éventuelle est déjà signalée par le chargement du tableau */
    });
    try {
      const [nextPages, nextCategories, nextLinks] = await Promise.all([
        api.pages.list(), api.categories.list(), api.links.list(),
      ]);
      setPages(nextPages);
      setCategories(nextCategories);
      setLinks(nextLinks);
      if (nextPages.length === 0 && nextCategories.length === 0 && nextLinks.length === 0) {
        setLocked(false);
        localStorage.setItem("homeboard.locked", "false");
      }
      setActiveId((current) => {
        if (nextPages.some((page) => page.id === current)) return current;
        const hash = decodeURIComponent(window.location.hash.slice(1)).toLowerCase();
        return (
          nextPages.find((page) => page.name.toLowerCase() === hash)?.id ??
          nextPages.find((page) => page.id === hash)?.id ?? // fallback anciens liens UUID
          nextPages[0]?.id ?? null
        );
      });
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossible de charger le tableau");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useDocumentTheme(settings);
  useBodyScrollLock(settingsOpen || !!nameEditor || !!linkEditor || !!confirm);

  const dashboardSyncBlockedRef = useLatest(
    !!nameEditor || !!linkEditor || !!confirm || importingBookmarks,
  );
  const settingsSyncBlockedRef = useLatest(settingsOpen || themeSaving);
  const changeVersionsRef = useRef<ChangeVersions | null>(null);
  const syncInFlightRef = useRef(false);

  useEffect(() => {
    if (loading) return;

    let disposed = false;
    const sync = async () => {
      if (disposed || syncInFlightRef.current || document.hidden) return;
      syncInFlightRef.current = true;
      try {
        const versions = await api.changes.get();
        const current = changeVersionsRef.current;

        if (
          versions.dashboard !== current?.dashboard &&
          !dashboardSyncBlockedRef.current
        ) {
          await refreshDashboard();
          if (!disposed) {
            changeVersionsRef.current = {
              dashboard: versions.dashboard,
              settings: changeVersionsRef.current?.settings ?? -1,
            };
          }
        }
        if (
          versions.settings !== current?.settings &&
          !settingsSyncBlockedRef.current
        ) {
          await refreshSettings();
          if (!disposed) {
            changeVersionsRef.current = {
              dashboard: changeVersionsRef.current?.dashboard ?? -1,
              settings: versions.settings,
            };
          }
        }
      } catch {
        // Les erreurs visibles restent gerees par le chargement initial et la nouvelle tentative.
      } finally {
        syncInFlightRef.current = false;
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
  }, [loading, refreshDashboard, refreshSettings]);

  const activeCategories = useMemo(
    () => categories.filter((category) => category.pageId === activeId).sort((a, b) => a.position - b.position),
    [categories, activeId],
  );
  // Pages triées par position — indispensable pour que le glisser-déposer d'onglets
  // soit visible immédiatement (reorderPage met à jour position mais pas l'ordre du tableau).
  const sortedPages = useMemo(
    () => [...pages].sort((a, b) => a.position - b.position),
    [pages],
  );
  // Catégories à afficher : page active en navigation, toutes les pages en recherche.
  const displayCategories = useMemo(() => {
    if (!query) return activeCategories;
    return categories
      .filter((cat) => links.some((link) => link.categoryId === cat.id && matchesQuery(link, query)))
      .sort((a, b) => {
        const posA = pages.find((p) => p.id === a.pageId)?.position ?? 0;
        const posB = pages.find((p) => p.id === b.pageId)?.position ?? 0;
        return posA !== posB ? posA - posB : a.position - b.position;
      });
  }, [query, categories, links, pages, activeCategories]);
  const visibleCount = displayCategories.reduce((total, category) =>
    total + links.filter((link) => link.categoryId === category.id && matchesQuery(link, query)).length, 0);

  // Références « toujours à jour » pour les handlers de glisser-déposer attachés une seule fois.
  const linksRef = useLatest(links);
  const categoriesRef = useLatest(categories);
  const activeIdRef = useLatest(activeId);
  const pagesRef = useLatest(pages);

  useHistorySync({
    activeId, pages, query,
    settingsOpen, nameEditorOpen: !!nameEditor, linkEditorOpen: !!linkEditor, confirmOpen: !!confirm,
    setActiveId, setQuery,
    closeSettings: () => setSettingsOpen(false),
    closeNameEditor: () => setNameEditor(null),
    closeLinkEditor: () => setLinkEditor(null),
    closeConfirm: () => setConfirm(null),
  });

  const persistError = useCallback(async (reason: unknown) => {
    setError(reason instanceof Error ? reason.message : "Échec de l’enregistrement");
    await load();
  }, [load]);

  const commit = useMemo<DnDCommit>(() => {
    // Persiste uniquement les éléments dont la position/parent a changé.
    const persist = <T extends { id: string }>(
      changedIds: string[], next: T[], update: (item: T) => Promise<unknown>,
    ) => {
      if (changedIds.length === 0) return;
      void Promise.all(changedIds.map((id) => {
        const item = next.find((entry) => entry.id === id);
        return item ? update(item) : Promise.resolve();
      })).catch(persistError);
    };
    return {
      moveLink: (id, toCatId, toIndex, fromCatId) => {
        const result = reorderLink(linksRef.current, id, toCatId, toIndex, fromCatId);
        setLinks(result.links);
        persist(result.changedIds, result.links, api.links.update);
      },
      moveCategory: (id, toIndex) => {
        if (!activeIdRef.current) return;
        const result = reorderCategory(categoriesRef.current, id, toIndex, activeIdRef.current);
        setCategories(result.categories);
        persist(result.changedIds, result.categories, api.categories.update);
      },
      moveLinkToPage: (id, toPageId) => {
        if (toPageId === activeIdRef.current) return; // page déjà visible : déposer dans la grille
        const result = moveLinkToPage(linksRef.current, categoriesRef.current, id, toPageId);
        setLinks(result.links);
        persist(result.changedIds, result.links, api.links.update);
      },
      moveCategoryToPage: (id, toPageId) => {
        const result = moveCategoryToPage(categoriesRef.current, id, toPageId);
        setCategories(result.categories);
        persist(result.changedIds, result.categories, api.categories.update);
      },
      movePage: (id, toIndex) => {
        const result = reorderPage(pagesRef.current, id, toIndex);
        setPages(result.pages);
        persist(result.changedIds, result.pages, api.pages.update);
      },
    };
  }, [persistError]);

  const dnd = useDnD(editable && !query, commit);

  // Naviguer vers une page : empile une entrée d'historique pour que le bouton
  // « Précédent » revienne à la page précédente.
  const selectPage = (id: string) => {
    const page = pagesRef.current.find((p) => p.id === id);
    const hash = page ? encodeURIComponent(page.name.toLowerCase()) : id;
    history.pushState(null, "", `#${hash}`);
    setActiveId(id);
  };

  // Helpers d'ouverture des modales : empilent une entrée d'historique pour que
  // le bouton « Précédent » du navigateur ferme la modale.
  const openSettings = () => { history.pushState(null, "", "#settings"); setSettingsOpen(true); };
  const openNameEditor = (editor: NameEditor) => { history.pushState(null, "", "#edit"); setNameEditor(editor); };
  const openLinkEditor = (editor: LinkEditor) => { history.pushState(null, "", "#edit"); setLinkEditor(editor); };
  const openConfirm = (next: ConfirmRequest) => { history.pushState(null, "", "#confirm"); setConfirm(next); };

  const saveName = async (name: string) => {
    if (!nameEditor) return;
    if (nameEditor.kind === "page") {
      if (nameEditor.item) await api.pages.update({ ...nameEditor.item, name });
      else {
        const created = await api.pages.create({ id: generateId(), name, position: pages.length });
        setActiveId(created.id);
      }
    } else {
      if (!activeId) return;
      if (nameEditor.item) await api.categories.update({ ...nameEditor.item, name });
      else await api.categories.create({ id: generateId(), pageId: activeId, name, position: activeCategories.length });
    }
    setNameEditor(null);
    await load();
  };

  const deletePage = (page: Page) => {
    openConfirm({
      title: t("deletePage"),
      message: t("deletePageText", { name: page.name }),
      onConfirm: async () => {
        await api.pages.remove(page.id);
        await load();
      },
    });
  };
  const deleteCategory = (category: Category) => {
    openConfirm({
      title: t("deleteCategory"),
      message: t("deleteCategoryText", { name: category.name }),
      onConfirm: async () => {
        await api.categories.remove(category.id);
        await load();
      },
    });
  };
  const saveLink = async (link: BoardLink) => {
    if (linkEditor?.item) await api.links.update(link);
    else {
      const position = links.filter((item) => item.categoryId === link.categoryId).length;
      await api.links.create({ ...link, position });
    }
    setLinkEditor(null);
    await load();
  };
  const deleteLink = () => {
    const item = linkEditor?.item;
    if (!item) return;
    openConfirm({
      title: t("deleteLink"),
      message: t("deleteLinkText", { name: item.title }),
      onConfirm: async () => {
        await api.links.remove(item.id);
        setLinkEditor(null);
        await load();
      },
    });
  };
  const openNewLink = (categoryId?: string) => {
    const target = categoryId ?? activeCategories[0]?.id;
    if (!target) { openNameEditor({ kind: "category" }); return; }
    openLinkEditor({ categoryId: target });
  };
  const importBookmarksFromEmpty = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportingBookmarks(true);
    try {
      await api.bookmarks.import(await file.text());
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Échec de l’import");
    } finally {
      setImportingBookmarks(false);
      event.target.value = "";
    }
  };

  const overlay = settings.theme === "dark" ? settings.darkOverlay : settings.lightOverlay;
  const gridColumnWidth = (columns: number) =>
    `calc(${100 / columns}% - ${((columns - 1) * 12) / columns}px)`;
  const layoutStyle = {
    "--shell-width-desktop": `${settings.shellWidthDesktop}${settings.shellWidthDesktopUnit}`,
    "--shell-width-tablet": `${settings.shellWidthTablet}${settings.shellWidthTabletUnit}`,
    "--shell-width-mobile": `${settings.shellWidthMobile}${settings.shellWidthMobileUnit}`,
    "--grid-column-width-desktop": gridColumnWidth(settings.gridColumnsDesktop),
    "--grid-column-width-tablet": gridColumnWidth(settings.gridColumnsTablet),
    "--grid-column-width-mobile": gridColumnWidth(settings.gridColumnsMobile),
    "--card-min-width": `${settings.cardMinWidth}px`,
  } as CSSProperties;
  return <I18nProvider language={settings.language}><div className={`app${editable ? " editable" : ""}`} style={layoutStyle}>
    <div className="background" style={{ background: getBackground(settings) }} />
    <div className="background-overlay" style={{ opacity: overlay }} />
    <main className="shell">
      <Topbar settings={settings} query={query} onQuery={updateQuery} locked={locked} themeSaving={themeSaving} onToggleLock={toggleLock} onTheme={() => void toggleTheme()} onSettings={openSettings} />

      {error && <div className="notice"><div><strong>{t("connectionFailed")}</strong><span>{error}</span></div><button className="btn" onClick={() => void load()}>{t("retry")}</button></div>}
      {loading ? <div className="loading"><span /><p>{t("loading")}</p></div> : <>
        <Hero visible={settings.showClock && !query} timeZone={settings.timeZone} />
        {!query && <Tabs pages={sortedPages} activeId={activeId} editable={editable} dnd={dnd} draggingPageId={dnd.draggingPageId} onSelect={selectPage} onAdd={() => openNameEditor({ kind: "page" })} onEdit={(item) => openNameEditor({ kind: "page", item })} onDelete={(item) => void deletePage(item)} />}
        {pages.length === 0 ? <Empty title={t("boardReady")} text={t("boardReadyText")}>
          <div className="empty-actions">
            <button className="btn btn-primary" onClick={() => openNameEditor({ kind: "page" })}><PlusIcon /> {t("createPage")}</button>
            <button className="btn" disabled={importingBookmarks} onClick={() => emptyImportInput.current?.click()}>
              {importingBookmarks ? t("importing") : t("importBookmarks")}
            </button>
            <input ref={emptyImportInput} type="file" accept=".html,text/html" hidden onChange={importBookmarksFromEmpty} />
          </div>
        </Empty> : <>
          {displayCategories.map((category) => <CategorySection key={category.id} category={category} query={query} editable={editable} dnd={dnd} draggingId={dnd.draggingId} draggingCatId={dnd.draggingCatId} links={links.filter((link) => link.categoryId === category.id)} onAdd={(item) => openNewLink(item.id)} onEditCategory={(item) => openNameEditor({ kind: "category", item })} onDeleteCategory={(item) => void deleteCategory(item)} onEditLink={(item) => openLinkEditor({ item, categoryId: item.categoryId })} />)}
          {editable && !query && <button className="add-category" onClick={() => openNameEditor({ kind: "category" })}><PlusIcon /> {t("newCategory")}</button>}
          {!query && activeCategories.length === 0 && <Empty title={t("emptyPage")} text={t("emptyPageText")} />}
          {query && visibleCount === 0 && <Empty title={t("noResults")} text={t("noResultsText", { query })} />}
        </>}
      </>}
    </main>

    <SettingsPanel
      open={settingsOpen}
      settings={settings}
      requestConfirm={openConfirm}
      onClose={() => setSettingsOpen(false)}
      onSave={async (next) => {
        const saved = await api.settings.update(next);
        setSettings(saved);
      }}
      onUpload={async (theme, file) => {
        const result = await api.settings.uploadBackground(theme, file);
        return result.url;
      }}
      onUploadLogo={async (image) => {
        const result = await api.settings.uploadLogo(image);
        return result.url;
      }}
      onExportBookmarks={() => api.bookmarks.export()}
      onImportBookmarks={async (html) => {
        const summary = await api.bookmarks.import(html);
        await load();
        return summary;
      }}
    />
    {nameEditor && <NameModal kind={nameEditor.kind} initial={nameEditor.item?.name} onClose={() => setNameEditor(null)} onSave={saveName} />}
    {linkEditor && <LinkModal
      initial={linkEditor.item}
      categories={activeCategories}
      defaultCategoryId={linkEditor.categoryId}
      onClose={() => setLinkEditor(null)}
      onSave={saveLink}
      onDelete={linkEditor.item ? deleteLink : undefined}
      onUploadIcon={async (id, image) => {
        const result = await api.links.uploadIcon(id, image);
        return result.url;
      }}
      onRemoveIcon={(id, url) => api.links.removeIcon(id, url)}
      onFetchIconSource={(url) => api.links.fetchIconSource(url)}
    />}
    {confirm && <ConfirmModal
      title={confirm.title}
      message={confirm.message}
      confirmLabel={confirm.confirmLabel}
      onClose={() => setConfirm(null)}
      onConfirm={async () => {
        try {
          await confirm.onConfirm();
          setConfirm(null);
        } catch (reason) {
          setConfirm(null);
          await persistError(reason);
        }
      }}
    />}
    <ScrollToTop hidden={settingsOpen || !!nameEditor || !!linkEditor || !!confirm} />
    <DragOverlay drag={dnd.drag} ghostRef={dnd.ghostRef} indicatorRef={dnd.indicatorRef} />
  </div></I18nProvider>;
}
