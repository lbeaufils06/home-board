import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, resolveAssetUrl } from "./api";
import { CategorySection, Hero, LinkModal, NameModal, SettingsPanel, Tabs, Topbar } from "./components";
import { accents, defaultSettings, getBackground } from "./data";
import { DragOverlay, moveCategoryToPage, moveLinkToPage, reorderCategory, reorderLink, reorderPage, useDnD, type DnDCommit } from "./dnd";
import { PlusIcon } from "./icons";
import type { BoardLink, Category, Page, Settings } from "./types";
import { generateId } from "./utils";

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
  const [locked, setLocked] = useState(() => localStorage.getItem("homeboard.locked") !== "false");
  const editable = !locked;

  const toggleLock = () => setLocked((current) => {
    const next = !current;
    localStorage.setItem("homeboard.locked", String(next));
    return next;
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [nextPages, nextCategories, nextLinks, nextSettings] = await Promise.all([
        api.pages.list(), api.categories.list(), api.links.list(), api.settings.get(),
      ]);
      setPages(nextPages);
      setCategories(nextCategories);
      setLinks(nextLinks);
      setSettings(nextSettings);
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
    const q = query.toLowerCase();
    return categories
      .filter((cat) => links.some((link) =>
        link.categoryId === cat.id &&
        `${link.title} ${link.description ?? ""}`.toLowerCase().includes(q),
      ))
      .sort((a, b) => {
        const posA = pages.find((p) => p.id === a.pageId)?.position ?? 0;
        const posB = pages.find((p) => p.id === b.pageId)?.position ?? 0;
        return posA !== posB ? posA - posB : a.position - b.position;
      });
  }, [query, categories, links, pages, activeCategories]);
  const visibleCount = displayCategories.reduce((total, category) =>
    total + links.filter((link) => link.categoryId === category.id && `${link.title} ${link.description ?? ""}`.toLowerCase().includes(query.toLowerCase())).length, 0);

  // Synchronise l'URL avec la page active (remplace l'entrée d'historique, sans l'empiler).
  // Ignoré pendant la recherche : l'ancre #search reste en place jusqu'à la fin.
  useEffect(() => {
    if (query || settingsOpen || nameEditor || linkEditor || !activeId) return;
    const page = pages.find((p) => p.id === activeId);
    const hash = page ? encodeURIComponent(page.name.toLowerCase()) : activeId;
    history.replaceState(null, "", `#${hash}`);
  }, [activeId, pages, query, settingsOpen, nameEditor, linkEditor]);

  // Empile #search une seule fois quand la recherche démarre.
  useEffect(() => {
    if (query && !prevQueryRef.current) history.pushState(null, "", "#search");
    prevQueryRef.current = query;
  }, [query]);

  // Ferme la modale, efface la recherche ou navigue entre pages sur « Précédent ».
  useEffect(() => {
    const onPop = () => {
      if (settingsOpen) { setSettingsOpen(false); return; }
      if (nameEditor) { setNameEditor(null); return; }
      if (linkEditor) { setLinkEditor(null); return; }
      // Si une recherche est active, le retour l'efface (sans changer de page).
      if (queryRef.current) { setQuery(""); return; }
      // Navigation entre pages via le hash (nom ou UUID pour les vieux liens).
      const hash = decodeURIComponent(window.location.hash.slice(1)).toLowerCase();
      const target =
        pagesRef.current.find((p) => p.name.toLowerCase() === hash) ??
        pagesRef.current.find((p) => p.id === hash);
      if (target) setActiveId(target.id);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [settingsOpen, nameEditor, linkEditor]);

  // Références « toujours à jour » pour le glisser-déposer et les handlers d'historique.
  const linksRef = useRef(links);
  const categoriesRef = useRef(categories);
  const activeIdRef = useRef(activeId);
  const pagesRef = useRef(pages);
  const queryRef = useRef(query);
  const prevQueryRef = useRef("");
  linksRef.current = links;
  categoriesRef.current = categories;
  activeIdRef.current = activeId;
  pagesRef.current = pages;
  queryRef.current = query;

  const persistError = useCallback(async (reason: unknown) => {
    setError(reason instanceof Error ? reason.message : "Échec de l’enregistrement");
    await load();
  }, [load]);

  const commit = useMemo<DnDCommit>(() => {
    const saveLinks = (changedIds: string[], next: BoardLink[]) => {
      if (changedIds.length === 0) return;
      void Promise.all(changedIds.map((id) => {
        const link = next.find((item) => item.id === id);
        return link ? api.links.update(link) : Promise.resolve();
      })).catch(persistError);
    };
    const saveCategories = (changedIds: string[], next: Category[]) => {
      if (changedIds.length === 0) return;
      void Promise.all(changedIds.map((id) => {
        const category = next.find((item) => item.id === id);
        return category ? api.categories.update(category) : Promise.resolve();
      })).catch(persistError);
    };
    const savePages = (changedIds: string[], next: Page[]) => {
      if (changedIds.length === 0) return;
      void Promise.all(changedIds.map((id) => {
        const page = next.find((item) => item.id === id);
        return page ? api.pages.update(page) : Promise.resolve();
      })).catch(persistError);
    };
    return {
      moveLink: (id, toCatId, toIndex, fromCatId) => {
        const result = reorderLink(linksRef.current, id, toCatId, toIndex, fromCatId);
        setLinks(result.links);
        saveLinks(result.changedIds, result.links);
      },
      moveCategory: (id, toIndex) => {
        if (!activeIdRef.current) return;
        const result = reorderCategory(categoriesRef.current, id, toIndex, activeIdRef.current);
        setCategories(result.categories);
        saveCategories(result.changedIds, result.categories);
      },
      moveLinkToPage: (id, toPageId) => {
        if (toPageId === activeIdRef.current) return; // page déjà visible : déposer dans la grille
        const result = moveLinkToPage(linksRef.current, categoriesRef.current, id, toPageId);
        setLinks(result.links);
        saveLinks(result.changedIds, result.links);
      },
      moveCategoryToPage: (id, toPageId) => {
        const result = moveCategoryToPage(categoriesRef.current, id, toPageId);
        setCategories(result.categories);
        saveCategories(result.changedIds, result.categories);
      },
      movePage: (id, toIndex) => {
        const result = reorderPage(pagesRef.current, id, toIndex);
        setPages(result.pages);
        savePages(result.changedIds, result.pages);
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

  const deletePage = async (page: Page) => {
    if (!window.confirm(`Supprimer la page « ${page.name} » et tout son contenu ?`)) return;
    await api.pages.remove(page.id);
    await load();
  };
  const deleteCategory = async (category: Category) => {
    if (!window.confirm(`Supprimer la catégorie « ${category.name} » et ses liens ?`)) return;
    await api.categories.remove(category.id);
    await load();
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
  const deleteLink = async () => {
    if (!linkEditor?.item || !window.confirm(`Supprimer « ${linkEditor.item.title} » ?`)) return;
    await api.links.remove(linkEditor.item.id);
    setLinkEditor(null);
    await load();
  };
  const openNewLink = (categoryId?: string) => {
    const target = categoryId ?? activeCategories[0]?.id;
    if (!target) { openNameEditor({ kind: "category" }); return; }
    openLinkEditor({ categoryId: target });
  };

  const overlay = settings.theme === "dark" ? settings.darkOverlay : settings.lightOverlay;
  return <div className={`app${editable ? " editable" : ""}`}>
    <div className="background" style={{ background: getBackground(settings) }} />
    <div className="background-overlay" style={{ opacity: overlay }} />
    <main className="shell">
      <Topbar settings={settings} query={query} onQuery={setQuery} locked={locked} onToggleLock={toggleLock} onTheme={async () => {
        const next = { ...settings, theme: settings.theme === "dark" ? "light" as const : "dark" as const };
        setSettings(next);
        try { setSettings(await api.settings.update(next)); } catch (reason) { setError(reason instanceof Error ? reason.message : "Échec du changement de thème"); }
      }} onSettings={openSettings} />

      {error && <div className="notice"><div><strong>Connexion au serveur impossible</strong><span>{error}</span></div><button className="btn" onClick={() => void load()}>Réessayer</button></div>}
      {loading ? <div className="loading"><span /><p>Chargement du tableau...</p></div> : <>
        <Hero visible={settings.showClock && !query} />
        {!query && <Tabs pages={sortedPages} activeId={activeId} editable={editable} dnd={dnd} draggingPageId={dnd.draggingPageId} onSelect={selectPage} onAdd={() => openNameEditor({ kind: "page" })} onEdit={(item) => openNameEditor({ kind: "page", item })} onDelete={(item) => void deletePage(item)} />}
        {pages.length === 0 ? <Empty title="Votre tableau est prêt" text="Créez une première page pour organiser vos liens."><button className="btn btn-primary" onClick={() => setNameEditor({ kind: "page" })}><PlusIcon /> Créer une page</button></Empty> : <>
          {displayCategories.map((category) => <CategorySection key={category.id} category={category} query={query} editable={editable} dnd={dnd} draggingId={dnd.draggingId} draggingCatId={dnd.draggingCatId} links={links.filter((link) => link.categoryId === category.id)} onAdd={(item) => openNewLink(item.id)} onEditCategory={(item) => openNameEditor({ kind: "category", item })} onDeleteCategory={(item) => void deleteCategory(item)} onEditLink={(item) => openLinkEditor({ item, categoryId: item.categoryId })} />)}
          {editable && !query && <button className="add-category" onClick={() => openNameEditor({ kind: "category" })}><PlusIcon /> Nouvelle catégorie</button>}
          {!query && activeCategories.length === 0 && <Empty title="Cette page est vide" text="Ajoutez une catégorie pour commencer à construire votre tableau." />}
          {query && visibleCount === 0 && <Empty title="Aucun résultat" text={`Aucun lien ne correspond à « ${query} ».`} />}
        </>}
      </>}
    </main>

    <SettingsPanel
      open={settingsOpen}
      settings={settings}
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
    />}
    <DragOverlay drag={dnd.drag} ghostRef={dnd.ghostRef} indicatorRef={dnd.indicatorRef} />
  </div>;
}

function Empty({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return <div className="empty"><strong>{title}</strong><p>{text}</p>{children}</div>;
}
