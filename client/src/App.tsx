import { useCallback, useEffect, useMemo, useState } from "react";
import { api, resolveAssetUrl } from "./api";
import { CategorySection, Hero, LinkModal, NameModal, SettingsPanel, Tabs, Topbar } from "./components";
import { accents, defaultSettings, getBackground } from "./data";
import { PlusIcon } from "./icons";
import type { BoardLink, Category, Page, Settings } from "./types";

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
      setActiveId((current) => nextPages.some((page) => page.id === current) ? current : nextPages[0]?.id ?? null);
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
  const visibleCount = activeCategories.reduce((total, category) =>
    total + links.filter((link) => link.categoryId === category.id && `${link.title} ${link.description ?? ""}`.toLowerCase().includes(query.toLowerCase())).length, 0);

  const saveName = async (name: string) => {
    if (!nameEditor) return;
    if (nameEditor.kind === "page") {
      if (nameEditor.item) await api.pages.update({ ...nameEditor.item, name });
      else {
        const created = await api.pages.create({ id: crypto.randomUUID(), name, position: pages.length });
        setActiveId(created.id);
      }
    } else {
      if (!activeId) return;
      if (nameEditor.item) await api.categories.update({ ...nameEditor.item, name });
      else await api.categories.create({ id: crypto.randomUUID(), pageId: activeId, name, position: activeCategories.length });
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
    if (!target) { setNameEditor({ kind: "category" }); return; }
    setLinkEditor({ categoryId: target });
  };

  const overlay = settings.theme === "dark" ? settings.darkOverlay : settings.lightOverlay;
  return <div className="app">
    <div className="background" style={{ background: getBackground(settings) }} />
    <div className="background-overlay" style={{ opacity: overlay }} />
    <main className="shell">
      <Topbar settings={settings} query={query} onQuery={setQuery} onAdd={() => openNewLink()} onTheme={async () => {
        const next = { ...settings, theme: settings.theme === "dark" ? "light" as const : "dark" as const };
        setSettings(next);
        try { setSettings(await api.settings.update(next)); } catch (reason) { setError(reason instanceof Error ? reason.message : "Échec du changement de thème"); }
      }} onSettings={() => setSettingsOpen(true)} />

      {error && <div className="notice"><div><strong>Connexion au serveur impossible</strong><span>{error}</span></div><button className="btn" onClick={() => void load()}>Réessayer</button></div>}
      {loading ? <div className="loading"><span /><p>Chargement du tableau...</p></div> : <>
        <Hero visible={settings.showClock && !query} />
        <Tabs pages={pages} activeId={activeId} onSelect={setActiveId} onAdd={() => setNameEditor({ kind: "page" })} onEdit={(item) => setNameEditor({ kind: "page", item })} onDelete={(item) => void deletePage(item)} />
        {pages.length === 0 ? <Empty title="Votre tableau est prêt" text="Créez une première page pour organiser vos liens."><button className="btn btn-primary" onClick={() => setNameEditor({ kind: "page" })}><PlusIcon /> Créer une page</button></Empty> : <>
          {activeCategories.map((category) => <CategorySection key={category.id} category={category} query={query} links={links.filter((link) => link.categoryId === category.id)} onAdd={(item) => openNewLink(item.id)} onEditCategory={(item) => setNameEditor({ kind: "category", item })} onDeleteCategory={(item) => void deleteCategory(item)} onEditLink={(item) => setLinkEditor({ item, categoryId: item.categoryId })} />)}
          {!query && <button className="add-category" onClick={() => setNameEditor({ kind: "category" })}><PlusIcon /> Nouvelle catégorie</button>}
          {activeCategories.length === 0 && <Empty title="Cette page est vide" text="Ajoutez une catégorie pour commencer à construire votre tableau." />}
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
  </div>;
}

function Empty({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return <div className="empty"><div className="empty-mark">hb</div><strong>{title}</strong><p>{text}</p>{children}</div>;
}
