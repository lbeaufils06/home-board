import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties } from "react";
import { api } from "@/api";
import { CategorySection, ConfirmModal, Empty, Hero, LinkModal, NameModal, ScrollToTop, SettingsPanel, Tabs, Topbar, type ConfirmRequest } from "@/components";
import { PlusIcon } from "@/components/icons";
import { defaultSettings, getBackground } from "@/presets";
import { DragOverlay } from "@/dnd";
import { useDocumentTheme } from "@/hooks/useDocumentTheme";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useDashboardData } from "@/hooks/useDashboardData";
import { useDashboardDnD } from "@/hooks/useDashboardDnD";
import { useHistorySync } from "@/hooks/useHistorySync";
import { useLatest } from "@/hooks/useLatest";
import { useRemoteSync } from "@/hooks/useRemoteSync";
import { generateId } from "@/lib/id";
import { matchesQuery } from "@/lib/search";
import { I18nProvider, translate } from "@/i18n";
import type { BoardLink, Category, Page } from "@/types";

type NameEditor = { kind: "page"; item?: Page } | { kind: "category"; item?: Category };
type LinkEditor = { item?: BoardLink; categoryId: string };

export default function App() {
  const {
    pages, setPages,
    categories, setCategories,
    links, setLinks,
    activeId, setActiveId,
    loading, error, errorCode, setError,
    savingOrder, revisionRef,
    refreshDashboard, loadDashboard, persistOrder,
  } = useDashboardData();
  const [settings, setSettings] = useState(defaultSettings);
  const [query, setQuery] = useState("");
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

  const refreshSettings = useCallback(async () => {
    setSettings(await api.settings.get());
  }, []);

  const load = useCallback(async () => {
    void refreshSettings().catch(() => undefined);
    await loadDashboard();
  }, [loadDashboard, refreshSettings]);

  useEffect(() => { void load(); }, [load]);
  useDocumentTheme(settings);
  useBodyScrollLock(settingsOpen || !!nameEditor || !!linkEditor || !!confirm);
  useEffect(() => {
    if (
      !loading &&
      pages.length === 0 &&
      categories.length === 0 &&
      links.length === 0
    ) {
      setLocked(false);
      localStorage.setItem("homeboard.locked", "false");
    }
  }, [categories.length, links.length, loading, pages.length]);

  useRemoteSync({
    enabled: !loading,
    dashboardRevision: revisionRef,
    dashboardBlocked:
      !!nameEditor ||
      !!linkEditor ||
      !!confirm ||
      importingBookmarks ||
      savingOrder,
    settingsBlocked: settingsOpen || themeSaving,
    refreshDashboard,
    refreshSettings,
  });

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

  const dnd = useDashboardDnD({
    enabled: editable && !query && !savingOrder,
    pages,
    categories,
    links,
    activeId,
    setPages,
    setCategories,
    setLinks,
    persistOrder,
  });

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

      {error && <div className={`notice${errorCode === "DASHBOARD_CHANGED" ? " warning" : ""}`} role="alert">
        <div>
          <strong>{errorCode === "DASHBOARD_CHANGED" ? t("dashboardChangedTitle") : t("connectionFailed")}</strong>
          <span>{errorCode === "DASHBOARD_CHANGED" ? t("dashboardChangedMessage") : error}</span>
        </div>
        {errorCode === "DASHBOARD_CHANGED"
          ? <button className="btn" onClick={() => setError(null)}>{t("dismiss")}</button>
          : <button className="btn" onClick={() => void load()}>{t("retry")}</button>}
      </div>}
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
